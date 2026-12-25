<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/helpers/phone.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/VerificationModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
requireMethod('POST');
enforceRateLimit('auth_mobile_login', 20, 300);

$input = readJsonBody();
$action = strtolower(cleanString($input['action'] ?? '', 30));
$countryCode = normalizeCountryCode((string) ($input['countryCode'] ?? 'IN'));
$phone = cleanString($input['phone'] ?? '', 30);
$normPhone = normalizePhoneNumber($countryCode, $phone);

if ($normPhone === null) {
    jsonError('Please enter a valid mobile number with country code.', 422, [
        'phone' => 'Invalid mobile number.',
    ]);
}

try {
    $pdo = getDbConnection();
    $ip = getClientIp();

    if ($action === 'send_otp') {
        if (!SmsProvider::isConfigured()) {
            jsonError(
                'Mobile OTP sign-in is currently unavailable because SMS delivery is not configured on the server.',
                503,
                ['code' => 'SMS_NOT_CONFIGURED']
            );
        }

        $userRow = UserModel::findByNormalizedPhone($pdo, $normPhone);

        // Security: never allow mobile-only login for Super Admin, Admin, Advisor, or Institution Admin
        if ($userRow !== null && (UserModel::isPrivilegedStaffRole($userRow['role'] ?? '') || !empty($userRow['is_super_admin']))) {
            AuditLogModel::record(
                $pdo,
                'admin.mobile_login_blocked',
                'warning',
                (int) $userRow['id'],
                (string) $userRow['email'],
                (string) $userRow['role'],
                'auth',
                'mobile_otp'
            );
            jsonSuccess(
                'If an eligible candidate account is registered with this mobile number, an OTP has been sent.',
                [
                    'maskedPhone' => maskPhoneNumber($normPhone),
                    'delivery' => ['sent' => true, 'configured' => true],
                    'cooldownSeconds' => VerificationModel::RESEND_COOLDOWN_SECONDS,
                    'expiresInSeconds' => VerificationModel::CODE_TTL_MINUTES * 60,
                ]
            );
        }

        if ($userRow === null || ($userRow['status'] ?? '') !== 'active') {
            // Non-disclosing response to prevent mobile enumeration
            jsonSuccess(
                'If an eligible candidate account is registered with this mobile number, an OTP has been sent.',
                [
                    'maskedPhone' => maskPhoneNumber($normPhone),
                    'delivery' => ['sent' => true, 'configured' => true],
                    'cooldownSeconds' => VerificationModel::RESEND_COOLDOWN_SECONDS,
                    'expiresInSeconds' => VerificationModel::CODE_TTL_MINUTES * 60,
                ]
            );
        }

        $delivery = VerificationModel::issueCode($pdo, [
            'channel' => 'sms',
            'purpose' => 'login_mobile',
            'targetValue' => $normPhone,
            'recipientName' => (string) ($userRow['full_name'] ?? 'Learner'),
            'userId' => (int) $userRow['id'],
            'ipAddress' => $ip,
            'purposeLabel' => 'sign-in',
        ]);

        if (empty($delivery['ok'])) {
            $errCode = (string) ($delivery['code'] ?? '');
            $status = match ($errCode) {
                'COOLDOWN_ACTIVE', 'RESEND_LIMIT' => 429,
                'PROVIDER_NOT_CONFIGURED' => 503,
                default => 502,
            };
            jsonError((string) $delivery['message'], $status, [
                'code' => $errCode,
                'cooldownRemaining' => $delivery['cooldownRemaining'] ?? 0,
            ]);
        }

        jsonSuccess(
            'If an eligible candidate account is registered with this mobile number, an OTP has been sent.',
            [
                'maskedPhone' => maskPhoneNumber($normPhone),
                'delivery' => $delivery,
                'cooldownSeconds' => VerificationModel::RESEND_COOLDOWN_SECONDS,
                'expiresInSeconds' => VerificationModel::CODE_TTL_MINUTES * 60,
            ]
        );
    }

    if ($action === 'verify_otp') {
        $code = cleanString($input['code'] ?? '', 16);
        $rememberMe = !array_key_exists('rememberMe', $input) || !empty($input['rememberMe']);

        $userRow = UserModel::findByNormalizedPhone($pdo, $normPhone);
        if (!$userRow || UserModel::isPrivilegedStaffRole($userRow['role'] ?? '') || !empty($userRow['is_super_admin'])) {
            jsonError('Invalid mobile number or verification code.', 401);
        }

        if (($userRow['status'] ?? '') !== 'active') {
            $statusMsg = ($userRow['status'] === 'suspended')
                ? 'This account has been suspended. Please contact support.'
                : 'This account is pending verification before sign-in.';
            jsonError($statusMsg, 403, ['account' => $statusMsg]);
        }

        if (UserModel::isAccountLocked($userRow) > 0) {
            jsonError('Too many failed sign-in attempts. Please wait a few minutes before trying again.', 429);
        }

        $res = VerificationModel::verifyCode($pdo, 'sms', 'login_mobile', $normPhone, $code);
        if (empty($res['ok'])) {
            UserModel::recordFailedLogin($pdo, (int) $userRow['id'], 8, 600);
            AuditLogModel::record(
                $pdo,
                'candidate.mobile_login_failed',
                'failure',
                (int) $userRow['id'],
                (string) $userRow['email'],
                'student',
                'auth',
                $res['code'] ?? 'bad_otp'
            );
            jsonError((string) $res['message'], 401, [
                'code' => $res['message'],
                'reason' => $res['code'] ?? '',
                'attemptsRemaining' => $res['attemptsRemaining'] ?? null,
            ]);
        }

        // If this user verified mobile OTP for the first time (e.g. legacy account), mark mobile_verified_at
        if (empty($userRow['mobile_verified_at'])) {
            try {
                $pdo->prepare(
                    "UPDATE users
                     SET mobile_verified_at = UTC_TIMESTAMP(),
                         normalized_phone = COALESCE(normalized_phone, :np),
                         verified_phone_key = COALESCE(verified_phone_key, :vp)
                     WHERE id = :id"
                )->execute([
                    ':np' => $normPhone,
                    ':vp' => $normPhone,
                    ':id' => (int) $userRow['id'],
                ]);
            } catch (Throwable $e) {
                // Ignore unique conflict on legacy duplicate phone
            }
        }

        recordDeviceLoginAndAlert($pdo, $userRow);
        UserModel::touchLastLogin($pdo, (int) $userRow['id']);
        $csrfToken = issueAuthSession($pdo, (int) $userRow['id'], false, false, $rememberMe);
        $publicUser = UserModel::findPublicById($pdo, (int) $userRow['id']) ?? UserModel::formatPublicUser($userRow);

        AuditLogModel::record(
            $pdo,
            'candidate.mobile_login_success',
            'success',
            (int) $userRow['id'],
            (string) $userRow['email'],
            'student',
            'user',
            (string) ($publicUser['id'] ?? '')
        );

        jsonSuccess('Signed in with mobile OTP successfully.', [
            'user' => UserModel::toApiResponse($publicUser),
            'completion' => UserModel::computeCompletion($publicUser),
            'csrfToken' => $csrfToken,
        ]);
    }

    jsonError('Unsupported mobile login action.', 400);
} catch (Throwable $e) {
    error_log('[auth/mobile-login] Error: ' . $e->getMessage());
    jsonError('Mobile authentication service is temporarily unavailable.', 503);
}
