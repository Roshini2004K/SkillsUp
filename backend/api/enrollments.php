<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/EnrollmentModel.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $authUser = requireRole($pdo, ['student']);
    $enrollments = EnrollmentModel::listForUser($pdo, (int) $authUser['dbId']);

    jsonSuccess('Enrollments loaded successfully.', [
        'enrollments' => $enrollments,
    ]);
} catch (Throwable $e) {
    error_log('[enrollments] ' . $e->getMessage());
    jsonError('Enrollments service is temporarily unavailable.', 503);
}
