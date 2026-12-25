<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/ComparisonModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'DELETE');

try {
    $pdo = getDbConnection();
    $ctx = resolveAuthSessionContext($pdo, $method !== 'GET');
    $authUser = $ctx['user'] ?? null;
    $role = (string) ($authUser['role'] ?? '');

    // Strict financial isolation: Institution Admin must never access fee-bearing comparison matrices
    if ($role === 'institution_admin') {
        jsonError('Institution administrators cannot access financial comparison views.', 403);
    }

    if ($method === 'GET') {
        $countryCode = strtoupper(cleanString($_GET['countryCode'] ?? ($authUser['countryCode'] ?? 'IN'), 10));
        $slugsParam = cleanString($_GET['slugs'] ?? '', 500);
        $matrix = [];
        if ($slugsParam !== '') {
            $slugs = array_filter(array_map('trim', explode(',', $slugsParam)));
            $matrix = ComparisonModel::buildMatrixForSlugs($pdo, $slugs, $countryCode);
        }

        $saved = ($authUser && $role === 'student')
            ? ComparisonModel::listForUser($pdo, (int) $authUser['dbId'], $countryCode)
            : [];

        jsonSuccess('Programme comparison data loaded.', [
            'matrix' => $matrix,
            'savedComparisons' => $saved,
        ]);
    }

    $candidate = requireRole($pdo, ['student']);
    $userId = (int) $candidate['dbId'];
    $countryCode = (string) ($candidate['countryCode'] ?? 'IN');

    if ($method === 'DELETE') {
        $compId = cleanString($_GET['id'] ?? '', 40);
        if ($compId === '') {
            jsonError('Comparison ID is required.', 422);
        }
        try {
            ComparisonModel::deleteForUser($pdo, $userId, $compId);
            jsonSuccess('Saved comparison removed.', ['deleted' => $compId]);
        } catch (RuntimeException $e) {
            jsonError($e->getMessage(), (int) $e->getCode() === 404 ? 404 : 422);
        }
    }

    $input = readJsonBody();
    $slugs = is_array($input['courseSlugs'] ?? null) ? $input['courseSlugs'] : [];
    $title = cleanString($input['title'] ?? '', 160);

    try {
        $saved = ComparisonModel::saveForUser($pdo, $userId, $slugs, $title, $countryCode);
        jsonSuccess('Programme comparison saved.', ['comparison' => $saved], 201);
    } catch (RuntimeException $e) {
        $code = (int) $e->getCode();
        jsonError($e->getMessage(), in_array($code, [404, 409, 422], true) ? $code : 422);
    }
} catch (Throwable $e) {
    error_log('[comparisons] ' . $e->getMessage());
    jsonError('Programme comparison service is temporarily unavailable.', 503);
}
