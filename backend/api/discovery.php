<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/DiscoveryModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH');

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $ctx = resolveAuthSessionContext($pdo, false);
        $authUser = $ctx['user'] ?? null;
        $userId = ($authUser && ($authUser['role'] ?? '') === 'student') ? (int) $authUser['dbId'] : null;
        $prefs = $userId ? DiscoveryModel::getPreferences($pdo, $userId) : [
            'preferredLevels' => [],
            'preferredFields' => [],
            'preferredStudyMode' => 'any',
            'maxDurationMonths' => null,
            'highestQualification' => '',
            'experienceYears' => null,
            'careerGoal' => '',
            'hasSavedPreferences' => false,
        ];
        $recommendations = DiscoveryModel::recommend($pdo, $userId, $prefs);
        jsonSuccess('Programme recommendations loaded.', [
            'preferences' => $prefs,
            'recommendations' => $recommendations,
        ]);
    }

    $candidate = requireRole($pdo, ['student']);
    $userId = (int) $candidate['dbId'];
    $input = readJsonBody();
    $savedPrefs = DiscoveryModel::savePreferences($pdo, $userId, $input);
    $recommendations = DiscoveryModel::recommend($pdo, $userId, $savedPrefs);

    jsonSuccess('Discovery preferences saved and recommendations updated.', [
        'preferences' => $savedPrefs,
        'recommendations' => $recommendations,
    ]);
} catch (Throwable $e) {
    error_log('[discovery] ' . $e->getMessage());
    jsonError('Programme discovery service is temporarily unavailable.', 503);
}
