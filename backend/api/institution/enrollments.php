<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/EnrollmentModel.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $instUser = requireInstitutionAdmin($pdo);
    $universityDbId = (int) $instUser['institutionDbId'];

    $requestedUniv = cleanString($_GET['universityId'] ?? '', 40);
    if ($requestedUniv !== '' && $requestedUniv !== ($instUser['assignedInstitution']['universityId'] ?? '')) {
        jsonError('Forbidden. Cross-institution access is not permitted.', 403);
    }

    $offeringPublicId = cleanString($_GET['offeringId'] ?? '', 40);
    if ($offeringPublicId !== '' && $offeringPublicId !== 'all') {
        $chkOff = $pdo->prepare(
            'SELECT university_id FROM university_programme_offerings WHERE public_id = :pid LIMIT 1'
        );
        $chkOff->execute([':pid' => $offeringPublicId]);
        $offRow = $chkOff->fetch();
        if (!$offRow || (int) $offRow['university_id'] !== $universityDbId) {
            jsonError('Forbidden or invalid programme offering filter for this institution.', 403);
        }
    }

    $courseSlug = strtolower(cleanString($_GET['courseSlug'] ?? '', 140));
    $intakeLabel = cleanString($_GET['intakeLabel'] ?? '', 80);
    $q = cleanString($_GET['q'] ?? '', 120);
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $limit = max(1, min(100, (int) ($_GET['limit'] ?? 25)));

    $enrolmentPublicId = cleanString($_GET['id'] ?? '', 40);
    $confirmed = EnrollmentModel::listConfirmedForInstitution(
        $pdo,
        $universityDbId,
        $offeringPublicId !== '' ? $offeringPublicId : null,
        [
            'courseSlug' => $courseSlug,
            'intakeLabel' => $intakeLabel,
            'q' => $q,
        ]
    );

    if ($enrolmentPublicId !== '') {
        foreach ($confirmed as $item) {
            if ($item['id'] === $enrolmentPublicId) {
                jsonSuccess('Confirmed enrolment record loaded.', ['enrollment' => $item]);
            }
        }
        jsonError('Enrolment record not found for your institution.', 404);
    }

    $total = count($confirmed);
    $totalPages = max(1, (int) ceil($total / $limit));
    $safePage = min($page, $totalPages);
    $offset = ($safePage - 1) * $limit;
    $pagedEnrollments = array_slice($confirmed, $offset, $limit);

    // Filter metadata strictly from this institution's own offerings
    $metaCoursesStmt = $pdo->prepare(
        'SELECT DISTINCT c.slug, c.title
         FROM university_programme_offerings o
         INNER JOIN courses c ON c.id = o.course_id
         WHERE o.university_id = :uid
         ORDER BY c.title ASC'
    );
    $metaCoursesStmt->execute([':uid' => $universityDbId]);
    $metaIntakesStmt = $pdo->prepare(
        'SELECT DISTINCT o.intake_label
         FROM university_programme_offerings o
         WHERE o.university_id = :uid
         ORDER BY o.intake_label ASC'
    );
    $metaIntakesStmt->execute([':uid' => $universityDbId]);

    jsonSuccess('Institution confirmed enrolments loaded.', [
        'enrollments' => $pagedEnrollments,
        'count' => count($pagedEnrollments),
        'total' => $total,
        'page' => $safePage,
        'limit' => $limit,
        'totalPages' => $totalPages,
        'filters' => [
            'courses' => array_map(static fn(array $r): array => [
                'slug' => $r['slug'],
                'title' => $r['title'],
            ], $metaCoursesStmt->fetchAll()),
            'intakes' => array_map(
                static fn(array $r): string => (string) $r['intake_label'],
                $metaIntakesStmt->fetchAll()
            ),
        ],
    ]);
} catch (Throwable $e) {
    error_log('[institution/enrollments] ' . $e->getMessage());
    jsonError('Institution enrolments service is temporarily unavailable.', 503);
}
