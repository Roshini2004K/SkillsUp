<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/ApplicationModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();
    $instUser = requireInstitutionAdmin($pdo);
    $universityDbId = (int) $instUser['institutionDbId'];

    if ($method === 'GET') {
        $statusFilter = strtolower(cleanString($_GET['status'] ?? '', 40));
        $courseSlugFilter = strtolower(cleanString($_GET['courseSlug'] ?? '', 140));
        $dateFrom = cleanString($_GET['dateFrom'] ?? '', 20);
        $dateTo = cleanString($_GET['dateTo'] ?? '', 20);
        $sort = strtolower(cleanString($_GET['sort'] ?? 'newest', 20));
        $q = strtolower(cleanString($_GET['q'] ?? '', 120));
        $page = max(1, (int) ($_GET['page'] ?? 1));
        $limit = max(1, min(100, (int) ($_GET['limit'] ?? 20)));

        $allApps = ApplicationModel::listForInstitution(
            $pdo,
            $universityDbId,
            $statusFilter !== '' && $statusFilter !== 'all' ? $statusFilter : null
        );

        $programmeOptions = [];
        foreach ($allApps as $a) {
            if (!empty($a['courseSlug']) && !isset($programmeOptions[$a['courseSlug']])) {
                $programmeOptions[$a['courseSlug']] = [
                    'slug' => $a['courseSlug'],
                    'title' => $a['courseTitle'] ?? $a['courseSlug'],
                ];
            }
        }

        $apps = array_values(array_filter($allApps, static function (array $a) use ($q, $courseSlugFilter, $dateFrom, $dateTo): bool {
            if ($courseSlugFilter !== '' && $courseSlugFilter !== 'all') {
                if (strtolower((string) ($a['courseSlug'] ?? '')) !== $courseSlugFilter) {
                    return false;
                }
            }
            $submittedDay = substr((string) ($a['submittedAt'] ?? $a['createdAt'] ?? ''), 0, 10);
            if ($dateFrom !== '' && $submittedDay !== '' && $submittedDay < $dateFrom) {
                return false;
            }
            if ($dateTo !== '' && $submittedDay !== '' && $submittedDay > $dateTo) {
                return false;
            }
            if ($q !== '') {
                $hay = strtolower(
                    implode(' ', [
                        $a['referenceId'] ?? '',
                        $a['id'] ?? '',
                        $a['studentName'] ?? '',
                        $a['studentEmail'] ?? '',
                        $a['courseTitle'] ?? '',
                        $a['intakeLabel'] ?? '',
                    ])
                );
                if (!str_contains($hay, $q)) {
                    return false;
                }
            }
            return true;
        }));

        if ($sort === 'oldest') {
            usort($apps, static fn(array $a, array $b): int => strcmp((string) ($a['submittedAt'] ?? ''), (string) ($b['submittedAt'] ?? '')));
        } elseif ($sort === 'updated') {
            usort($apps, static fn(array $a, array $b): int => strcmp((string) ($b['updatedAt'] ?? ''), (string) ($a['updatedAt'] ?? '')));
        } elseif ($sort === 'name_asc') {
            usort($apps, static fn(array $a, array $b): int => strcasecmp((string) ($a['studentName'] ?? ''), (string) ($b['studentName'] ?? '')));
        }

        $total = count($apps);
        $totalPages = max(1, (int) ceil($total / $limit));
        $safePage = min($page, $totalPages);
        $offset = ($safePage - 1) * $limit;
        $paged = array_slice($apps, $offset, $limit);

        jsonSuccess('Institution applications loaded.', [
            'applications' => $paged,
            'count' => count($paged),
            'total' => $total,
            'page' => $safePage,
            'limit' => $limit,
            'totalPages' => $totalPages,
            'filters' => [
                'programmes' => array_values($programmeOptions),
            ],
        ]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 40));

    if (in_array($action, ['approve', 'reject', 'review_application', 'verify_payment'], true)) {
        jsonError(
            'Institution administrators may submit recommendations only. Final admission approval and payment verification belong to Super Admin.',
            403
        );
    }

    if ($action === 'submit_recommendation') {
        $appId = cleanString($input['applicationId'] ?? '', 40);
        $recommendation = strtolower(cleanString($input['recommendation'] ?? '', 40));
        $note = cleanString($input['note'] ?? '', 1000);

        if ($appId === '' || $recommendation === '') {
            jsonError('Application ID and recommendation are required.', 422);
        }

        try {
            $updated = ApplicationModel::submitInstitutionRecommendation(
                $pdo,
                $appId,
                $universityDbId,
                $recommendation,
                $note,
                (string) ($instUser['fullName'] ?? 'Institution Admin'),
                (int) $instUser['dbId']
            );

            AuditLogModel::record(
                $pdo,
                'institution.recommendation_submitted',
                'success',
                (int) $instUser['dbId'],
                (string) $instUser['email'],
                'institution_admin',
                'application',
                $appId,
                ['recommendation' => $recommendation, 'universityId' => $instUser['institutionPublicId'] ?? '']
            );

            jsonSuccess('Institution recommendation recorded.', ['application' => $updated]);
        } catch (DomainException | RuntimeException $e) {
            $code = (int) $e->getCode();
            $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
            jsonError($e->getMessage(), $httpStatus);
        }
    }

    jsonError('Unsupported institution application action.', 400);
} catch (Throwable $e) {
    error_log('[institution/applications] ' . $e->getMessage());
    jsonError('Institution applications service is temporarily unavailable.', 503);
}
