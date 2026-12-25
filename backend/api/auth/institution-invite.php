<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/helpers/phone.php';
require_once $rootDir . '/helpers/sms.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/VerificationModel.php';
require_once $rootDir . '/models/AuditLogModel.php';
require_once $rootDir . '/models/NotificationModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');
enforceRateLimit('auth_institution_invite', 20, 300);

function findInvitationByRawToken(PDO $pdo, string $rawToken): ?array
{
    $rawToken = trim($rawToken);
    if (strlen($rawToken) < 20) {
        return null;
    }
    $hash = hash('sha256', $rawToken);
    $stmt = $pdo->prepare(
        "SELECT iai.*, u.full_name, u.public_id AS user_public_id, u.status AS user_status,
                un.name AS university_name, un.public_id AS university_public_id,
                iu.status AS assignment_status
         FROM institution_admin_invitations iai
         INNER JOIN users u ON u.id = iai.user_id
         INNER JOIN universities un ON un.id = iai.university_id
         LEFT JOIN institution_users iu ON iu.user_id = iai.user_id AND iu.university_id = iai.university_id
         WHERE iai.token_hash = :hash
         ORDER BY iai.id DESC
         LIMIT 1"
    );
    $stmt->execute([':hash' => $hash]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function requireActiveInvitationOrError(PDO $pdo, string $rawToken): array
{
    $invite = findInvitationByRawToken($pdo, $rawToken);
    if (!$invite) {
        jsonError('This institution administrator invitation link is invalid.', 404, ['code' => 'INVITE_INVALID']);
    }
    if (($invite['status'] ?? '') === 'accepted') {
        jsonError('This invitation has already been accepted. Please sign in at the Staff Portal.', 410, ['code' => 'INVITE_ACCEPTED']);
    }
    $expiresTs = strtotime((string) ($invite['expires_at'] ?? '') . ' UTC');
    if (($invite['status'] ?? '') === 'expired' || ($expiresTs !== false && $expiresTs <= time())) {
        jsonError('This institution administrator invitation link has expired. Please ask your Super Admin to resend the invitation.', 410, ['code' => 'INVITE_EXPIRED']);
    }
    if (($invite['status'] ?? '') !== 'pending') {
        jsonError('This institution administrator invitation link is no longer active.', 410, ['code' => 'INVITE_INACTIVE']);
    }
    if (($invite['user_status'] ?? '') === 'suspended' || ($invite['assignment_status'] ?? '') === 'suspended') {
        jsonError('This institution administrator account has been suspended. Please contact SkillsPath Super Admin.', 403, ['code' => 'ACCOUNT_SUSPENDED']);
    }
    return $invite;
}

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $token = (string) ($_GET['token'] ?? '');
        $invite = requireActiveInvitationOrError($pdo, $token);

        $hasPhone = trim((string) ($invite['normalized_phone'] ?? '')) !== '';
        $requiresMobileOtp = $hasPhone && SmsProvider::isConfigured() && empty($invite['mobile_verified_at']);

        jsonSuccess('Invitation loaded.', [
            'inviteId' => $invite['public_id'],
            'fullName' => $invite['full_name'],
            'maskedEmail' => maskEmailAddress((string) $invite['email']),
            'maskedPhone' => $hasPhone ? maskPhoneNumber((string) $invite['normalized_phone']) : '',
            'universityName' => $invite['university_name'],
            'mobileVerified' => !empty($invite['mobile_verified_at']),
            'requiresMobileOtp' => $requiresMobileOtp,
            'smsConfigured' => SmsProvider::isConfigured(),
            'expiresAt' => gmdate('c', strtotime((string) $invite['expires_at']) ?: time()),
        ]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 30));
    $token = (string) ($input['token'] ?? '');
    $invite = requireActiveInvitationOrError($pdo, $token);

    $ip = getClientIp();
    $hasPhone = trim((string) ($invite['normalized_phone'] ?? '')) !== '';
    $requiresMobileOtp = $hasPhone && SmsProvider::isConfigured() && empty($invite['mobile_verified_at']);

    if ($action === 'send_mobile_otp') {
        if (!$hasPhone) {
            jsonError('No mobile number is registered on this invitation.', 422);
        }
        $delivery = VerificationModel::issueCode($pdo, [
            'channel' => 'sms',
            'purpose' => 'admin_invite',
            'targetValue' => (string) $invite['normalized_phone'],
            'recipientName' => (string) $invite['full_name'],
            'userId' => (int) $invite['user_id'],
            'ipAddress' => $ip,
            'purposeLabel' => 'Institution Admin mobile verification',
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
        jsonSuccess('Mobile verification OTP sent.', ['delivery' => $delivery]);
    }

    if ($action === 'accept') {
        $otpCode = cleanString($input['otpCode'] ?? '', 16);
        $password = (string) ($input['password'] ?? '');
        $confirmPassword = (string) ($input['confirmPassword'] ?? '');

        $pwErr = validatePasswordStrength($password);
        if ($pwErr !== null) {
            jsonError($pwErr, 422, ['password' => $pwErr]);
        }
        if ($password !== $confirmPassword) {
            jsonError('Passwords do not match.', 422, ['confirmPassword' => 'Passwords do not match.']);
        }

        if ($requiresMobileOtp) {
            $ver = VerificationModel::verifyCode(
                $pdo,
                'sms',
                'admin_invite',
                (string) $invite['normalized_phone'],
                $otpCode
            );
            if (empty($ver['ok'])) {
                jsonError((string) $ver['message'], 422, ['otpCode' => $ver['message']]);
            }
        }

        $pdo->beginTransaction();
        try {
            $pwHash = password_hash($password, PASSWORD_DEFAULT);
            $verifiedPhone = $requiresMobileOtp ? (string) $invite['normalized_phone'] : null;
            $pdo->prepare(
                "UPDATE users
                 SET password_hash = :hash,
                     status = 'active',
                     email_verified_at = UTC_TIMESTAMP(),
                     mobile_verified_at = CASE WHEN :vp1 IS NOT NULL THEN UTC_TIMESTAMP() ELSE mobile_verified_at END,
                     verified_phone_key = COALESCE(:vp2, verified_phone_key),
                     terms_accepted_at = COALESCE(terms_accepted_at, UTC_TIMESTAMP())
                 WHERE id = :uid"
            )->execute([
                ':hash' => $pwHash,
                ':vp1' => $verifiedPhone,
                ':vp2' => $verifiedPhone,
                ':uid' => (int) $invite['user_id'],
            ]);

            $pdo->prepare(
                "UPDATE institution_admin_invitations
                 SET status = 'accepted',
                     email_verified_at = UTC_TIMESTAMP(),
                     mobile_verified_at = CASE WHEN :vp3 IS NOT NULL THEN UTC_TIMESTAMP() ELSE mobile_verified_at END,
                     accepted_at = UTC_TIMESTAMP()
                 WHERE id = :id"
            )->execute([
                ':vp3' => $verifiedPhone,
                ':id' => (int) $invite['id'],
            ]);

            AuditLogModel::record(
                $pdo,
                'institution_admin.invite_accepted',
                'success',
                (int) $invite['user_id'],
                (string) $invite['email'],
                'institution_admin',
                'institution_admin_invitation',
                (string) $invite['public_id'],
                ['universityName' => $invite['university_name']]
            );

            $pdo->commit();
            NotificationModel::notifySuperAdmins(
                $pdo,
                'Institution Admin Invitation Accepted',
                "{$invite['full_name']} activated their Institution Admin account for {$invite['university_name']}."
            );
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        jsonSuccess('Institution Administrator account activated. Please sign in via the Staff Admin Portal with 2FA.', [
            'activated' => true,
            'loginPath' => '/admin/login',
        ]);
    }

    jsonError('Unsupported invitation action.', 400);
} catch (Throwable $e) {
    error_log('[auth/institution-invite] Error: ' . $e->getMessage());
    jsonError('Invitation service is temporarily unavailable.', 503);
}
