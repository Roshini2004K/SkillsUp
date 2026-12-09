<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/models/CertificateModel.php';

applyCorsHeaders();
requireMethod('GET');
enforceRateLimit('verify_get', 30, 300);

$rawCode = (string) ($_GET['id'] ?? ($_GET['code'] ?? ''));
if (trim($rawCode) === '') {
    jsonError('Please enter a certificate ID to verify.', 422, [
        'id' => 'Certificate ID is required (for example, SP-2026-0001).',
    ]);
}

[$valid, $normalizedCode] = validateCertificateCode($rawCode);
if (!$valid) {
    jsonError('Certificate ID format is invalid.', 422, [
        'id' => 'Expected format: SP- followed by 3 to 32 letters, numbers, or hyphens (e.g., SP-2026-0001).',
    ]);
}

try {
    $pdo = getDbConnection();
    $certificate = CertificateModel::findByCode($pdo, $normalizedCode);
    $registeredCount = CertificateModel::countTotal($pdo);

    if (!$certificate) {
        jsonError(
            $registeredCount === 0
                ? 'Verification database is connected, and no certificate record matches this ID (no public certificates have been issued yet).'
                : 'No issued certificate record matches this ID in our official registry.',
            404,
            ['id' => 'Certificate not found in the official registry.'],
            [
                'found' => false,
                'checkedId' => $normalizedCode,
                'databaseReady' => true,
                'registeredCount' => $registeredCount,
            ]
        );
    }

    jsonSuccess('Certificate record verified.', [
        'found' => true,
        'databaseReady' => true,
        'certificate' => $certificate,
    ]);
} catch (Throwable $e) {
    error_log('[verify] Certificate lookup failed due to DB unavailability.');
    jsonError('Certificate verification database is currently unavailable.', 503, [
        'service' => 'Unable to reach verification database.',
    ]);
}
