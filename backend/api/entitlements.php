<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/EntitlementModel.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $candidate = requireRole($pdo, ['student']);
    $userId = (int) $candidate['dbId'];

    $entId = cleanString($_GET['id'] ?? '', 40);
    if ($entId !== '') {
        $entitlement = EntitlementModel::findByPublicId($pdo, $entId, $userId);
        if (!$entitlement) {
            jsonError('Course access entitlement not found.', 404);
        }
        jsonSuccess('Course access entitlement loaded successfully.', [
            'entitlement' => $entitlement,
        ]);
    }

    $entitlements = EntitlementModel::listForUser($pdo, $userId);
    jsonSuccess('Course access entitlements loaded successfully.', [
        'entitlements' => $entitlements,
        'count' => count($entitlements),
    ]);
} catch (Throwable $e) {
    error_log('[entitlements] ' . $e->getMessage());
    jsonError('Course entitlements service is temporarily unavailable.', 503);
}
