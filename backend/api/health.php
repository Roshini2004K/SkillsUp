<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/models/CourseModel.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $pdo->query('SELECT 1');
    $catalogCount = CourseModel::countPublished($pdo);

    jsonSuccess('Backend API and MySQL database are healthy.', [
        'status' => 'ok',
        'service' => 'skillsup-php-api',
        'database' => 'connected',
        'catalogCount' => $catalogCount,
        'timestamp' => gmdate('c'),
    ]);
} catch (Throwable $e) {
    error_log('[health] DB connectivity check failed.');
    jsonError(
        'Backend service is reachable, but the MySQL database is currently unavailable.',
        503,
        ['database' => 'Database connection unavailable.'],
        [
            'status' => 'degraded',
            'service' => 'skillsup-php-api',
            'database' => 'unavailable',
            'timestamp' => gmdate('c'),
        ]
    );
}
