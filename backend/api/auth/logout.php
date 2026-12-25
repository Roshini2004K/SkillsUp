<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
requireMethod('POST');

try {
    $pdo = getDbConnection();
    $ctx = resolveAuthSessionContext($pdo, true);
    $revoked = revokeCurrentSession($pdo);
    $actor = $ctx ? $ctx['user'] : null;
    if ($actor) {
        $isStaff = in_array($actor['role'] ?? '', ['admin', 'institution_admin'], true);
        AuditLogModel::record(
            $pdo,
            $isStaff ? 'admin.logout' : 'candidate.logout',
            'success',
            (int) $actor['dbId'],
            (string) $actor['email'],
            (string) $actor['role']
        );
    } elseif ($revoked) {
        $isStaff = in_array($revoked['role'] ?? '', ['admin', 'institution_admin'], true);
        AuditLogModel::record(
            $pdo,
            $isStaff ? 'admin.logout' : 'candidate.logout',
            'success',
            (int) $revoked['id'],
            (string) $revoked['email'],
            (string) $revoked['role']
        );
    }
    jsonSuccess('Signed out successfully.', ['signedOut' => true]);
} catch (Throwable $e) {
    clearSessionCookie();
    error_log('[auth/logout] Session cleanup completed with DB warning.');
    jsonSuccess('Signed out.', ['signedOut' => true]);
}
