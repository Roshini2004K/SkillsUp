<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/AdminDashboardModel.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $adminUser = requireRole($pdo, ['admin']);
    $isSuperAdmin = !empty($adminUser['isSuperAdmin']) && ($adminUser['role'] ?? '') === 'admin';

    $overview = AdminDashboardModel::getOverview($pdo, $isSuperAdmin);
    jsonSuccess('Admin dashboard loaded successfully.', $overview);
} catch (Throwable $e) {
    error_log('[admin/dashboard] ' . $e->getMessage());
    jsonError('Admin dashboard service is temporarily unavailable.', 503);
}
