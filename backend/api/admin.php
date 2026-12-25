<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/ApplicationModel.php';
require_once $rootDir . '/models/CertificateModel.php';
require_once $rootDir . '/models/CourseModel.php';
require_once $rootDir . '/models/EnrollmentModel.php';
require_once $rootDir . '/models/PaymentModel.php';
require_once $rootDir . '/models/ReceiptModel.php';
require_once $rootDir . '/models/EntitlementModel.php';
require_once $rootDir . '/models/AdminDashboardModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH');

try {
    $pdo = getDbConnection();
    $adminUser = requireRole($pdo, ['admin']);
    $isSuperAdmin = !empty($adminUser['isSuperAdmin']) && ($adminUser['role'] ?? '') === 'admin';

    if ($method === 'GET') {
        $dashboard = AdminDashboardModel::getOverview($pdo, $isSuperAdmin);
        $applications = ApplicationModel::listAllForAdmin($pdo, null, $isSuperAdmin);
        $payments = $isSuperAdmin ? PaymentModel::listAllForAdmin($pdo) : [];
        $unpaidApprovedApplications = $isSuperAdmin ? PaymentModel::listUnpaidApprovedForAdmin($pdo) : [];
        $receipts = $isSuperAdmin ? ReceiptModel::listAllForAdmin($pdo) : [];
        $financialSummary = $isSuperAdmin ? PaymentModel::getFinancialSummaryForAdmin($pdo) : null;
        $enrollments = EnrollmentModel::listAllForAdmin($pdo, $isSuperAdmin);
        $entitlements = $isSuperAdmin ? EntitlementModel::listAllForAdmin($pdo) : [];
        $certificates = CertificateModel::listAll($pdo);

        $leadsStmt = $pdo->query(
            'SELECT reference_id, programme_label, full_name, email, country_code, phone, study_mode, best_time, source, status, created_at
             FROM leads ORDER BY id DESC LIMIT 100'
        );
        $leads = $leadsStmt->fetchAll();

        $msgStmt = $pdo->query(
            'SELECT reference_id, full_name, email, subject, message, status, created_at
             FROM contact_messages ORDER BY id DESC LIMIT 100'
        );
        $contactMessages = $msgStmt->fetchAll();

        $usersStmt = $pdo->query(
            'SELECT public_id, role, is_super_admin, full_name, email, country_code, phone, city, status, last_login_at, created_at
             FROM users ORDER BY id DESC LIMIT 100'
        );
        $users = $usersStmt->fetchAll();

        $counts = [
            'users' => $dashboard['metrics']['totalUsers'],
            'applications' => count($applications),
            'enrollments' => $dashboard['metrics']['confirmedEnrolments'],
            'leads' => count($leads),
            'contactMessages' => count($contactMessages),
            'certificates' => count($certificates),
        ];
        if ($isSuperAdmin) {
            $counts['payments'] = count($payments);
            $counts['unpaidApproved'] = count($unpaidApprovedApplications);
            $counts['receipts'] = count($receipts);
            $counts['entitlements'] = count($entitlements);
        }

        jsonSuccess('Admin overview loaded successfully.', [
            'counts' => $counts,
            'metrics' => $dashboard['metrics'],
            'partnershipStatusBreakdown' => $dashboard['partnershipStatusBreakdown'] ?? [],
            'verificationProgressBreakdown' => $dashboard['verificationProgressBreakdown'] ?? [],
            'programmeApprovalBreakdown' => $dashboard['programmeApprovalBreakdown'] ?? [],
            'applicationStatusBreakdown' => $dashboard['applicationStatusBreakdown'] ?? [],
            'enrolmentsByMonth' => $dashboard['enrolmentsByMonth'] ?? [],
            'reports' => $dashboard['reports'] ?? [],
            'pendingActions' => $dashboard['pendingActions'],
            'recentActivity' => $dashboard['recentActivity'],
            'applications' => $applications,
            'payments' => $payments,
            'unpaidApprovedApplications' => $unpaidApprovedApplications,
            'receipts' => $receipts,
            'financialSummary' => $financialSummary,
            'enrollments' => $enrollments,
            'entitlements' => $entitlements,
            'certificates' => $certificates,
            'leads' => $leads,
            'contactMessages' => $contactMessages,
            'users' => $users,
        ]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 40));

    if ($action === 'review_application') {
        $superAdmin = requireSuperAdmin($pdo);
        $appId = cleanString($input['applicationId'] ?? '', 40);
        $status = strtolower(cleanString($input['status'] ?? '', 40));
        $note = cleanString($input['reviewNote'] ?? '', 1000);
        if ($appId === '' || $status === '') {
            jsonError('Application ID and review status are required.', 422);
        }
        try {
            $updated = ApplicationModel::reviewApplication(
                $pdo,
                $appId,
                $status,
                $note,
                (string) ($superAdmin['fullName'] ?? 'SkillsPath Super Admin'),
                (int) $superAdmin['dbId']
            );
            AuditLogModel::record(
                $pdo,
                'admin.application_reviewed',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'application',
                $appId,
                ['status' => $status, 'referenceId' => $updated['referenceId'] ?? '']
            );
            jsonSuccess('Application review updated.', ['application' => $updated]);
        } catch (DomainException $de) {
            jsonError($de->getMessage(), 422);
        } catch (RuntimeException $re) {
            jsonError($re->getMessage(), 404);
        }
    }

    if ($action === 'verify_payment') {
        $superAdmin = requireSuperAdmin($pdo);
        $paymentId = cleanString($input['paymentId'] ?? '', 40);
        $note = cleanString($input['verificationNote'] ?? ($input['note'] ?? ''), 255);
        if ($paymentId === '') {
            jsonError('Payment ID is required.', 422, ['paymentId' => 'Missing payment ID.']);
        }
        try {
            $verified = PaymentModel::verifyPayment(
                $pdo,
                $paymentId,
                (int) $superAdmin['dbId'],
                (string) ($superAdmin['fullName'] ?? 'SkillsPath Super Admin'),
                $note
            );
            jsonSuccess('Payment verified and enrollment activated.', $verified);
        } catch (DomainException | RuntimeException $e) {
            $code = (int) $e->getCode();
            $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
            jsonError($e->getMessage(), $httpStatus);
        }
    }

    if ($action === 'reject_payment') {
        $superAdmin = requireSuperAdmin($pdo);
        $paymentId = cleanString($input['paymentId'] ?? '', 40);
        $note = cleanString($input['verificationNote'] ?? ($input['note'] ?? ''), 255);
        if ($paymentId === '') {
            jsonError('Payment ID is required.', 422, ['paymentId' => 'Missing payment ID.']);
        }
        try {
            $rejected = PaymentModel::rejectPayment(
                $pdo,
                $paymentId,
                (int) $superAdmin['dbId'],
                (string) ($superAdmin['fullName'] ?? 'SkillsPath Super Admin'),
                $note
            );
            jsonSuccess('Payment marked as failed.', $rejected);
        } catch (DomainException | RuntimeException $e) {
            $code = (int) $e->getCode();
            $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
            jsonError($e->getMessage(), $httpStatus);
        }
    }

    if ($action === 'verify_document') {
        $superAdmin = requireSuperAdmin($pdo);
        $docId = cleanString($input['docId'] ?? '', 40);
        $verifiedStatus = strtolower(cleanString($input['verifiedStatus'] ?? '', 40));
        if ($docId === '' || !in_array($verifiedStatus, ['pending', 'verified', 'reupload_requested'], true)) {
            jsonError('Valid document ID and verification status are required.', 422);
        }
        $stmt = $pdo->prepare('UPDATE application_documents SET verified_status = :vs WHERE public_id = :pid');
        $stmt->execute([':vs' => $verifiedStatus, ':pid' => $docId]);
        AuditLogModel::record(
            $pdo,
            'admin.document_verified',
            'success',
            (int) $superAdmin['dbId'],
            (string) $superAdmin['email'],
            (string) $superAdmin['role'],
            'document',
            $docId,
            ['verifiedStatus' => $verifiedStatus]
        );
        jsonSuccess('Document verification status updated.', ['docId' => $docId, 'verifiedStatus' => $verifiedStatus]);
    }

    if ($action === 'update_lead_status') {
        $superAdmin = requireSuperAdmin($pdo);
        $refId = cleanString($input['referenceId'] ?? '', 40);
        $status = strtolower(cleanString($input['status'] ?? '', 40));
        if ($refId === '' || !in_array($status, ['new', 'contacted', 'qualified', 'closed'], true)) {
            jsonError('Valid lead referenceId and status are required.', 422);
        }
        $stmt = $pdo->prepare('UPDATE leads SET status = :status WHERE reference_id = :ref');
        $stmt->execute([':status' => $status, ':ref' => $refId]);
        AuditLogModel::record(
            $pdo,
            'admin.lead_updated',
            'success',
            (int) $superAdmin['dbId'],
            (string) $superAdmin['email'],
            (string) $superAdmin['role'],
            'lead',
            $refId,
            ['status' => $status]
        );
        jsonSuccess('Lead status updated.', ['referenceId' => $refId, 'status' => $status]);
    }

    if ($action === 'issue_certificate') {
        $superAdmin = requireSuperAdmin($pdo);
        [$validCode, $code] = validateCertificateCode((string) ($input['certificateCode'] ?? ''));
        $courseSlug = strtolower(cleanString($input['courseSlug'] ?? '', 140));
        $recipientName = cleanString($input['recipientName'] ?? '', 160);
        $issuedDate = cleanString($input['issuedDate'] ?? date('Y-m-d'), 20);

        if (!$validCode || $courseSlug === '' || $recipientName === '') {
            jsonError('Valid certificate code (SP-...), courseSlug, and recipientName are required.', 422);
        }
        $course = CourseModel::findBySlug($pdo, $courseSlug);
        if (!$course) {
            jsonError('Course not found.', 404);
        }
        if (CertificateModel::findByCode($pdo, $code)) {
            jsonError('Certificate code already exists.', 409);
        }
        $cert = CertificateModel::issueCertificate(
            $pdo,
            (int) $course['id'],
            null,
            $code,
            $recipientName,
            $course['title'],
            $course['university'],
            $issuedDate
        );
        AuditLogModel::record(
            $pdo,
            'admin.certificate_issued',
            'success',
            (int) $superAdmin['dbId'],
            (string) $superAdmin['email'],
            (string) $superAdmin['role'],
            'certificate',
            $code
        );
        jsonSuccess('Certificate issued successfully.', ['certificate' => $cert], 201);
    }

    if ($action === 'correct_application_offering') {
        $superAdmin = requireSuperAdmin($pdo);
        $appId = cleanString($input['applicationId'] ?? '', 40);
        $offeringId = cleanString($input['offeringId'] ?? '', 40);
        $reason = cleanString($input['reason'] ?? '', 300);
        if ($appId === '' || $offeringId === '') {
            jsonError('Application ID and target Offering ID are required.', 422);
        }
        try {
            $updated = ApplicationModel::correctOfferingRelationship(
                $pdo,
                $appId,
                $offeringId,
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                $reason
            );
            jsonSuccess('Application offering relationship corrected.', ['application' => $updated]);
        } catch (DomainException | RuntimeException $e) {
            $code = (int) $e->getCode();
            $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
            jsonError($e->getMessage(), $httpStatus);
        }
    }

    jsonError('Unsupported admin action.', 400);
} catch (Throwable $e) {
    error_log('[admin] ' . $e->getMessage());
    jsonError('Admin service is temporarily unavailable.', 503);
}
