<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/ContactModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

if ($method === 'GET') {
    try {
        $pdo = getDbConnection();
        $authUser = requireAuthUser($pdo);
        $messages = ContactModel::listForUser($pdo, (int) $authUser['dbId']);
        jsonSuccess('Support enquiries loaded successfully.', [
            'enquiries' => $messages,
        ]);
    } catch (Throwable $e) {
        error_log('[contact] Failed to load support enquiries.');
        jsonError('Unable to load support enquiries right now.', 503);
    }
}

enforceRateLimit('contact_post', 10, 300);

$input = readJsonBody();
[$valid, $clean, $errors] = validateContactPayload($input);

if (!$valid) {
    jsonError('Please fix the highlighted fields before submitting.', 422, $errors);
}

try {
    $pdo = getDbConnection();
    $authUser = getCurrentAuthUser($pdo);
    $userId = $authUser ? (int) $authUser['dbId'] : null;

    $duplicate = ContactModel::findRecentDuplicate(
        $pdo,
        $clean['email'],
        $clean['subject'],
        $clean['message']
    );
    if ($duplicate) {
        jsonError(
            'An identical message was already submitted recently.',
            409,
            ['duplicate' => 'Reference ' . $duplicate['reference_id'] . ' has already been logged.']
        );
    }

    $saved = ContactModel::createMessage($pdo, $clean, $userId, getClientIp());

    jsonSuccess('Contact message submitted successfully.', [
        'contactMessage' => $saved,
    ], 201);
} catch (Throwable $e) {
    error_log('[contact] Failed to persist contact message.');
    jsonError('Unable to submit your message right now. Database service unavailable.', 503);
}
