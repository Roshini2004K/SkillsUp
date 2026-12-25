<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/EnrollmentModel.php';
require_once $rootDir . '/models/InstitutionOnboardingModel.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $instUser = requireInstitutionAdmin($pdo);
    $universityDbId = (int) $instUser['institutionDbId'];

    // Non-financial programme, offering, application, and confirmed enrolment counts strictly scoped to assigned university_id
    $progStmt = $pdo->prepare(
        "SELECT COUNT(*) AS total_programmes,
                SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_programmes,
                SUM(CASE WHEN status IN ('submitted_for_review', 'under_review', 'resubmitted') THEN 1 ELSE 0 END) AS awaiting_approval_programmes,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_programmes
         FROM courses
         WHERE university_id = :univ_id"
    );
    $progStmt->execute([':univ_id' => $universityDbId]);
    $progStats = $progStmt->fetch() ?: [];

    $appStmt = $pdo->prepare(
        "SELECT COUNT(*) AS total_applications,
                SUM(CASE WHEN a.status IN ('submitted', 'under_review', 'more_info_required') THEN 1 ELSE 0 END) AS pending_applications,
                SUM(CASE WHEN COALESCE(a.institution_recommendation, 'none') <> 'none' THEN 1 ELSE 0 END) AS recommended_applications
         FROM applications a
         LEFT JOIN courses c ON c.id = a.course_id
         LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
         WHERE COALESCE(o.university_id, c.university_id) = :univ_id
           AND a.status <> 'draft'"
    );
    $appStmt->execute([':univ_id' => $universityDbId]);
    $appStats = $appStmt->fetch() ?: [];

    $offStmt = $pdo->prepare(
        "SELECT COUNT(*) AS total_offerings,
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS active_offerings,
                COUNT(DISTINCT course_id) AS distinct_courses
         FROM university_programme_offerings
         WHERE university_id = :univ_id"
    );
    $offStmt->execute([':univ_id' => $universityDbId]);
    $offStats = $offStmt->fetch() ?: [];

    $enrStmt = $pdo->prepare(
        "SELECT o.public_id AS offering_id, o.offering_code, o.intake_label, o.study_mode,
                c.slug AS course_slug, c.title AS course_title,
                COUNT(DISTINCT CASE
                    WHEN e.status = 'active' AND a.status = 'enrolled' AND p.status = 'succeeded'
                    THEN e.id
                END) AS confirmed_enrolments
         FROM university_programme_offerings o
         INNER JOIN courses c ON c.id = o.course_id
         LEFT JOIN enrollments e ON e.offering_id = o.id AND e.university_id = :univ_id_e
         LEFT JOIN applications a ON a.id = e.application_id
         LEFT JOIN payments p ON p.id = e.payment_id
         WHERE o.university_id = :univ_id_o
         GROUP BY o.id, o.public_id, o.offering_code, o.intake_label, o.study_mode, c.slug, c.title
         ORDER BY confirmed_enrolments DESC, c.title ASC"
    );
    $enrStmt->execute([
        ':univ_id_e' => $universityDbId,
        ':univ_id_o' => $universityDbId,
    ]);
    $offeringBreakdown = array_map(static fn(array $r): array => [
        'offeringId' => $r['offering_id'],
        'offeringCode' => $r['offering_code'],
        'intakeLabel' => $r['intake_label'],
        'studyMode' => $r['study_mode'],
        'courseSlug' => $r['course_slug'],
        'courseTitle' => $r['course_title'],
        'confirmedEnrolments' => (int) $r['confirmed_enrolments'],
    ], $enrStmt->fetchAll());

    $courseStmt = $pdo->prepare(
        "SELECT c.slug AS course_slug, c.title AS course_title, pr.name AS programme_name,
                COUNT(DISTINCT CASE WHEN o.is_active = 1 THEN o.id END) AS active_offerings,
                COUNT(DISTINCT CASE
                    WHEN e.status = 'active' AND a.status = 'enrolled' AND p.status = 'succeeded'
                    THEN e.id
                END) AS confirmed_enrolments
         FROM university_programme_offerings o
         INNER JOIN courses c ON c.id = o.course_id
         INNER JOIN programmes pr ON pr.id = o.programme_id
         LEFT JOIN enrollments e ON e.offering_id = o.id AND e.university_id = :univ_id_e
         LEFT JOIN applications a ON a.id = e.application_id
         LEFT JOIN payments p ON p.id = e.payment_id
         WHERE o.university_id = :univ_id_o
         GROUP BY c.id, c.slug, c.title, pr.name
         ORDER BY confirmed_enrolments DESC, c.title ASC"
    );
    $courseStmt->execute([
        ':univ_id_e' => $universityDbId,
        ':univ_id_o' => $universityDbId,
    ]);
    $courseBreakdown = array_map(static fn(array $r): array => [
        'courseSlug' => $r['course_slug'],
        'courseTitle' => $r['course_title'],
        'programmeName' => $r['programme_name'],
        'activeOfferings' => (int) $r['active_offerings'],
        'confirmedEnrolments' => (int) $r['confirmed_enrolments'],
    ], $courseStmt->fetchAll());

    $intakeStmt = $pdo->prepare(
        "SELECT o.intake_label,
                COUNT(DISTINCT CASE WHEN o.is_active = 1 THEN o.id END) AS active_offerings,
                COUNT(DISTINCT CASE
                    WHEN e.status = 'active' AND a.status = 'enrolled' AND p.status = 'succeeded'
                    THEN e.id
                END) AS confirmed_enrolments
         FROM university_programme_offerings o
         LEFT JOIN enrollments e ON e.offering_id = o.id AND e.university_id = :univ_id_e
         LEFT JOIN applications a ON a.id = e.application_id
         LEFT JOIN payments p ON p.id = e.payment_id
         WHERE o.university_id = :univ_id_o
         GROUP BY o.intake_label
         ORDER BY confirmed_enrolments DESC, o.intake_label ASC"
    );
    $intakeStmt->execute([
        ':univ_id_e' => $universityDbId,
        ':univ_id_o' => $universityDbId,
    ]);
    $intakeBreakdown = array_map(static fn(array $r): array => [
        'intakeLabel' => $r['intake_label'],
        'activeOfferings' => (int) $r['active_offerings'],
        'confirmedEnrolments' => (int) $r['confirmed_enrolments'],
    ], $intakeStmt->fetchAll());

    $confirmedList = EnrollmentModel::listConfirmedForInstitution($pdo, $universityDbId);

    $onboardingState = InstitutionOnboardingModel::getOnboardingState($pdo, $universityDbId);
    $checklist = $onboardingState['checklist'] ?? [];
    $checklistDone = count(array_filter($checklist, static fn(array $c): bool => !empty($c['done'])));
    $profileCompletionPct = count($checklist) > 0 ? (int) round(($checklistDone / count($checklist)) * 100) : 0;

    $docs = $onboardingState['documents'] ?? [];
    $currentDocs = array_filter($docs, static fn(array $d): bool => !empty($d['isCurrent']));
    $uploadedDocTypes = [];
    $pendingDocReviews = 0;
    foreach ($currentDocs as $d) {
        $uploadedDocTypes[(string) ($d['docType'] ?? '')] = (string) ($d['verifiedStatus'] ?? 'pending');
        if (in_array($d['verifiedStatus'] ?? '', ['pending', 'reupload_requested', 'rejected'], true)) {
            $pendingDocReviews++;
        }
    }
    $missingRequiredDocs = 0;
    foreach ($onboardingState['requiredDocuments'] ?? [] as $rd) {
        if (!empty($rd['mandatory']) && empty($uploadedDocTypes[(string) ($rd['docType'] ?? '')])) {
            $missingRequiredDocs++;
        }
    }
    $documentsPending = $pendingDocReviews + $missingRequiredDocs;

    // Recent activity feed scoped strictly to this institution (no financial info)
    $recentActivity = [];
    $recAppStmt = $pdo->prepare(
        "SELECT a.reference_id, a.course_title, a.status, a.updated_at, u.full_name AS student_name
         FROM applications a
         INNER JOIN users u ON u.id = a.user_id
         LEFT JOIN courses c ON c.id = a.course_id
         LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
         WHERE COALESCE(o.university_id, c.university_id) = :uid AND a.status <> 'draft'
         ORDER BY a.updated_at DESC
         LIMIT 5"
    );
    $recAppStmt->execute([':uid' => $universityDbId]);
    foreach ($recAppStmt->fetchAll() as $ra) {
        $recentActivity[] = [
            'type' => 'application',
            'title' => "Application {$ra['reference_id']} ({$ra['student_name']})",
            'detail' => "{$ra['course_title']} · Status: " . str_replace('_', ' ', (string) $ra['status']),
            'timestamp' => gmdate('c', strtotime((string) $ra['updated_at']) ?: time()),
            'tab' => 'applications',
        ];
    }

    $recCourseStmt = $pdo->prepare(
        "SELECT title, status, updated_at FROM courses WHERE university_id = :uid ORDER BY updated_at DESC LIMIT 5"
    );
    $recCourseStmt->execute([':uid' => $universityDbId]);
    foreach ($recCourseStmt->fetchAll() as $rc) {
        $recentActivity[] = [
            'type' => 'programme',
            'title' => "Programme: {$rc['title']}",
            'detail' => 'Status: ' . str_replace('_', ' ', (string) $rc['status']),
            'timestamp' => gmdate('c', strtotime((string) $rc['updated_at']) ?: time()),
            'tab' => in_array($rc['status'], ['submitted_for_review', 'under_review', 'rejected', 'resubmitted', 'approved'], true) ? 'submissions' : 'programmes',
        ];
    }

    foreach (array_slice($docs, 0, 5) as $rd) {
        $recentActivity[] = [
            'type' => 'document',
            'title' => "Document: {$rd['fileName']}",
            'detail' => "Verification: " . str_replace('_', ' ', (string) $rd['verifiedStatus']),
            'timestamp' => $rd['reviewedAt'] ?: $rd['createdAt'],
            'tab' => 'onboarding',
        ];
    }

    foreach (array_slice($confirmedList, 0, 5) as $ce) {
        $recentActivity[] = [
            'type' => 'enrolment',
            'title' => "New Enrolment: {$ce['candidateName']}",
            'detail' => "{$ce['courseTitle']} ({$ce['enrollmentNumber']})",
            'timestamp' => $ce['enrolledAt'],
            'tab' => 'candidates',
        ];
    }

    usort($recentActivity, static fn(array $a, array $b): int => strcmp((string) $b['timestamp'], (string) $a['timestamp']));
    $recentActivity = array_slice($recentActivity, 0, 12);

    $instProfile = $instUser['assignedInstitution'];
    unset($instProfile['universityDbId']);

    jsonSuccess('Institution overview loaded.', [
        'institution' => $instProfile,
        'onboarding' => [
            'stage' => $onboardingState['onboardingStage'] ?? 'registration_received',
            'partnershipStatus' => $onboardingState['partnershipStatus'] ?? ($instProfile['partnershipStatus'] ?? 'provisional'),
            'isActive' => !empty($onboardingState['isActive']),
            'completionPct' => $profileCompletionPct,
        ],
        'metrics' => [
            'profileCompletionPct' => $profileCompletionPct,
            'documentsPending' => $documentsPending,
            'totalProgrammes' => (int) ($progStats['total_programmes'] ?? 0),
            'publishedProgrammes' => (int) ($progStats['published_programmes'] ?? 0),
            'programmesAwaitingApproval' => (int) ($progStats['awaiting_approval_programmes'] ?? 0),
            'rejectedProgrammes' => (int) ($progStats['rejected_programmes'] ?? 0),
            'totalApplications' => (int) ($appStats['total_applications'] ?? 0),
            'pendingApplications' => (int) ($appStats['pending_applications'] ?? 0),
            'recommendedApplications' => (int) ($appStats['recommended_applications'] ?? 0),
            'totalOfferings' => (int) ($offStats['total_offerings'] ?? 0),
            'activeOfferings' => (int) ($offStats['active_offerings'] ?? 0),
            'distinctCourses' => (int) ($offStats['distinct_courses'] ?? 0),
            'confirmedEnrolments' => count($confirmedList),
        ],
        'recentActivity' => $recentActivity,
        'enrolmentReportByOffering' => $offeringBreakdown,
        'enrolmentReportByCourse' => $courseBreakdown,
        'enrolmentReportByIntake' => $intakeBreakdown,
        'recentConfirmedEnrolments' => array_slice($confirmedList, 0, 10),
    ]);
} catch (Throwable $e) {
    error_log('[institution/overview] ' . $e->getMessage());
    jsonError('Institution portal service is temporarily unavailable.', 503);
}
