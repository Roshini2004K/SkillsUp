<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/config/env.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/helpers/google_oauth.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
requireMethod('POST');
enforceRateLimit('auth_google', 15, 300);

$googleClientId = trim((string) envValue('GOOGLE_CLIENT_ID', ''));
if ($googleClientId === '') {
    jsonError(
        'Google Sign-In is not configured on the server yet (GOOGLE_CLIENT_ID is missing).',
        503,
        ['google' => 'Server Google OAuth configuration is incomplete.', 'code' => 'GOOGLE_NOT_CONFIGURED']
    );
}

$input = readJsonBody();
$credential = trim((string) ($input['credential'] ?? ''));

if ($credential === '' || substr_count($credential, '.') !== 2) {
    jsonError('Invalid Google authentication token.', 422, [
        'credential' => 'A valid Google ID token is required.',
    ]);
}

try {
    $verified = verifyGoogleIdToken($credential, $googleClientId);
} catch (RuntimeException $e) {
    jsonError($e->getMessage(), 401, ['google' => $e->getMessage()]);
}

try {
    $pdo = getDbConnection();

    // Strict G4 security rule: Match ONLY an account safely linked to this Google identity (google_sub).
    // Never automatically link existing accounts based only on matching email.
    $linkedUser = UserModel::findByGoogleSub($pdo, $verified['sub']);

    if ($linkedUser !== null) {
        if (UserModel::isPrivilegedStaffRole($linkedUser['role'] ?? '') || !empty($linkedUser['is_super_admin'])) {
            AuditLogModel::record(
                $pdo,
                'admin.google_login_blocked',
                'warning',
                (int) $linkedUser['id'],
                (string) $linkedUser['email'],
                (string) $linkedUser['role'],
                'auth',
                'google_oauth'
            );
            jsonError('Administrator and advisor accounts must sign in via the secure Admin Portal with two-factor authentication.', 403, [
                'google' => 'Google OAuth is disabled for administrative accounts.',
            ]);
        }

        if (($linkedUser['status'] ?? '') !== 'active') {
            $statusMsg = ($linkedUser['status'] === 'suspended')
                ? 'This account has been suspended. Please contact support.'
                : 'This account is pending verification before sign-in.';
            jsonError($statusMsg, 403, ['account' => $statusMsg]);
        }

        $rememberMe = !array_key_exists('rememberMe', $input) || !empty($input['rememberMe']);
        recordDeviceLoginAndAlert($pdo, $linkedUser);
        UserModel::touchLastLogin($pdo, (int) $linkedUser['id']);
        $csrfToken = issueAuthSession($pdo, (int) $linkedUser['id'], false, false, $rememberMe);

        $publicUser = UserModel::findPublicById($pdo, (int) $linkedUser['id'])
            ?? UserModel::formatPublicUser($linkedUser);

        AuditLogModel::record(
            $pdo,
            'candidate.google_login_success',
            'success',
            (int) $linkedUser['id'],
            (string) $linkedUser['email'],
            (string) $linkedUser['role'],
            'user',
            (string) ($publicUser['id'] ?? '')
        );

        jsonSuccess('Signed in with Google successfully.', [
            'isNewUser' => false,
            'user' => UserModel::toApiResponse($publicUser),
            'completion' => UserModel::computeCompletion($publicUser),
            'csrfToken' => $csrfToken,
        ]);
    }

    // Check if email already exists without google_sub linked -> require explicit authenticated linking
    $emailMatch = UserModel::findByEmail($pdo, $verified['email']);
    if ($emailMatch !== null) {
        if (UserModel::isPrivilegedStaffRole($emailMatch['role'] ?? '') || !empty($emailMatch['is_super_admin'])) {
            AuditLogModel::record(
                $pdo,
                'admin.google_login_blocked',
                'warning',
                (int) $emailMatch['id'],
                (string) $emailMatch['email'],
                (string) $emailMatch['role'],
                'auth',
                'google_oauth_email_match'
            );
            jsonError('Administrator and advisor accounts must sign in via the secure Admin Portal with two-factor authentication.', 403, [
                'google' => 'Google OAuth is disabled for administrative accounts.',
            ]);
        }

        AuditLogModel::record(
            $pdo,
            'candidate.google_auto_link_prevented',
            'warning',
            (int) $emailMatch['id'],
            (string) $emailMatch['email'],
            (string) $emailMatch['role'],
            'auth',
            'google_oauth'
        );
        jsonError(
            'An account with this email already exists and is not linked to Google. Please sign in with your password or mobile OTP, then link Google in Account Security.',
            409,
            [
                'code' => 'GOOGLE_LINK_REQUIRED',
                'google' => 'Account linking required before signing in with Google.',
            ]
        );
    }

    // New candidate: do not create an active account without verified mobile number and consent.
    $googleSignupToken = createGoogleSignupToken($verified, 900);
    jsonSuccess('Google account verified. Complete mobile verification to create your SkillsPath account.', [
        'needsSignupCompletion' => true,
        'email' => $verified['email'],
        'fullName' => $verified['name'] !== '' ? $verified['name'] : 'SkillsPath Learner',
        'googleSignupToken' => $googleSignupToken,
    ]);
} catch (Throwable $e) {
    error_log('[auth/google] Google authentication failed: ' . $e->getMessage());
    jsonError('Google authentication service is temporarily unavailable.', 503);
}
