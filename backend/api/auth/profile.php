<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'PUT', 'PATCH');

try {
    $pdo = getDbConnection();
    $authUser = requireAuthUser($pdo);

    if ($method === 'GET') {
        jsonSuccess('Profile loaded successfully.', [
            'user' => UserModel::toApiResponse($authUser),
            'completion' => UserModel::computeCompletion($authUser),
        ]);
    }

    $input = readJsonBody();
    [$valid, $cleanFields, $errors] = validateProfileUpdatePayload($input);

    if (!$valid) {
        jsonError('Please check your profile inputs.', 422, $errors);
    }

    $updatedUser = UserModel::updateProfile($pdo, (int) $authUser['dbId'], $cleanFields);
    if (!$updatedUser) {
        jsonError('User profile not found.', 404);
    }

    jsonSuccess('Profile updated successfully.', [
        'user' => UserModel::toApiResponse($updatedUser),
        'completion' => UserModel::computeCompletion($updatedUser),
    ]);
} catch (Throwable $e) {
    error_log('[auth/profile] Profile operation failed.');
    jsonError('Profile service is currently unavailable.', 503);
}
