<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/models/InstitutionOnboardingModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
requireMethod('POST');
enforceRateLimit('institution_register', 10, 300);

try {
    $pdo = getDbConnection();
    $input = readJsonBody();

    $name = cleanString($input['name'] ?? '', 191);
    $officialEmail = strtolower(cleanString($input['officialEmail'] ?? '', 191));
    $repEmail = strtolower(cleanString($input['authorizedRepEmail'] ?? '', 191));

    if (mb_strlen($name, 'UTF-8') < 2) {
        jsonError('Official institution name must be at least 2 characters.', 422, ['name' => 'Institution name is required.']);
    }
    if ($officialEmail === '' || !isValidEmailAddress($officialEmail)) {
        jsonError('Please provide a valid official institution email.', 422, ['officialEmail' => 'Valid email is required.']);
    }
    if ($repEmail !== '' && !isValidEmailAddress($repEmail)) {
        jsonError('Authorized representative email format is invalid.', 422, ['authorizedRepEmail' => 'Invalid email format.']);
    }

    $created = InstitutionOnboardingModel::registerInstitution($pdo, [
        'name' => $name,
        'institutionType' => cleanString($input['institutionType'] ?? 'university', 40),
        'description' => cleanString($input['description'] ?? '', 1000),
        'country' => cleanString($input['country'] ?? 'India', 80),
        'officialEmail' => $officialEmail,
        'officialPhone' => cleanString($input['officialPhone'] ?? '', 40),
        'websiteUrl' => cleanString($input['websiteUrl'] ?? '', 255),
        'address' => cleanString($input['address'] ?? '', 255),
        'registrationNumber' => cleanString($input['registrationNumber'] ?? '', 120),
        'authorizedRepName' => cleanString($input['authorizedRepName'] ?? '', 160),
        'authorizedRepEmail' => $repEmail,
        'authorizedRepPhone' => cleanString($input['authorizedRepPhone'] ?? '', 40),
    ]);

    AuditLogModel::record(
        $pdo,
        'institution.registration_received',
        'success',
        null,
        $officialEmail,
        'institution_applicant',
        'university',
        (string) ($created['universityId'] ?? ''),
        ['name' => $name, 'partnershipStatus' => 'provisional', 'isActive' => false]
    );

    jsonSuccess(
        'Institution registration received. Your institution remains provisional and inactive until Super Admin verification and partnership approval.',
        ['onboarding' => $created],
        201
    );
} catch (DomainException | RuntimeException $e) {
    $code = (int) $e->getCode();
    $httpStatus = in_array($code, [409, 422], true) ? $code : 422;
    $msg = $e->getMessage();
    $fieldErrors = [];
    if ($httpStatus === 409) {
        $fieldErrors['officialEmail'] = $msg;
        $fieldErrors['code'] = 'INSTITUTION_CONFLICT';
    }
    jsonError($msg, $httpStatus, $fieldErrors);
} catch (Throwable $e) {
    error_log('[institution/register] ' . $e->getMessage());
    jsonError('Institution registration service is temporarily unavailable.', 503);
}
