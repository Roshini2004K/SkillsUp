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

    if ($method === 'GET') {
        $ctx = resolveAuthSessionContext($pdo, false);
        if ($ctx === null) {
            if (($_GET['optional'] ?? '') === '1') {
                jsonSuccess('No active session.', [
                    'authenticated' => false,
                    'user' => null,
                ]);
            }
            jsonError('Authentication required.', 401, ['auth' => 'Please sign in to continue.']);
        }
        $authUser = $ctx['user'];
        jsonSuccess('Profile loaded successfully.', [
            'user' => UserModel::toApiResponse($authUser),
            'completion' => UserModel::computeCompletion($authUser),
            'csrfToken' => $ctx['csrfToken'],
        ]);
    }

    $authUser = requireAuthUser($pdo);
    $input = readJsonBody();
    [$valid, $cleanFields, $errors] = validateProfileUpdatePayload($input);

    if (!$valid) {
        jsonError('Please check your profile inputs.', 422, $errors);
    }

    // Verified contact details may only change through the OTP-verified Account Settings flow.
    if (array_key_exists('phone', $cleanFields) && !empty($authUser['mobileVerified'])) {
        $currentDigits = preg_replace('/\D+/', '', (string) ($authUser['phone'] ?? '')) ?? '';
        $newDigits = preg_replace('/\D+/', '', (string) $cleanFields['phone']) ?? '';
        if ($currentDigits !== $newDigits) {
            jsonError('Your mobile number is verified. Change it from Account Settings so the new number can be verified by OTP.', 422, [
                'phone' => 'Verified mobile numbers can only be changed through OTP verification in Account Settings.',
            ]);
        }
        unset($cleanFields['phone']);
    }
    unset($cleanFields['email'], $cleanFields['email_verified_at'], $cleanFields['mobile_verified_at']);
    if (empty($cleanFields)) {
        $currentUser = UserModel::findPublicById($pdo, (int) $authUser['dbId']);
        jsonSuccess('Profile is already up to date.', [
            'user' => $currentUser ? UserModel::toApiResponse($currentUser) : null,
            'completion' => $currentUser ? UserModel::computeCompletion($currentUser) : null,
        ]);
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
