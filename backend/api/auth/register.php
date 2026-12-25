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
enforceRateLimit('auth_register', 10, 300);

$input = readJsonBody();
$requestedRole = strtolower(trim((string) ($input['role'] ?? 'student')));
if (($requestedRole !== '' && $requestedRole !== 'student') || !empty($input['isSuperAdmin']) || !empty($input['is_super_admin'])) {
    jsonError('Public registration is only available for candidate accounts.', 403, [
        'role' => 'Cannot register administrative or institution staff accounts publicly.',
    ]);
}

[$valid, $clean, $errors] = validateRegisterPayload($input);

if (!$valid) {
    jsonError('Please review the highlighted registration fields.', 422, $errors);
}

try {
    $pdo = getDbConnection();
    $existing = UserModel::findByEmail($pdo, $clean['email']);
    if ($existing !== null) {
        jsonError('Email already exists. Please log in or use another email.', 409, [
            'email' => 'Email address is already registered.',
            'code' => 'DUPLICATE_EMAIL',
        ]);
    }

    $createdUser = UserModel::createStudent($pdo, $clean);
    if (empty($createdUser) || empty($createdUser['dbId'])) {
        jsonError('Unable to create user account.', 500);
    }

    $csrfToken = issueAuthSession($pdo, (int) $createdUser['dbId'], false, false);

    AuditLogModel::record(
        $pdo,
        'candidate.register_success',
        'success',
        (int) $createdUser['dbId'],
        (string) ($createdUser['email'] ?? $clean['email']),
        (string) ($createdUser['role'] ?? 'student'),
        'user',
        (string) ($createdUser['id'] ?? '')
    );

    jsonSuccess('Account created successfully.', [
        'user' => UserModel::toApiResponse($createdUser),
        'completion' => UserModel::computeCompletion($createdUser),
        'csrfToken' => $csrfToken,
    ], 201);
} catch (Throwable $e) {
    error_log('[auth/register] Failed to register account.');
    jsonError('Authentication service is currently unavailable.', 503);
}
