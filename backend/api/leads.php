<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/LeadModel.php';

applyCorsHeaders();
requireMethod('POST');
enforceRateLimit('leads_post', 12, 300);

$input = readJsonBody();
[$valid, $clean, $errors] = validateLeadPayload($input);

if (!$valid) {
    jsonError('Please review the highlighted fields and try again.', 422, $errors);
}

try {
    $pdo = getDbConnection();
    $authUser = getCurrentAuthUser($pdo);
    $userId = $authUser ? (int) $authUser['dbId'] : null;

    $duplicate = LeadModel::findRecentDuplicate(
        $pdo,
        $clean['email'],
        $clean['programme_label'],
        $clean['study_mode']
    );
    if ($duplicate) {
        jsonError(
            'A matching enquiry was already received recently.',
            409,
            ['duplicate' => 'Reference ' . $duplicate['reference_id'] . ' is already recorded.']
        );
    }

    $lead = LeadModel::createLead($pdo, $clean, $userId, getClientIp());

    jsonSuccess('Programme enquiry saved successfully.', [
        'lead' => $lead,
    ], 201);
} catch (Throwable $e) {
    error_log('[leads] Failed to persist enquiry record.');
    jsonError('Unable to save your enquiry right now. Database service unavailable.', 503);
}
