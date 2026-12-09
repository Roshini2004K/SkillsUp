<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/middleware/auth.php';

applyCorsHeaders();
requireMethod('POST');

try {
    $pdo = getDbConnection();
    revokeCurrentSession($pdo);
    jsonSuccess('Signed out successfully.', ['signedOut' => true]);
} catch (Throwable $e) {
    clearSessionCookie();
    error_log('[auth/logout] Session cleanup completed with DB warning.');
    jsonSuccess('Signed out.', ['signedOut' => true]);
}
