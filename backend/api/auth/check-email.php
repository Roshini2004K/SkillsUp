<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/models/UserModel.php';

applyCorsHeaders();
requireMethod('POST');
enforceRateLimit('auth_check_email', 20, 300);

$input = readJsonBody();
$email = strtolower(cleanString($input['email'] ?? '', 191));

if (!isValidEmailAddress($email)) {
    jsonError('Please enter a valid email address.', 422, [
        'email' => 'Please enter a valid email address.',
    ]);
}

try {
    $pdo = getDbConnection();
    $userRow = UserModel::findByEmail($pdo, $email);
    $isPrivilegedStaff = $userRow !== null && (
        UserModel::isPrivilegedStaffRole($userRow['role'] ?? '') ||
        !empty($userRow['is_super_admin'])
    );

    // Privacy-preserving response: never expose administrator or advisor accounts or metadata.
    jsonSuccess('Email check completed.', [
        'exists' => $userRow !== null && !$isPrivilegedStaff,
        'hasPassword' => $userRow !== null && !$isPrivilegedStaff && ((string) ($userRow['password_hash'] ?? '')) !== '',
    ]);
} catch (Throwable $e) {
    error_log('[auth/check-email] Failed to check email availability.');
    jsonError('Authentication service is currently unavailable.', 503);
}
