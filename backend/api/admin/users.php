<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/AdminUserModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH');

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $adminUser = requireRole($pdo, ['admin']);
        $isSuperAdmin = !empty($adminUser['isSuperAdmin']) && ($adminUser['role'] ?? '') === 'admin';

        $publicId = cleanString($_GET['id'] ?? '', 40);
        if ($publicId !== '') {
            $detail = AdminUserModel::getUserDetail($pdo, $publicId, $isSuperAdmin);
            if (!$detail) {
                jsonError('User account not found.', 404);
            }
            jsonSuccess('User profile details loaded.', $detail);
        }

        $q = cleanString($_GET['q'] ?? '', 120);
        $role = strtolower(cleanString($_GET['role'] ?? 'all', 30));
        $status = strtolower(cleanString($_GET['status'] ?? 'all', 30));
        $users = AdminUserModel::listUsers($pdo, $q, $role, $status, $isSuperAdmin);

        jsonSuccess('Users loaded successfully.', [
            'users' => $users,
            'count' => count($users),
        ]);
    }

    // Mutations require Super Admin privileges + CSRF
    $superAdmin = requireSuperAdmin($pdo);
    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? 'update_status', 40));

    if ($action !== 'update_status') {
        jsonError('Unsupported user management action.', 400);
    }

    $userId = cleanString($input['userId'] ?? '', 40);
    $newStatus = strtolower(cleanString($input['status'] ?? '', 30));
    if ($userId === '' || $newStatus === '') {
        jsonError('User ID and target status are required.', 422);
    }

    try {
        $detail = AdminUserModel::updateStatus($pdo, $userId, $newStatus, (int) $superAdmin['dbId']);
        AuditLogModel::record(
            $pdo,
            'admin.user_status_updated',
            'success',
            (int) $superAdmin['dbId'],
            (string) $superAdmin['email'],
            (string) $superAdmin['role'],
            'user',
            $userId,
            ['status' => $newStatus]
        );
        jsonSuccess("User status updated to {$newStatus}.", $detail);
    } catch (DomainException | RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus);
    }
} catch (Throwable $e) {
    error_log('[admin/users] ' . $e->getMessage());
    jsonError('User management service is temporarily unavailable.', 503);
}
