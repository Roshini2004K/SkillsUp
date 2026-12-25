<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/EntitlementModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH');

try {
    $pdo = getDbConnection();
    $superAdmin = requireSuperAdmin($pdo);

    if ($method === 'GET') {
        $entId = cleanString($_GET['id'] ?? '', 40);
        if ($entId !== '') {
            $entitlement = EntitlementModel::findByPublicId($pdo, $entId);
            if (!$entitlement) {
                jsonError('Course access entitlement not found.', 404);
            }
            jsonSuccess('Course access entitlement loaded.', ['entitlement' => $entitlement]);
        }

        $status = strtolower(cleanString($_GET['status'] ?? '', 30));
        $universityId = cleanString($_GET['universityId'] ?? '', 40);
        $list = EntitlementModel::listAllForAdmin($pdo, [
            'status' => $status,
            'universityId' => $universityId,
        ]);

        jsonSuccess('Course access entitlements loaded.', [
            'entitlements' => $list,
            'count' => count($list),
        ]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? 'update_status', 40));
    if ($action !== 'update_status') {
        jsonError('Unsupported entitlement management action.', 400);
    }

    $entId = cleanString($input['entitlementId'] ?? '', 40);
    $status = strtolower(cleanString($input['status'] ?? '', 30));
    $reason = cleanString($input['reason'] ?? '', 255);
    $accessEndRaw = cleanString($input['accessEndAt'] ?? '', 40);
    $accessEndSql = null;
    if ($accessEndRaw !== '') {
        $ts = strtotime($accessEndRaw);
        if ($ts === false) {
            jsonError('Invalid accessEndAt datetime format.', 422);
        }
        $accessEndSql = gmdate('Y-m-d H:i:s', $ts);
    }

    if ($entId === '' || $status === '') {
        jsonError('Entitlement ID and status are required.', 422);
    }

    try {
        $updated = EntitlementModel::updateStatus(
            $pdo,
            $entId,
            $status,
            $reason,
            $accessEndSql,
            (int) $superAdmin['dbId']
        );
        jsonSuccess("Course entitlement updated to {$status}.", ['entitlement' => $updated]);
    } catch (RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus);
    }
} catch (Throwable $e) {
    error_log('[admin/entitlements] ' . $e->getMessage());
    jsonError('Entitlements administration service is temporarily unavailable.', 503);
}
