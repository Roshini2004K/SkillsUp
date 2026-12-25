<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/NotificationPreferenceModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH', 'PUT');

try {
    $pdo = getDbConnection();
    $authUser = requireAuthUser($pdo);
    $userId = (int) $authUser['dbId'];

    if ($method === 'GET') {
        $prefs = NotificationPreferenceModel::getForUser($pdo, $userId);
        jsonSuccess('Notification preferences loaded.', ['preferences' => $prefs]);
    }

    $input = readJsonBody();
    $updated = NotificationPreferenceModel::updateForUser($pdo, $userId, $input);
    jsonSuccess('Notification preferences saved.', ['preferences' => $updated]);
} catch (Throwable $e) {
    error_log('[notification-preferences] ' . $e->getMessage());
    jsonError('Notification preferences service is temporarily unavailable.', 503);
}
