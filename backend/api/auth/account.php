<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/config/env.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/helpers/phone.php';
require_once $rootDir . '/helpers/google_oauth.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/VerificationModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

function fetchAccountSecuritySnapshot(PDO $pdo, int $userId, int $currentTokenId): array
{
    $sessStmt = $pdo->prepare(
        "SELECT id, ip_address, user_agent, mfa_verified, last_activity_at, expires_at, created_at
         FROM auth_tokens
         WHERE user_id = :uid
           AND revoked_at IS NULL
           AND expires_at > UTC_TIMESTAMP()
         ORDER BY (id = :cur_id) DESC, COALESCE(last_activity_at, created_at) DESC
         LIMIT 25"
    );
    $sessStmt->execute([':uid' => $userId, ':cur_id' => $currentTokenId]);
    $sessions = array_map(static fn(array $r): array => [
        'id' => (int) $r['id'],
        'isCurrent' => (int) $r['id'] === $currentTokenId,
        'ipAddress' => $r['ip_address'] ?? 'Unknown',
        'userAgent' => $r['user_agent'] ?? 'Unknown browser',
        'mfaVerified' => !empty($r['mfa_verified']),
        'lastActivityAt' => $r['last_activity_at'] ? gmdate('c', strtotime((string) $r['last_activity_at']) ?: time()) : null,
        'expiresAt' => gmdate('c', strtotime((string) $r['expires_at']) ?: time()),
        'createdAt' => gmdate('c', strtotime((string) $r['created_at']) ?: time()),
    ], $sessStmt->fetchAll());

    $actStmt = $pdo->prepare(
        "SELECT event_type, status, target_type, target_id, ip_address, created_at
         FROM audit_logs
         WHERE actor_user_id = :uid
           AND (event_type LIKE 'candidate.%' OR event_type LIKE 'auth.%' OR event_type LIKE 'admin.%')
         ORDER BY id DESC
         LIMIT 15"
    );
    $actStmt->execute([':uid' => $userId]);
    $activity = array_map(static fn(array $r): array => [
        'eventType' => $r['event_type'],
        'severity' => $r['status'],
        'ipAddress' => $r['ip_address'] ?? '',
        'createdAt' => gmdate('c', strtotime((string) $r['created_at']) ?: time()),
    ], $actStmt->fetchAll());

    return [
        'sessions' => $sessions,
        'recentActivity' => $activity,
    ];
}

try {
    $pdo = getDbConnection();
    $ctx = resolveAuthSessionContext($pdo, true);
    if ($ctx === null) {
        jsonError('Authentication required.', 401);
    }

    $authUser = $ctx['user'];
    $userId = (int) $authUser['dbId'];
    $currentTokenId = (int) $ctx['tokenId'];

    if ($method === 'GET') {
        $snap = fetchAccountSecuritySnapshot($pdo, $userId, $currentTokenId);
        jsonSuccess('Account security details loaded.', array_merge([
            'user' => UserModel::toApiResponse($authUser),
            'completion' => UserModel::computeCompletion($authUser),
        ], $snap));
    }

    enforceRateLimit('auth_account_manage', 30, 300);
    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 40));
    $ip = getClientIp();

    if ($action === 'update_name') {
        $fullName = cleanString($input['fullName'] ?? '', 120);
        if (mb_strlen($fullName, 'UTF-8') < 2) {
            jsonError('Full name must be at least 2 characters.', 422, ['fullName' => 'Full name is too short.']);
        }
        $pdo->prepare('UPDATE users SET full_name = :name WHERE id = :id')
            ->execute([':name' => $fullName, ':id' => $userId]);
        $updated = UserModel::findPublicById($pdo, $userId);
        AuditLogModel::record($pdo, 'auth.name_updated', 'info', $userId, (string) $authUser['email'], (string) $authUser['role'], 'user', (string) $authUser['id']);
        jsonSuccess('Name updated successfully.', [
            'user' => $updated ? UserModel::toApiResponse($updated) : null,
            'completion' => $updated ? UserModel::computeCompletion($updated) : null,
        ]);
    }

    if ($action === 'change_password') {
        $currentPassword = (string) ($input['currentPassword'] ?? '');
        $newPassword = (string) ($input['newPassword'] ?? '');
        $confirmPassword = (string) ($input['confirmPassword'] ?? '');

        $userRow = UserModel::findById($pdo, $userId);
        if (!$userRow) {
            jsonError('Account not found.', 404);
        }

        if (($userRow['password_hash'] ?? '') !== '') {
            if ($currentPassword === '' || !password_verify($currentPassword, (string) $userRow['password_hash'])) {
                jsonError('Current password is incorrect.', 422, ['currentPassword' => 'Current password does not match.']);
            }
        }

        $pwErr = validatePasswordStrength($newPassword);
        if ($pwErr !== null) {
            jsonError($pwErr, 422, ['newPassword' => $pwErr]);
        }
        if ($newPassword !== $confirmPassword) {
            jsonError('New passwords do not match.', 422, ['confirmPassword' => 'Passwords do not match.']);
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        $pdo->prepare('UPDATE users SET password_hash = :hash, passwordless_enabled = 0 WHERE id = :id')
            ->execute([':hash' => $newHash, ':id' => $userId]);

        // Revoke all other sessions
        $pdo->prepare('UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE user_id = :uid AND id <> :cur AND revoked_at IS NULL')
            ->execute([':uid' => $userId, ':cur' => $currentTokenId]);

        AuditLogModel::record($pdo, 'auth.password_changed', 'success', $userId, (string) $authUser['email'], (string) $authUser['role'], 'user', (string) $authUser['id']);
        $updated = UserModel::findPublicById($pdo, $userId);
        $snap = fetchAccountSecuritySnapshot($pdo, $userId, $currentTokenId);

        jsonSuccess('Password updated and other sessions revoked.', array_merge([
            'user' => $updated ? UserModel::toApiResponse($updated) : null,
        ], $snap));
    }

    if ($action === 'request_contact_change') {
        $channel = strtolower(cleanString($input['channel'] ?? '', 10));
        if (!in_array($channel, ['email', 'sms'], true)) {
            jsonError('Invalid verification channel.', 422);
        }

        if ($channel === 'email') {
            $newEmail = strtolower(cleanString($input['email'] ?? '', 191));
            if (!isValidEmailAddress($newEmail)) {
                jsonError('Please enter a valid email address.', 422, ['email' => 'Invalid email address.']);
            }
            $existing = UserModel::findByEmail($pdo, $newEmail);
            if ($existing !== null && (int) $existing['id'] !== $userId) {
                jsonError('This email address is already registered to another account.', 409, ['email' => 'Email already in use.']);
            }
            $delivery = VerificationModel::issueCode($pdo, [
                'channel' => 'email',
                'purpose' => 'change_email',
                'targetValue' => $newEmail,
                'recipientName' => (string) $authUser['fullName'],
                'userId' => $userId,
                'ipAddress' => $ip,
                'purposeLabel' => 'email update',
            ]);
            if (empty($delivery['ok'])) {
                $status = match ($delivery['code'] ?? '') {
                    'COOLDOWN_ACTIVE', 'RESEND_LIMIT' => 429,
                    'PROVIDER_NOT_CONFIGURED' => 503,
                    default => 502,
                };
                jsonError((string) $delivery['message'], $status, [
                    'code' => $delivery['code'] ?? 'DELIVERY_FAILED',
                    'cooldownRemaining' => $delivery['cooldownRemaining'] ?? 0,
                ]);
            }
            jsonSuccess('Verification code sent to your new email address.', ['delivery' => $delivery, 'target' => maskEmailAddress($newEmail)]);
        }

        $cc = normalizeCountryCode((string) ($input['countryCode'] ?? $authUser['countryCode'] ?? 'IN'));
        $phone = cleanString($input['phone'] ?? '', 30);
        $normPhone = normalizePhoneNumber($cc, $phone);
        if ($normPhone === null) {
            jsonError('Please enter a valid mobile number with country code.', 422, ['phone' => 'Invalid mobile number.']);
        }
        $existingPhone = UserModel::findByNormalizedPhone($pdo, $normPhone);
        if ($existingPhone !== null && (int) $existingPhone['id'] !== $userId) {
            jsonError('This mobile number is already registered to another account.', 409, ['phone' => 'Mobile number already in use.']);
        }
        $delivery = VerificationModel::issueCode($pdo, [
            'channel' => 'sms',
            'purpose' => 'change_mobile',
            'targetValue' => $normPhone,
            'recipientName' => (string) $authUser['fullName'],
            'userId' => $userId,
            'ipAddress' => $ip,
            'purposeLabel' => 'mobile number update',
        ]);
        if (empty($delivery['ok'])) {
            $status = match ($delivery['code'] ?? '') {
                'COOLDOWN_ACTIVE', 'RESEND_LIMIT' => 429,
                'PROVIDER_NOT_CONFIGURED' => 503,
                default => 502,
            };
            jsonError((string) $delivery['message'], $status, [
                'code' => $delivery['code'] ?? 'DELIVERY_FAILED',
                'cooldownRemaining' => $delivery['cooldownRemaining'] ?? 0,
            ]);
        }
        jsonSuccess('OTP sent to your new mobile number.', ['delivery' => $delivery, 'target' => maskPhoneNumber($normPhone)]);
    }

    if ($action === 'confirm_contact_change') {
        $channel = strtolower(cleanString($input['channel'] ?? '', 10));
        $code = cleanString($input['code'] ?? '', 16);

        if ($channel === 'email') {
            $newEmail = strtolower(cleanString($input['email'] ?? '', 191));
            if (!isValidEmailAddress($newEmail)) {
                jsonError('Valid email address is required.', 422);
            }
            $existing = UserModel::findByEmail($pdo, $newEmail);
            if ($existing !== null && (int) $existing['id'] !== $userId) {
                jsonError('This email address is already registered to another account.', 409);
            }
            $res = VerificationModel::verifyCode($pdo, 'email', 'change_email', $newEmail, $code);
            if (empty($res['ok'])) {
                jsonError((string) $res['message'], 422, ['code' => $res['message']]);
            }
            $pdo->prepare('UPDATE users SET email = :e, email_verified_at = UTC_TIMESTAMP() WHERE id = :id')
                ->execute([':e' => $newEmail, ':id' => $userId]);
            AuditLogModel::record($pdo, 'auth.email_verified_updated', 'success', $userId, $newEmail, (string) $authUser['role'], 'user', (string) $authUser['id']);
            $updated = UserModel::findPublicById($pdo, $userId);
            jsonSuccess('Email address verified and updated.', ['user' => $updated ? UserModel::toApiResponse($updated) : null]);
        }

        if ($channel === 'sms') {
            $cc = normalizeCountryCode((string) ($input['countryCode'] ?? $authUser['countryCode'] ?? 'IN'));
            $phone = cleanString($input['phone'] ?? '', 30);
            $normPhone = normalizePhoneNumber($cc, $phone);
            if ($normPhone === null) {
                jsonError('Valid mobile number is required.', 422);
            }
            $existingPhone = UserModel::findByNormalizedPhone($pdo, $normPhone);
            if ($existingPhone !== null && (int) $existingPhone['id'] !== $userId) {
                jsonError('This mobile number is already registered to another account.', 409);
            }
            $res = VerificationModel::verifyCode($pdo, 'sms', 'change_mobile', $normPhone, $code);
            if (empty($res['ok'])) {
                jsonError((string) $res['message'], 422, ['code' => $res['message']]);
            }
            $pdo->prepare(
                'UPDATE users SET country_code = :cc, phone = :p, normalized_phone = :np, verified_phone_key = :vp, mobile_verified_at = UTC_TIMESTAMP() WHERE id = :id'
            )->execute([
                ':cc' => $cc,
                ':p' => $phone,
                ':np' => $normPhone,
                ':vp' => $normPhone,
                ':id' => $userId,
            ]);
            AuditLogModel::record($pdo, 'auth.mobile_verified_updated', 'success', $userId, (string) $authUser['email'], (string) $authUser['role'], 'user', (string) $authUser['id']);
            $updated = UserModel::findPublicById($pdo, $userId);
            jsonSuccess('Mobile number verified and updated.', [
                'user' => $updated ? UserModel::toApiResponse($updated) : null,
                'completion' => $updated ? UserModel::computeCompletion($updated) : null,
            ]);
        }

        jsonError('Invalid contact channel.', 422);
    }

    if ($action === 'verify_reauth') {
        $userRow = UserModel::findById($pdo, $userId);
        if (!$userRow) {
            jsonError('Account not found.', 404);
        }
        if (($userRow['password_hash'] ?? '') !== '') {
            $currentPassword = (string) ($input['currentPassword'] ?? '');
            if ($currentPassword === '' || !password_verify($currentPassword, (string) $userRow['password_hash'])) {
                AuditLogModel::record($pdo, 'candidate.google_link_reauth_failed', 'warning', $userId, (string) $authUser['email'], (string) $authUser['role'], 'auth', 'reauth');
                jsonError('Current password is incorrect.', 422, ['currentPassword' => 'Current password does not match.']);
            }
        }
        $reauthToken = createGoogleLinkReauthToken($userId, $currentTokenId, 300);
        AuditLogModel::record($pdo, 'candidate.google_link_reauth_verified', 'info', $userId, (string) $authUser['email'], (string) $authUser['role'], 'auth', 'reauth');
        jsonSuccess('Identity re-verified. Select your Google account to link.', [
            'reauthToken' => $reauthToken,
        ]);
    }

    if ($action === 'link_google') {
        if (UserModel::isPrivilegedStaffRole($authUser['role'] ?? '') || !empty($authUser['isSuperAdmin'])) {
            AuditLogModel::record($pdo, 'admin.google_link_blocked', 'warning', $userId, (string) $authUser['email'], (string) $authUser['role'], 'auth', 'google_link');
            jsonError('Google linking is not permitted for administrative accounts.', 403);
        }

        $userRow = UserModel::findById($pdo, $userId);
        if (!$userRow) {
            jsonError('Account not found.', 404);
        }

        // Require recent reauthentication when the account has a local password
        if (($userRow['password_hash'] ?? '') !== '') {
            $reauthToken = trim((string) ($input['reauthToken'] ?? ''));
            $currentPassword = (string) ($input['currentPassword'] ?? '');
            $reauthOk = ($reauthToken !== '' && verifyGoogleLinkReauthToken($reauthToken, $userId, $currentTokenId))
                || ($currentPassword !== '' && password_verify($currentPassword, (string) $userRow['password_hash']));
            if (!$reauthOk) {
                AuditLogModel::record($pdo, 'candidate.google_link_failed', 'warning', $userId, (string) $authUser['email'], 'student', 'auth', 'reauth_required');
                jsonError('Please verify your current password before linking a Google account.', 403, [
                    'code' => 'REAUTH_REQUIRED',
                ]);
            }
        }

        $googleClientId = trim((string) envValue('GOOGLE_CLIENT_ID', ''));
        if ($googleClientId === '') {
            AuditLogModel::record($pdo, 'candidate.google_link_failed', 'warning', $userId, (string) $authUser['email'], 'student', 'auth', 'google_not_configured');
            jsonError('Google Sign-In is not configured on the server yet.', 503);
        }
        $credential = trim((string) ($input['credential'] ?? ''));
        if ($credential === '' || substr_count($credential, '.') !== 2) {
            AuditLogModel::record($pdo, 'candidate.google_link_failed', 'warning', $userId, (string) $authUser['email'], 'student', 'auth', 'invalid_token_format');
            jsonError('A valid Google ID token is required.', 422);
        }
        try {
            $verified = verifyGoogleIdToken($credential, $googleClientId);
        } catch (RuntimeException $e) {
            AuditLogModel::record($pdo, 'candidate.google_link_failed', 'warning', $userId, (string) $authUser['email'], 'student', 'auth', 'token_verification_failed');
            jsonError($e->getMessage(), 401);
        }

        $other = UserModel::findByGoogleSub($pdo, $verified['sub']);
        if ($other !== null && (int) $other['id'] !== $userId) {
            AuditLogModel::record($pdo, 'candidate.google_link_failed', 'warning', $userId, (string) $authUser['email'], 'student', 'auth', 'google_sub_already_linked');
            jsonError('This Google account is already linked to another SkillsPath account.', 409);
        }
        if (!empty($userRow['google_sub']) && !hash_equals((string) $userRow['google_sub'], $verified['sub'])) {
            AuditLogModel::record($pdo, 'candidate.google_link_failed', 'warning', $userId, (string) $authUser['email'], 'student', 'auth', 'already_linked_different_google');
            jsonError('Another Google account is already linked to your profile. Unlink it first.', 409);
        }

        UserModel::linkGoogleSub($pdo, $userId, $verified['sub'], (string) ($userRow['auth_provider'] ?? 'local'));
        AuditLogModel::record($pdo, 'candidate.google_linked', 'success', $userId, (string) $authUser['email'], 'student', 'user', (string) $authUser['id']);
        $updated = UserModel::findPublicById($pdo, $userId);
        $snap = fetchAccountSecuritySnapshot($pdo, $userId, $currentTokenId);
        jsonSuccess('Google account linked successfully.', array_merge([
            'user' => $updated ? UserModel::toApiResponse($updated) : null,
            'completion' => $updated ? UserModel::computeCompletion($updated) : null,
        ], $snap));
    }

    if ($action === 'unlink_google') {
        $userRow = UserModel::findById($pdo, $userId);
        if (!$userRow || empty($userRow['google_sub'])) {
            AuditLogModel::record($pdo, 'candidate.google_unlink_failed', 'warning', $userId, (string) $authUser['email'], 'student', 'auth', 'not_linked');
            jsonError('No Google account is currently linked.', 422);
        }
        if (($userRow['password_hash'] ?? '') === '' && empty($userRow['mobile_verified_at'])) {
            AuditLogModel::record($pdo, 'candidate.google_unlink_failed', 'warning', $userId, (string) $authUser['email'], 'student', 'auth', 'no_fallback_login_method');
            jsonError('Set a password or verify a mobile number before unlinking Google.', 422);
        }
        $pdo->prepare("UPDATE users SET google_sub = NULL, auth_provider = 'local' WHERE id = :id")
            ->execute([':id' => $userId]);
        AuditLogModel::record($pdo, 'candidate.google_unlinked', 'info', $userId, (string) $authUser['email'], 'student', 'user', (string) $authUser['id']);
        $updated = UserModel::findPublicById($pdo, $userId);
        $snap = fetchAccountSecuritySnapshot($pdo, $userId, $currentTokenId);
        jsonSuccess('Google account unlinked.', array_merge([
            'user' => $updated ? UserModel::toApiResponse($updated) : null,
            'completion' => $updated ? UserModel::computeCompletion($updated) : null,
        ], $snap));
    }

    if ($action === 'revoke_session') {
        $sessionId = (int) ($input['sessionId'] ?? 0);
        if ($sessionId <= 0 || $sessionId === $currentTokenId) {
            jsonError('Select another active session to revoke (use Logout for the current session).', 422);
        }
        $stmt = $pdo->prepare(
            'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE id = :sid AND user_id = :uid AND revoked_at IS NULL'
        );
        $stmt->execute([':sid' => $sessionId, ':uid' => $userId]);
        AuditLogModel::record($pdo, 'auth.session_revoked', 'info', $userId, (string) $authUser['email'], (string) $authUser['role'], 'auth_token', (string) $sessionId);
        $snap = fetchAccountSecuritySnapshot($pdo, $userId, $currentTokenId);
        jsonSuccess('Session revoked.', $snap);
    }

    if ($action === 'revoke_other_sessions') {
        $stmt = $pdo->prepare(
            'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE user_id = :uid AND id <> :cur AND revoked_at IS NULL'
        );
        $stmt->execute([':uid' => $userId, ':cur' => $currentTokenId]);
        AuditLogModel::record($pdo, 'auth.other_sessions_revoked', 'info', $userId, (string) $authUser['email'], (string) $authUser['role'], 'user', (string) $authUser['id']);
        $snap = fetchAccountSecuritySnapshot($pdo, $userId, $currentTokenId);
        jsonSuccess('All other active sessions have been signed out.', $snap);
    }

    jsonError('Unsupported account action.', 400);
} catch (Throwable $e) {
    error_log('[auth/account] Error: ' . $e->getMessage());
    jsonError('Account security service is temporarily unavailable.', 503);
}
