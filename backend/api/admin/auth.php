<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/helpers/totp.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $ctx = resolveAuthSessionContext($pdo, false);
        if (!$ctx || !UserModel::isPrivilegedStaffRole($ctx['user']['role'] ?? '')) {
            jsonSuccess('No active admin session.', [
                'authenticated' => false,
                'user' => null,
            ]);
        }

        $user = $ctx['user'];
        if (UserModel::isPrivilegedStaffRole($user['role'] ?? '') && (!$ctx['mfaVerified'] || empty($user['totpEnabled']))) {
            jsonSuccess('Two-factor authentication required.', [
                'authenticated' => false,
                'user' => null,
            ]);
        }

        if (($user['role'] ?? '') === 'institution_admin') {
            $instAssignment = UserModel::getActiveInstitutionAssignment($pdo, (int) $user['dbId']);
            if ($instAssignment === null) {
                jsonSuccess('No active institution assignment.', [
                    'authenticated' => false,
                    'user' => null,
                ]);
            }
            $user['assignedInstitution'] = $instAssignment;
        }

        $recStmt = $pdo->prepare('SELECT COUNT(*) FROM admin_recovery_codes WHERE user_id = :uid AND used_at IS NULL');
        $recStmt->execute([':uid' => (int) $user['dbId']]);
        $remainingCodes = (int) $recStmt->fetchColumn();

        jsonSuccess('Admin session active.', [
            'authenticated' => true,
            'user' => UserModel::toApiResponse($user),
            'csrfToken' => $ctx['csrfToken'],
            'remainingRecoveryCodes' => $remainingCodes,
        ]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 40));

    if ($action === 'logout') {
        // Require valid CSRF when cookie-authenticated
        $ctx = resolveAuthSessionContext($pdo, true);
        $revokedUser = revokeCurrentSession($pdo);
        if ($ctx || $revokedUser) {
            $actorId = $ctx ? (int) $ctx['user']['dbId'] : (int) ($revokedUser['id'] ?? 0);
            $actorEmail = $ctx ? (string) $ctx['user']['email'] : (string) ($revokedUser['email'] ?? '');
            $actorRole = $ctx ? (string) $ctx['user']['role'] : (string) ($revokedUser['role'] ?? '');
            AuditLogModel::record($pdo, 'admin.logout', 'success', $actorId ?: null, $actorEmail ?: null, $actorRole ?: null);
        }
        jsonSuccess('Administrator signed out securely.', ['signedOut' => true]);
    }

    if ($action === 'login') {
        enforceRateLimit('admin_login_ip', 25, 300);
        [$valid, $clean, $errors] = validateLoginPayload($input);
        if (!$valid) {
            jsonError('Please enter a valid email address and password.', 422, $errors);
        }

        $email = $clean['email'];
        $password = $clean['password'];

        // Uniform lockout check (IP+email bucket) so non-existent emails cannot be enumerated
        $ipLockSec = getIpEmailLockoutSeconds('admin_login', $email);
        $userRow = UserModel::findByEmail($pdo, $email);
        $acctLockSec = $userRow ? UserModel::isAccountLocked($userRow) : 0;

        if ($ipLockSec > 0 || $acctLockSec > 0) {
            $waitMin = max(1, (int) ceil(max($ipLockSec, $acctLockSec) / 60));
            AuditLogModel::record(
                $pdo,
                'admin.login_locked',
                'warning',
                $userRow ? (int) $userRow['id'] : null,
                $email,
                $userRow['role'] ?? null,
                'auth',
                'admin_login'
            );
            jsonError(
                "Too many failed sign-in attempts. Access is temporarily locked for {$waitMin} minute(s).",
                429,
                ['lockout' => "Try again in {$waitMin} minute(s)."]
            );
        }

        // Constant-time mitigation for missing/non-admin/no-password accounts
        $dummyHash = '$2y$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ01234';
        $hashToCheck = ($userRow && !empty($userRow['password_hash'])) ? (string) $userRow['password_hash'] : $dummyHash;
        $pwOk = password_verify($password, $hashToCheck);
        $isAllowedRole = $userRow && UserModel::isPrivilegedStaffRole($userRow['role'] ?? '');
        if ($isAllowedRole && ($userRow['role'] ?? '') === 'institution_admin') {
            $isAllowedRole = UserModel::getActiveInstitutionAssignment($pdo, (int) $userRow['id']) !== null;
        }
        $isActive = $userRow && ($userRow['status'] ?? '') === 'active';
        $hasRealPassword = $userRow && !empty($userRow['password_hash']);

        if (!$userRow || !$hasRealPassword || !$pwOk || !$isAllowedRole || !$isActive) {
            $ipLockedNow = recordIpEmailFailure('admin_login', $email, 5, 900);
            $acctLockedNow = false;
            if ($userRow && $isAllowedRole) {
                $res = UserModel::recordFailedLogin($pdo, (int) $userRow['id'], 5, 900);
                $acctLockedNow = !empty($res['locked']);
            }
            AuditLogModel::record(
                $pdo,
                'admin.login_failed',
                'failure',
                $userRow ? (int) $userRow['id'] : null,
                $email,
                $userRow['role'] ?? null,
                'auth',
                'admin_login'
            );

            if ($ipLockedNow > 0 || $acctLockedNow) {
                jsonError(
                    'Too many failed sign-in attempts. Access has been temporarily locked for 15 minutes.',
                    429,
                    ['lockout' => 'Account temporarily locked due to repeated failed attempts.']
                );
            }

            jsonError('Invalid email or password.', 401, [
                'credentials' => 'Invalid email or password.',
            ]);
        }

        clearIpEmailFailures('admin_login', $email);

        $challengeToken = bin2hex(random_bytes(32));
        $challengeHash = hash('sha256', $challengeToken);
        $expiresAt = gmdate('Y-m-d H:i:s', time() + 300);
        $ua = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;
        $ip = getClientIp();

        // Invalidate older unused challenges for this user
        $invStmt = $pdo->prepare(
            'UPDATE admin_2fa_challenges SET consumed_at = UTC_TIMESTAMP() WHERE user_id = :uid AND consumed_at IS NULL'
        );
        $invStmt->execute([':uid' => (int) $userRow['id']]);

        $totpEnabled = !empty($userRow['totp_enabled']) && !empty($userRow['totp_secret_enc']);
        if ($totpEnabled) {
            $ins = $pdo->prepare(
                "INSERT INTO admin_2fa_challenges (user_id, challenge_hash, purpose, ip_address, user_agent, expires_at)
                 VALUES (:uid, :chash, 'verify', :ip, :ua, :exp)"
            );
            $ins->execute([
                ':uid' => (int) $userRow['id'],
                ':chash' => $challengeHash,
                ':ip' => $ip,
                ':ua' => $ua,
                ':exp' => $expiresAt,
            ]);

            jsonSuccess('Password verified. Enter your authenticator code to complete sign-in.', [
                'requiresTwoFactor' => true,
                'mode' => 'verify',
                'challengeToken' => $challengeToken,
                'expiresInSeconds' => 300,
            ]);
        }

        // First-time TOTP enrollment
        $plainSecret = TotpHelper::generateSecret(20);
        $encSecret = TotpHelper::encryptSecret($plainSecret);
        $otpauthUri = TotpHelper::buildOtpAuthUri((string) $userRow['email'], $plainSecret, 'SkillsPath Admin');

        $ins = $pdo->prepare(
            "INSERT INTO admin_2fa_challenges (user_id, challenge_hash, purpose, pending_secret_enc, ip_address, user_agent, expires_at)
             VALUES (:uid, :chash, 'enroll', :enc, :ip, :ua, :exp)"
        );
        $ins->execute([
            ':uid' => (int) $userRow['id'],
            ':chash' => $challengeHash,
            ':enc' => $encSecret,
            ':ip' => $ip,
            ':ua' => $ua,
            ':exp' => $expiresAt,
        ]);

        jsonSuccess('Two-factor authenticator setup is required before entering the Admin Portal.', [
            'requiresTwoFactor' => true,
            'mode' => 'enroll',
            'challengeToken' => $challengeToken,
            'expiresInSeconds' => 300,
            'enrollment' => [
                'otpauthUri' => $otpauthUri,
                'secret' => $plainSecret,
                'issuer' => 'SkillsPath Admin',
                'accountName' => (string) $userRow['email'],
            ],
        ]);
    }

    if ($action === 'verify_2fa') {
        enforceRateLimit('admin_2fa_ip', 25, 300);

        $challengeToken = trim((string) ($input['challengeToken'] ?? ''));
        $code = trim((string) ($input['code'] ?? ''));
        $useRecoveryCode = !empty($input['useRecoveryCode']);

        if ($challengeToken === '' || $code === '') {
            jsonError('Verification challenge and code are required.', 422, [
                'code' => 'Please enter your verification code.',
            ]);
        }

        $challengeHash = hash('sha256', $challengeToken);
        $pdo->beginTransaction();
        try {
            $cStmt = $pdo->prepare(
                'SELECT c.*, u.public_id, u.role, u.is_super_admin, u.email, u.full_name, u.status,
                        u.totp_enabled, u.totp_secret_enc
                 FROM admin_2fa_challenges c
                 INNER JOIN users u ON u.id = c.user_id
                 WHERE c.challenge_hash = :chash
                   AND c.consumed_at IS NULL
                   AND c.expires_at > UTC_TIMESTAMP()
                 LIMIT 1 FOR UPDATE'
            );
            $cStmt->execute([':chash' => $challengeHash]);
            $challenge = $cStmt->fetch();

            if (!$challenge || ($challenge['status'] ?? '') !== 'active' || !UserModel::isPrivilegedStaffRole($challenge['role'] ?? '')) {
                $pdo->rollBack();
                jsonError('Your two-factor session expired. Please sign in again.', 401, [
                    'challenge' => 'Verification challenge is invalid or expired.',
                ]);
            }
            if (($challenge['role'] ?? '') === 'institution_admin' && UserModel::getActiveInstitutionAssignment($pdo, (int) $challenge['user_id']) === null) {
                $pdo->rollBack();
                jsonError('Your institution access assignment is inactive. Please contact SkillsPath support.', 403, [
                    'institution' => 'No active university assignment found.',
                ]);
            }

            if ((int) $challenge['attempts'] >= 5) {
                $expStmt = $pdo->prepare('UPDATE admin_2fa_challenges SET consumed_at = UTC_TIMESTAMP() WHERE id = :id');
                $expStmt->execute([':id' => (int) $challenge['id']]);
                $pdo->commit();
                jsonError('Too many invalid verification attempts. Please sign in again.', 429, [
                    'code' => 'Verification challenge locked after repeated invalid codes.',
                ]);
            }

            $userDbId = (int) $challenge['user_id'];
            $purpose = (string) $challenge['purpose'];
            $verified = false;
            $recoveryCodesPlain = null;

            if ($purpose === 'enroll') {
                if (empty($challenge['pending_secret_enc'])) {
                    throw new RuntimeException('Missing pending TOTP secret.');
                }
                $plainSecret = TotpHelper::decryptSecret((string) $challenge['pending_secret_enc']);
                $verified = TotpHelper::verifyCode($plainSecret, $code, 1);

                if (!$verified) {
                    $incStmt = $pdo->prepare('UPDATE admin_2fa_challenges SET attempts = attempts + 1 WHERE id = :id');
                    $incStmt->execute([':id' => (int) $challenge['id']]);
                    AuditLogModel::record(
                        $pdo,
                        'admin.2fa_enroll_failed',
                        'failure',
                        $userDbId,
                        (string) $challenge['email'],
                        (string) $challenge['role']
                    );
                    $pdo->commit();
                    jsonError('Invalid 6-digit authenticator code. Please check your device time and try again.', 401, [
                        'code' => 'Invalid authenticator code.',
                    ]);
                }

                $updUser = $pdo->prepare(
                    'UPDATE users
                     SET totp_secret_enc = :enc,
                         totp_enabled = 1,
                         totp_verified_at = UTC_TIMESTAMP()
                     WHERE id = :id'
                );
                $updUser->execute([
                    ':enc' => (string) $challenge['pending_secret_enc'],
                    ':id' => $userDbId,
                ]);

                $gen = TotpHelper::generateRecoveryCodes(8);
                $recoveryCodesPlain = $gen['plain'];
                $delRec = $pdo->prepare('DELETE FROM admin_recovery_codes WHERE user_id = :uid');
                $delRec->execute([':uid' => $userDbId]);

                $insRec = $pdo->prepare('INSERT INTO admin_recovery_codes (user_id, code_hash) VALUES (:uid, :hash)');
                foreach ($gen['hashes'] as $h) {
                    $insRec->execute([':uid' => $userDbId, ':hash' => $h]);
                }

                AuditLogModel::record(
                    $pdo,
                    'admin.2fa_enrolled',
                    'success',
                    $userDbId,
                    (string) $challenge['email'],
                    (string) $challenge['role']
                );
            } else {
                if ($useRecoveryCode) {
                    $codeHash = TotpHelper::hashRecoveryCode($code);
                    $rStmt = $pdo->prepare(
                        'SELECT id FROM admin_recovery_codes
                         WHERE user_id = :uid AND code_hash = :hash AND used_at IS NULL
                         LIMIT 1 FOR UPDATE'
                    );
                    $rStmt->execute([':uid' => $userDbId, ':hash' => $codeHash]);
                    $recRow = $rStmt->fetch();
                    if ($recRow) {
                        $markRec = $pdo->prepare('UPDATE admin_recovery_codes SET used_at = UTC_TIMESTAMP() WHERE id = :id');
                        $markRec->execute([':id' => (int) $recRow['id']]);
                        $verified = true;
                        AuditLogModel::record(
                            $pdo,
                            'admin.recovery_code_used',
                            'warning',
                            $userDbId,
                            (string) $challenge['email'],
                            (string) $challenge['role']
                        );
                    }
                } else {
                    if (empty($challenge['totp_secret_enc'])) {
                        throw new RuntimeException('Administrator TOTP secret is not configured.');
                    }
                    $plainSecret = TotpHelper::decryptSecret((string) $challenge['totp_secret_enc']);
                    $verified = TotpHelper::verifyCode($plainSecret, $code, 1);
                }

                if (!$verified) {
                    $incStmt = $pdo->prepare('UPDATE admin_2fa_challenges SET attempts = attempts + 1 WHERE id = :id');
                    $incStmt->execute([':id' => (int) $challenge['id']]);
                    AuditLogModel::record(
                        $pdo,
                        'admin.2fa_failed',
                        'failure',
                        $userDbId,
                        (string) $challenge['email'],
                        (string) $challenge['role']
                    );
                    $pdo->commit();
                    jsonError(
                        $useRecoveryCode
                            ? 'Invalid or already used recovery code.'
                            : 'Invalid 6-digit authenticator code.',
                        401,
                        ['code' => 'Verification code rejected.']
                    );
                }
            }

            $consume = $pdo->prepare('UPDATE admin_2fa_challenges SET consumed_at = UTC_TIMESTAMP() WHERE id = :id');
            $consume->execute([':id' => (int) $challenge['id']]);

            UserModel::touchLastLogin($pdo, $userDbId);
            $csrfToken = issueAuthSession($pdo, $userDbId, true, true);

            AuditLogModel::record(
                $pdo,
                'admin.login_success',
                'success',
                $userDbId,
                (string) $challenge['email'],
                (string) $challenge['role'],
                'auth',
                (string) $challenge['public_id'],
                ['mfaMethod' => $useRecoveryCode ? 'recovery_code' : 'totp']
            );

            $pdo->commit();

            $publicUser = UserModel::findPublicById($pdo, $userDbId);
            if ($publicUser && ($publicUser['role'] ?? '') === 'institution_admin') {
                $publicUser['assignedInstitution'] = UserModel::getActiveInstitutionAssignment($pdo, $userDbId);
            }
            $payload = [
                'user' => $publicUser ? UserModel::toApiResponse($publicUser) : null,
                'csrfToken' => $csrfToken,
                'enrolledNow' => $purpose === 'enroll',
            ];
            if ($recoveryCodesPlain !== null) {
                $payload['recoveryCodes'] = $recoveryCodesPlain;
            }

            jsonSuccess('Administrator authenticated successfully.', $payload);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    if ($action === 'change_password') {
        $adminUser = requireRole($pdo, ['admin', 'institution_admin']);
        $currentPassword = (string) ($input['currentPassword'] ?? '');
        $newPassword = (string) ($input['newPassword'] ?? '');
        $confirmPassword = (string) ($input['confirmPassword'] ?? '');

        $errors = [];
        if ($currentPassword === '') {
            $errors['currentPassword'] = 'Current password is required.';
        }
        $pwErr = validatePasswordStrength($newPassword);
        if ($pwErr !== null) {
            $errors['newPassword'] = $pwErr;
        }
        if ($newPassword !== $confirmPassword) {
            $errors['confirmPassword'] = 'New password and confirmation do not match.';
        }
        if (!empty($errors)) {
            jsonError('Please review the password change fields.', 422, $errors);
        }

        $fullRow = UserModel::findById($pdo, (int) $adminUser['dbId']);
        if (!$fullRow || empty($fullRow['password_hash']) || !password_verify($currentPassword, (string) $fullRow['password_hash'])) {
            AuditLogModel::record(
                $pdo,
                'admin.password_change_failed',
                'failure',
                (int) $adminUser['dbId'],
                (string) $adminUser['email'],
                (string) $adminUser['role']
            );
            jsonError('Current password is incorrect.', 401, [
                'currentPassword' => 'Current password is incorrect.',
            ]);
        }

        if (password_verify($newPassword, (string) $fullRow['password_hash'])) {
            jsonError('New password must be different from your current password.', 422, [
                'newPassword' => 'Choose a different password from your current password.',
            ]);
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        $pdo->prepare('UPDATE users SET password_hash = :hash WHERE id = :uid')
            ->execute([':hash' => $newHash, ':uid' => (int) $adminUser['dbId']]);

        // Revoke other active sessions while keeping the current session active
        $currentRawToken = extractRawSessionToken();
        if ($currentRawToken !== null && $currentRawToken !== '') {
            $currentTokenHash = hash('sha256', $currentRawToken);
            $pdo->prepare(
                'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP()
                 WHERE user_id = :uid AND token_hash <> :thash AND revoked_at IS NULL'
            )->execute([
                ':uid' => (int) $adminUser['dbId'],
                ':thash' => $currentTokenHash,
            ]);
        }

        AuditLogModel::record(
            $pdo,
            'admin.password_changed',
            'success',
            (int) $adminUser['dbId'],
            (string) $adminUser['email'],
            (string) $adminUser['role']
        );

        jsonSuccess('Password updated successfully.', ['passwordUpdated' => true]);
    }

    if ($action === 'regenerate_recovery_codes') {
        $adminUser = requireRole($pdo, ['admin', 'institution_admin']);
        $currentCode = trim((string) ($input['currentCode'] ?? ''));
        $fullRow = UserModel::findById($pdo, (int) $adminUser['dbId']);
        if (!$fullRow || empty($fullRow['totp_enabled']) || empty($fullRow['totp_secret_enc'])) {
            jsonError('TOTP two-factor authentication must be active before regenerating recovery codes.', 422);
        }
        $plainSecret = TotpHelper::decryptSecret((string) $fullRow['totp_secret_enc']);
        if (!TotpHelper::verifyCode($plainSecret, $currentCode, 1)) {
            jsonError('Current 6-digit authenticator code is invalid.', 401, [
                'currentCode' => 'Enter a valid current 6-digit authenticator code.',
            ]);
        }

        $gen = TotpHelper::generateRecoveryCodes(8);
        $pdo->beginTransaction();
        try {
            $delRec = $pdo->prepare('DELETE FROM admin_recovery_codes WHERE user_id = :uid');
            $delRec->execute([':uid' => (int) $adminUser['dbId']]);
            $insRec = $pdo->prepare('INSERT INTO admin_recovery_codes (user_id, code_hash) VALUES (:uid, :hash)');
            foreach ($gen['hashes'] as $h) {
                $insRec->execute([':uid' => (int) $adminUser['dbId'], ':hash' => $h]);
            }
            AuditLogModel::record(
                $pdo,
                'admin.recovery_codes_regenerated',
                'warning',
                (int) $adminUser['dbId'],
                (string) $adminUser['email'],
                (string) $adminUser['role']
            );
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        jsonSuccess('New one-time recovery codes generated. Save them offline now.', [
            'recoveryCodes' => $gen['plain'],
        ]);
    }

    jsonError('Unsupported admin authentication action.', 400);
} catch (Throwable $e) {
    error_log('[admin/auth] ' . $e->getMessage());
    jsonError('Administrator authentication service is temporarily unavailable.', 503);
}
