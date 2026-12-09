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

applyCorsHeaders();
requireMethod('POST');
enforceRateLimit('auth_register', 10, 300);

$input = readJsonBody();
[$valid, $clean, $errors] = validateRegisterPayload($input);

if (!$valid) {
    jsonError('Please review the highlighted registration fields.', 422, $errors);
}

try {
    $pdo = getDbConnection();
    $existing = UserModel::findByEmail($pdo, $clean['email']);
    if ($existing !== null) {
        jsonError('An account with this email address already exists.', 409, [
            'email' => 'Email address is already registered.',
        ]);
    }

    $createdUser = UserModel::createStudent($pdo, $clean);
    if (empty($createdUser) || empty($createdUser['dbId'])) {
        jsonError('Unable to create user account.', 500);
    }

    issueAuthSession($pdo, (int) $createdUser['dbId']);

    jsonSuccess('Account created successfully.', [
        'user' => UserModel::toApiResponse($createdUser),
        'completion' => UserModel::computeCompletion($createdUser),
    ], 201);
} catch (Throwable $e) {
    error_log('[auth/register] Failed to register account.');
    jsonError('Authentication service is currently unavailable.', 503);
}
