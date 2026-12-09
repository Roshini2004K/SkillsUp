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
enforceRateLimit('auth_login', 15, 300);

$input = readJsonBody();
[$valid, $clean, $errors] = validateLoginPayload($input);

if (!$valid) {
    jsonError('Please enter your email and password.', 422, $errors);
}

try {
    $pdo = getDbConnection();
    $userRow = UserModel::findByEmail($pdo, $clean['email']);

    if (!$userRow || !password_verify($clean['password'], (string) $userRow['password_hash'])) {
        jsonError('Invalid email or password.', 401, [
            'credentials' => 'Invalid email or password.',
        ]);
    }

    if (($userRow['status'] ?? '') !== 'active') {
        $statusMsg = ($userRow['status'] === 'suspended')
            ? 'This account has been suspended. Please contact support.'
            : 'This account is pending verification before sign-in.';
        jsonError($statusMsg, 403, ['account' => $statusMsg]);
    }

    UserModel::touchLastLogin($pdo, (int) $userRow['id']);
    issueAuthSession($pdo, (int) $userRow['id']);

    $publicUser = UserModel::findPublicById($pdo, (int) $userRow['id']) ?? UserModel::formatPublicUser($userRow);

    jsonSuccess('Signed in successfully.', [
        'user' => UserModel::toApiResponse($publicUser),
        'completion' => UserModel::computeCompletion($publicUser),
    ]);
} catch (Throwable $e) {
    error_log('[auth/login] Sign-in failure due to backend/DB error.');
    jsonError('Authentication service is currently unavailable.', 503);
}
