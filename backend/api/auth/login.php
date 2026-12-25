<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
requireMethod('POST');
enforceRateLimit('auth_login', 15, 300);

$input = readJsonBody();
[$valid, $clean, $errors] = validateLoginPayload($input);

if (!$valid) {
    jsonError('Please enter your email and password.', 422, $errors);
}

try {
    $pdo = getDbConnection();
    $email = $clean['email'];

    if (getIpEmailLockoutSeconds('public_login', $email) > 0) {
        AuditLogModel::record($pdo, 'candidate.login_locked', 'warning', null, $email, null, 'auth', 'public_login');
        jsonError('Too many failed sign-in attempts. Please wait a few minutes before trying again.', 429, [
            'lockout' => 'Account sign-in is temporarily locked.',
        ]);
    }

    $userRow = UserModel::findByEmail($pdo, $email);
    if ($userRow && UserModel::isAccountLocked($userRow) > 0) {
        AuditLogModel::record(
            $pdo,
            'candidate.login_locked',
            'warning',
            (int) $userRow['id'],
            $email,
            (string) $userRow['role'],
            'auth',
            'public_login'
        );
        jsonError('Too many failed sign-in attempts. Please wait a few minutes before trying again.', 429, [
            'lockout' => 'Account sign-in is temporarily locked.',
        ]);
    }

    if (!$userRow) {
        recordIpEmailFailure('public_login', $email, 8, 600);
        AuditLogModel::record($pdo, 'candidate.login_failed', 'failure', null, $email, null, 'auth', 'public_login');
        jsonError('Invalid email or password.', 401, [
            'credentials' => 'Invalid email or password.',
        ]);
    }

    // Strict security boundary: Staff accounts (Admin, Super Admin, Advisor, Institution Admin) must authenticate via /admin/login with TOTP 2FA.
    // Never reveal privileged account existence or issue an un-2FA'd session from the public login endpoint.
    if (UserModel::isPrivilegedStaffRole($userRow['role'] ?? '') || !empty($userRow['is_super_admin'])) {
        recordIpEmailFailure('public_login', $email, 5, 900);
        AuditLogModel::record(
            $pdo,
            'admin.public_login_blocked',
            'warning',
            (int) $userRow['id'],
            $email,
            (string) $userRow['role'],
            'auth',
            'public_login'
        );
        jsonError('Invalid email or password.', 401, [
            'credentials' => 'Invalid email or password.',
        ]);
    }

    if (($userRow['password_hash'] ?? '') === '') {
        AuditLogModel::record(
            $pdo,
            'candidate.login_failed',
            'failure',
            (int) $userRow['id'],
            $email,
            (string) $userRow['role'],
            'auth',
            'no_local_password'
        );
        jsonError(
            'This account uses Google Sign-In. Please click Continue with Google, or use Forgot Password to set a password.',
            401,
            ['credentials' => 'No password is set for this Google account yet.']
        );
    }

    if (!password_verify($clean['password'], (string) $userRow['password_hash'])) {
        recordIpEmailFailure('public_login', $email, 8, 600);
        UserModel::recordFailedLogin($pdo, (int) $userRow['id'], 8, 600);
        AuditLogModel::record(
            $pdo,
            'candidate.login_failed',
            'failure',
            (int) $userRow['id'],
            $email,
            (string) $userRow['role'],
            'auth',
            'bad_password'
        );
        jsonError('Invalid email or password.', 401, [
            'credentials' => 'Invalid email or password.',
        ]);
    }

    if (($userRow['status'] ?? '') !== 'active') {
        $statusMsg = ($userRow['status'] === 'suspended')
            ? 'This account has been suspended. Please contact support.'
            : 'Your account is not verified yet.';
        AuditLogModel::record(
            $pdo,
            'candidate.login_blocked_status',
            'warning',
            (int) $userRow['id'],
            $email,
            (string) $userRow['role'],
            'user',
            (string) $userRow['public_id'],
            ['status' => $userRow['status'] ?? '']
        );
        jsonError($statusMsg, 403, ['account' => $statusMsg]);
    }

    clearIpEmailFailures('public_login', $email);
    $rememberMe = !array_key_exists('rememberMe', $input) || !empty($input['rememberMe']);
    recordDeviceLoginAndAlert($pdo, $userRow);
    UserModel::touchLastLogin($pdo, (int) $userRow['id']);
    $csrfToken = issueAuthSession($pdo, (int) $userRow['id'], false, false, $rememberMe);

    $publicUser = UserModel::findPublicById($pdo, (int) $userRow['id']) ?? UserModel::formatPublicUser($userRow);

    AuditLogModel::record(
        $pdo,
        'candidate.login_success',
        'success',
        (int) $userRow['id'],
        $email,
        (string) $userRow['role'],
        'user',
        (string) ($publicUser['id'] ?? '')
    );

    jsonSuccess('Signed in successfully.', [
        'user' => UserModel::toApiResponse($publicUser),
        'completion' => UserModel::computeCompletion($publicUser),
        'csrfToken' => $csrfToken,
    ]);
} catch (Throwable $e) {
    error_log('[auth/login] Sign-in failure due to backend/DB error.');
    jsonError('Authentication service is currently unavailable.', 503);
}
