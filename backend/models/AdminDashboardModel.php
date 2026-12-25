<?php

declare(strict_types=1);

require_once __DIR__ . '/AuditLogModel.php';

class AdminDashboardModel
{
    public static function getOverview(PDO $pdo, bool $isSuperAdmin = true): array
    {
        $metrics = [
            'totalUsers' => (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
            'totalCandidates' => (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'student'")->fetchColumn(),
            'totalInstitutionAdmins' => (int) $pdo->query("SELECT COUNT(*) FROM users WHERE role = 'institution_admin'")->fetchColumn(),
            'activeInstitutionAdmins' => (int) $pdo->query("SELECT COUNT(*) FROM institution_users iu INNER JOIN users u ON u.id = iu.user_id WHERE iu.status = 'active' AND u.status = 'active'")->fetchColumn(),
            'totalApplications' => (int) $pdo->query('SELECT COUNT(*) FROM applications')->fetchColumn(),
            'totalPartnerUniversities' => (int) $pdo->query('SELECT COUNT(*) FROM universities WHERE is_active = 1')->fetchColumn(),
            'totalUniversities' => (int) $pdo->query('SELECT COUNT(*) FROM universities')->fetchColumn(),
            'totalProgrammeOfferings' => (int) $pdo->query('SELECT COUNT(*) FROM university_programme_offerings WHERE is_active = 1')->fetchColumn(),
            'totalOfferings' => (int) $pdo->query('SELECT COUNT(*) FROM university_programme_offerings')->fetchColumn(),
            'totalProgrammes' => (int) $pdo->query('SELECT COUNT(*) FROM courses')->fetchColumn(),
            'publishedProgrammes' => (int) $pdo->query("SELECT COUNT(*) FROM courses WHERE status = 'published'")->fetchColumn(),
            'draftProgrammes' => (int) $pdo->query("SELECT COUNT(*) FROM courses WHERE status = 'draft'")->fetchColumn(),
            'archivedProgrammes' => (int) $pdo->query("SELECT COUNT(*) FROM courses WHERE status = 'archived'")->fetchColumn(),
            'openDeadlineOfferings' => (int) $pdo->query(
                "SELECT COUNT(*)
                 FROM university_programme_offerings o
                 INNER JOIN universities u ON u.id = o.university_id
                 WHERE o.is_active = 1 AND u.is_active = 1
                   AND (o.application_deadline IS NULL OR o.application_deadline >= UTC_DATE())"
            )->fetchColumn(),
            'expiredOfferings' => (int) $pdo->query(
                "SELECT COUNT(*)
                 FROM university_programme_offerings
                 WHERE is_active = 1
                   AND application_deadline IS NOT NULL
                   AND application_deadline < UTC_DATE()"
            )->fetchColumn(),
            'incompleteUniversitiesCount' => (int) $pdo->query(
                "SELECT COUNT(*)
                 FROM universities
                 WHERE official_phone = '' OR website_url = '' OR address IN ('', 'Partner Campus')"
            )->fetchColumn(),
            'applicationsAwaitingReview' => (int) $pdo->query(
                "SELECT COUNT(*) FROM applications WHERE status IN ('submitted', 'under_review', 'more_info_required')"
            )->fetchColumn(),
            'applicationsApproved' => (int) $pdo->query(
                "SELECT COUNT(*) FROM applications WHERE status IN ('approved', 'payment_pending', 'enrolled')"
            )->fetchColumn(),
            'confirmedEnrolments' => (int) $pdo->query(
                "SELECT COUNT(*)
                 FROM enrollments e
                 INNER JOIN applications a ON a.id = e.application_id
                 INNER JOIN payments p ON p.id = e.payment_id
                 WHERE a.status = 'enrolled' AND p.status = 'succeeded'"
            )->fetchColumn(),
        ];

        $appBreakdownStmt = $pdo->query(
            'SELECT status, COUNT(*) AS cnt FROM applications GROUP BY status ORDER BY cnt DESC'
        );
        $applicationStatusBreakdown = [];
        foreach ($appBreakdownStmt->fetchAll() as $stRow) {
            $applicationStatusBreakdown[(string) $stRow['status']] = (int) $stRow['cnt'];
        }

        $instReportStmt = $pdo->query(
            "SELECT un.public_id AS university_id, un.name AS university_name, un.is_active,
                    COUNT(DISTINCT CASE WHEN o.is_active = 1 THEN o.id END) AS active_offerings,
                    COUNT(DISTINCT a.id) AS total_applications,
                    COUNT(DISTINCT CASE
                        WHEN e.status = 'active' AND a2.status = 'enrolled' AND p2.status = 'succeeded'
                        THEN e.id
                    END) AS confirmed_enrolments
             FROM universities un
             LEFT JOIN university_programme_offerings o ON o.university_id = un.id
             LEFT JOIN applications a ON a.offering_id = o.id
             LEFT JOIN enrollments e ON e.university_id = un.id
             LEFT JOIN applications a2 ON a2.id = e.application_id
             LEFT JOIN payments p2 ON p2.id = e.payment_id
             GROUP BY un.id, un.public_id, un.name, un.is_active
             ORDER BY confirmed_enrolments DESC, total_applications DESC, un.name ASC"
        );
        $enrolmentsByInstitution = array_map(static fn(array $r): array => [
            'universityId' => $r['university_id'],
            'universityName' => $r['university_name'],
            'isActive' => !empty($r['is_active']),
            'activeOfferings' => (int) $r['active_offerings'],
            'totalApplications' => (int) $r['total_applications'],
            'confirmedEnrolments' => (int) $r['confirmed_enrolments'],
        ], $instReportStmt->fetchAll());

        $progReportStmt = $pdo->query(
            "SELECT c.slug AS course_slug, c.title AS course_title,
                    COUNT(DISTINCT a.id) AS total_applications,
                    COUNT(DISTINCT CASE
                        WHEN e.status = 'active' AND a2.status = 'enrolled' AND p2.status = 'succeeded'
                        THEN e.id
                    END) AS confirmed_enrolments
             FROM courses c
             LEFT JOIN applications a ON a.course_id = c.id
             LEFT JOIN enrollments e ON e.course_id = c.id
             LEFT JOIN applications a2 ON a2.id = e.application_id
             LEFT JOIN payments p2 ON p2.id = e.payment_id
             GROUP BY c.id, c.slug, c.title
             ORDER BY confirmed_enrolments DESC, total_applications DESC, c.title ASC"
        );
        $enrolmentsByProgramme = array_map(static fn(array $r): array => [
            'courseSlug' => $r['course_slug'],
            'courseTitle' => $r['course_title'],
            'totalApplications' => (int) $r['total_applications'],
            'confirmedEnrolments' => (int) $r['confirmed_enrolments'],
        ], $progReportStmt->fetchAll());

        $candStatsStmt = $pdo->query(
            "SELECT
                COUNT(*) AS total_candidates,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_candidates,
                SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspended_candidates,
                (SELECT COUNT(DISTINCT a.user_id) FROM applications a INNER JOIN users ua ON ua.id = a.user_id WHERE ua.role = 'student') AS candidates_with_applications,
                (SELECT COUNT(DISTINCT e.user_id) FROM enrollments e INNER JOIN applications ea ON ea.id = e.application_id INNER JOIN payments ep ON ep.id = e.payment_id WHERE e.status = 'active' AND ea.status = 'enrolled' AND ep.status = 'succeeded') AS enrolled_candidates
             FROM users
             WHERE role = 'student'"
        );
        $cs = $candStatsStmt->fetch() ?: [];
        $candidateStats = [
            'totalCandidates' => (int) ($cs['total_candidates'] ?? 0),
            'activeCandidates' => (int) ($cs['active_candidates'] ?? 0),
            'suspendedCandidates' => (int) ($cs['suspended_candidates'] ?? 0),
            'candidatesWithApplications' => (int) ($cs['candidates_with_applications'] ?? 0),
            'enrolledCandidates' => (int) ($cs['enrolled_candidates'] ?? 0),
        ];

        $metrics['enrolledCandidates'] = $candidateStats['enrolledCandidates'];

        $univRows = $pdo->query(
            "SELECT u.id, u.public_id, u.name, u.partnership_status, u.is_active,
                    (SELECT COUNT(*) FROM institution_documents d WHERE d.university_id = u.id AND d.is_current = 1) AS submitted_doc_count,
                    (SELECT COUNT(*) FROM institution_documents d WHERE d.university_id = u.id AND d.is_current = 1 AND d.verified_status = 'verified') AS verified_doc_count,
                    (SELECT COUNT(*) FROM institution_documents d WHERE d.university_id = u.id AND d.is_current = 1 AND d.verified_status IN ('rejected', 'reupload_requested')) AS rejected_doc_count,
                    (SELECT COUNT(*) FROM institution_documents d WHERE d.university_id = u.id AND d.is_current = 1 AND d.verified_status = 'pending') AS pending_doc_count,
                    (SELECT op.onboarding_stage FROM institution_onboarding_profiles op WHERE op.university_id = u.id LIMIT 1) AS onboarding_stage
             FROM universities u"
        )->fetchAll();

        $partnershipStatusBreakdown = [
            'active' => 0,
            'provisional' => 0,
            'paused' => 0,
            'archived' => 0,
        ];
        $verificationProgressBreakdown = [
            'not_submitted' => 0,
            'pending_review' => 0,
            'verified' => 0,
            'rejected' => 0,
        ];
        $univNameByPublicId = [];
        $univNameByDbId = [];

        foreach ($univRows as $ur) {
            $univNameByPublicId[(string) $ur['public_id']] = (string) $ur['name'];
            $univNameByDbId[(string) $ur['id']] = (string) $ur['name'];

            $pStatus = (string) ($ur['partnership_status'] ?? 'active');
            if (!isset($partnershipStatusBreakdown[$pStatus])) {
                $partnershipStatusBreakdown[$pStatus] = 0;
            }
            $partnershipStatusBreakdown[$pStatus]++;

            $submittedDocs = (int) ($ur['submitted_doc_count'] ?? 0);
            $verifiedDocs = (int) ($ur['verified_doc_count'] ?? 0);
            $rejectedDocs = (int) ($ur['rejected_doc_count'] ?? 0);
            $pendingDocs = (int) ($ur['pending_doc_count'] ?? 0);
            $stage = $ur['onboarding_stage'] ?? null;

            if ($rejectedDocs > 0 || in_array($stage, ['documents_reupload_required', 'partnership_rejected'], true)) {
                $verificationProgressBreakdown['rejected']++;
            } elseif ($verifiedDocs >= 3 && $pendingDocs === 0 && $rejectedDocs === 0) {
                $verificationProgressBreakdown['verified']++;
            } elseif ($submittedDocs > 0 || $stage === 'documents_under_review') {
                $verificationProgressBreakdown['pending_review']++;
            } else {
                $verificationProgressBreakdown['not_submitted']++;
            }
        }
        $metrics['verifiedUniversities'] = $verificationProgressBreakdown['verified'];
        $metrics['pendingVerificationUniversities'] = $verificationProgressBreakdown['pending_review'];

        $progStatusStmt = $pdo->query(
            'SELECT status, COUNT(*) AS cnt FROM courses GROUP BY status'
        );
        $programmeApprovalBreakdown = [
            'draft' => 0,
            'submitted_for_review' => 0,
            'under_review' => 0,
            'approved' => 0,
            'published' => 0,
            'rejected' => 0,
            'resubmitted' => 0,
            'archived' => 0,
        ];
        foreach ($progStatusStmt->fetchAll() as $pRow) {
            $st = (string) ($pRow['status'] ?? 'draft');
            $programmeApprovalBreakdown[$st] = (int) $pRow['cnt'];
        }

        $enrolmentsByMonthStmt = $pdo->query(
            "SELECT DATE_FORMAT(COALESCE(e.enrolled_at, e.created_at), '%Y-%m') AS ym,
                    COUNT(*) AS cnt
             FROM enrollments e
             INNER JOIN applications a ON a.id = e.application_id
             INNER JOIN payments p ON p.id = e.payment_id
             WHERE a.status = 'enrolled' AND p.status = 'succeeded'
             GROUP BY ym
             ORDER BY ym ASC"
        );
        $enrolmentsByMonth = array_map(static fn(array $r): array => [
            'month' => (string) $r['ym'],
            'count' => (int) $r['cnt'],
        ], $enrolmentsByMonthStmt->fetchAll());

        if ($isSuperAdmin) {
            $metrics['paymentsAwaitingVerification'] = (int) $pdo->query(
                "SELECT COUNT(*) FROM payments WHERE status = 'pending'"
            )->fetchColumn();
            $metrics['successfulVerifiedPayments'] = (int) $pdo->query(
                "SELECT COUNT(*) FROM payments WHERE status = 'succeeded'"
            )->fetchColumn();
        }

        $pendingAppsStmt = $pdo->query(
            "SELECT a.public_id, a.reference_id, a.course_title, a.status, a.submitted_at,
                    u.full_name AS student_name, u.email AS student_email,
                    COALESCE(un.name, c.university) AS university_name,
                    COALESCE(o.intake_label, a.intake_label) AS intake_label
             FROM applications a
             INNER JOIN users u ON u.id = a.user_id
             LEFT JOIN courses c ON c.id = a.course_id
             LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
             LEFT JOIN universities un ON un.id = COALESCE(o.university_id, c.university_id)
             WHERE a.status IN ('submitted', 'under_review', 'more_info_required')
             ORDER BY a.updated_at DESC
             LIMIT 10"
        );
        $pendingApplications = array_map(static fn(array $r): array => [
            'id' => $r['public_id'],
            'referenceId' => $r['reference_id'],
            'studentName' => $r['student_name'],
            'studentEmail' => $r['student_email'],
            'courseTitle' => $r['course_title'],
            'universityName' => $r['university_name'] ?? '',
            'intakeLabel' => $r['intake_label'] ?? '',
            'status' => $r['status'],
            'submittedAt' => !empty($r['submitted_at'])
                ? gmdate('c', strtotime((string) $r['submitted_at']) ?: time())
                : null,
        ], $pendingAppsStmt->fetchAll());

        $pendingPayments = [];
        $metrics['enrolledCandidates'] = $candidateStats['enrolledCandidates'];

        if ($isSuperAdmin) {
            $pendingPayStmt = $pdo->query(
                "SELECT p.public_id, p.transaction_ref, p.course_title, p.currency, p.amount_paid, p.created_at,
                        u.full_name AS student_name, u.email AS student_email,
                        a.public_id AS app_public_id, a.reference_id AS app_ref,
                        COALESCE(un.name, c.university) AS university_name
                 FROM payments p
                 INNER JOIN users u ON u.id = p.user_id
                 INNER JOIN applications a ON a.id = p.application_id
                 LEFT JOIN courses c ON c.id = a.course_id
                 LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
                 LEFT JOIN universities un ON un.id = COALESCE(o.university_id, c.university_id)
                 WHERE p.status = 'pending'
                 ORDER BY p.created_at DESC
                 LIMIT 10"
            );
            $pendingPayments = array_map(static fn(array $r): array => [
                'id' => $r['public_id'],
                'transactionRef' => $r['transaction_ref'],
                'applicationId' => $r['app_public_id'],
                'applicationRef' => $r['app_ref'],
                'studentName' => $r['student_name'],
                'studentEmail' => $r['student_email'],
                'courseTitle' => $r['course_title'],
                'universityName' => $r['university_name'] ?? '',
                'currency' => $r['currency'],
                'amountPaid' => (float) $r['amount_paid'],
                'createdAt' => gmdate('c', strtotime((string) $r['created_at']) ?: time()),
            ], $pendingPayStmt->fetchAll());
        }

        $pendingDocsCount = (int) $pdo->query(
            "SELECT COUNT(*) FROM application_documents WHERE verified_status = 'pending'"
        )->fetchColumn();

        $recentActivity = $isSuperAdmin ? AuditLogModel::listRecent($pdo, 20) : [];
        if ($isSuperAdmin && !empty($recentActivity)) {
            foreach ($recentActivity as &$act) {
                $details = is_array($act['details'] ?? null) ? $act['details'] : [];
                $uName = $details['universityName'] ?? null;
                if (!$uName && !empty($details['universityId'])) {
                    $uidKey = (string) $details['universityId'];
                    $uName = $univNameByPublicId[$uidKey] ?? $univNameByDbId[$uidKey] ?? null;
                }
                if (!$uName && ($act['targetType'] ?? '') === 'university' && !empty($act['targetId'])) {
                    $tidKey = (string) $act['targetId'];
                    $uName = $univNameByPublicId[$tidKey] ?? $univNameByDbId[$tidKey] ?? null;
                }
                $act['universityName'] = $uName ?: null;
            }
            unset($act);
        }

        return [
            'metrics' => $metrics,
            'partnershipStatusBreakdown' => $partnershipStatusBreakdown,
            'verificationProgressBreakdown' => $verificationProgressBreakdown,
            'programmeApprovalBreakdown' => $programmeApprovalBreakdown,
            'applicationStatusBreakdown' => $applicationStatusBreakdown,
            'enrolmentsByMonth' => $enrolmentsByMonth,
            'reports' => [
                'enrolmentsByInstitution' => $enrolmentsByInstitution,
                'enrolmentsByProgramme' => $enrolmentsByProgramme,
                'candidateStats' => $candidateStats,
            ],
            'pendingActions' => [
                'applicationsAwaitingReview' => $pendingApplications,
                'paymentsAwaitingVerification' => $pendingPayments,
                'pendingDocumentsCount' => $pendingDocsCount,
            ],
            'recentActivity' => $recentActivity,
        ];
    }
}
