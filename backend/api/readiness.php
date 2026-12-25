<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/ReadinessModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $candidate = requireRole($pdo, ['student']);
        $assessments = ReadinessModel::listForUser($pdo, (int) $candidate['dbId']);
        jsonSuccess('Admission readiness assessments loaded.', [
            'assessments' => $assessments,
            'qualifications' => ReadinessModel::VALID_QUALIFICATIONS,
        ]);
    }

    $ctx = resolveAuthSessionContext($pdo, false);
    $authUser = $ctx['user'] ?? null;
    $userId = ($authUser && ($authUser['role'] ?? '') === 'student') ? (int) $authUser['dbId'] : null;

    $input = readJsonBody();
    try {
        $result = ReadinessModel::assess($pdo, $userId, $input);
        jsonSuccess('Admission readiness assessment completed.', ['assessment' => $result]);
    } catch (RuntimeException $e) {
        $code = (int) $e->getCode();
        jsonError($e->getMessage(), in_array($code, [404, 422], true) ? $code : 422);
    }
} catch (Throwable $e) {
    error_log('[readiness] ' . $e->getMessage());
    jsonError('Admission readiness service is temporarily unavailable.', 503);
}
