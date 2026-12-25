<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/NotificationModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH');

try {
    $pdo = getDbConnection();
    $authUser = requireAuthUser($pdo);
    $userId = (int) $authUser['dbId'];

    if ($method === 'GET') {
        $notifications = NotificationModel::listForUser($pdo, $userId);
        jsonSuccess('Notifications loaded successfully.', ['notifications' => $notifications]);
    }

    $input = readJsonBody();
    $notifId = cleanString($input['id'] ?? '', 40);
    if ($notifId === '') {
        jsonError('Notification ID is required.', 422, ['id' => 'Missing notification ID.']);
    }

    NotificationModel::markRead($pdo, $userId, $notifId);
    jsonSuccess('Notification marked as read.', ['id' => $notifId, 'read' => true]);
} catch (Throwable $e) {
    error_log('[notifications] ' . $e->getMessage());
    jsonError('Notifications service is temporarily unavailable.', 503);
}
