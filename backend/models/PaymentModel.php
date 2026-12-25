<?php

declare(strict_types=1);

require_once __DIR__ . '/ApplicationModel.php';
require_once __DIR__ . '/CourseModel.php';
require_once __DIR__ . '/NotificationModel.php';
require_once __DIR__ . '/AuditLogModel.php';
require_once __DIR__ . '/ReceiptModel.php';
require_once __DIR__ . '/PaymentVerificationHistoryModel.php';
require_once __DIR__ . '/EntitlementModel.php';

class PaymentModel
{
    public static function formatPayment(array $row): array
    {
        $paidAt = !empty($row['paid_at']) ? gmdate('c', strtotime((string) $row['paid_at']) ?: time()) : null;
        $verifiedAt = !empty($row['verified_at']) ? gmdate('c', strtotime((string) $row['verified_at']) ?: time()) : null;
        $createdAt = !empty($row['created_at']) ? gmdate('c', strtotime((string) $row['created_at']) ?: time()) : gmdate('c');

        return [
            'id' => $row['public_id'],
            'transactionRef' => $row['transaction_ref'],
            'studentId' => $row['student_public_id'] ?? '',
            'studentName' => $row['student_name'] ?? '',
            'studentEmail' => $row['student_email'] ?? '',
            'applicationId' => $row['app_public_id'] ?? '',
            'applicationRef' => $row['app_ref'] ?? '',
            'universityId' => $row['university_public_id'] ?? '',
            'universityName' => $row['university_name'] ?? '',
            'offeringId' => $row['offering_public_id'] ?? '',
            'offeringCode' => $row['offering_code'] ?? '',
            'intakeLabel' => $row['intake_label'] ?? '',
            'courseSlug' => $row['course_slug'],
            'courseTitle' => $row['course_title'],
            'countryCode' => $row['country_code'],
            'currency' => $row['currency'],
            'baseFee' => (float) $row['base_fee'],
            'discount' => (float) $row['discount'],
            'additionalCharges' => (float) $row['additional_charges'],
            'amountPaid' => (float) $row['amount_paid'],
            'method' => $row['method'],
            'status' => $row['status'],
            'paidAt' => $paidAt,
            'verifiedAt' => $verifiedAt,
            'verifiedByName' => $row['verified_by_name'] ?? null,
            'verificationNote' => $row['verification_note'] ?? null,
            'receiptId' => $row['receipt_public_id'] ?? null,
            'receiptNumber' => $row['receipt_number'] ?? null,
            'createdAt' => $createdAt,
        ];
    }

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            'SELECT p.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                    a.public_id AS app_public_id, a.reference_id AS app_ref,
                    o.public_id AS offering_public_id, o.offering_code,
                    COALESCE(o.intake_label, a.intake_label) AS intake_label,
                    un.public_id AS university_public_id,
                    COALESCE(un.name, c.university) AS university_name,
                    vu.full_name AS verified_by_name,
                    r.public_id AS receipt_public_id, r.receipt_number
             FROM payments p
             INNER JOIN users u ON u.id = p.user_id
             INNER JOIN applications a ON a.id = p.application_id
             LEFT JOIN courses c ON c.id = COALESCE(p.course_id, a.course_id)
             LEFT JOIN university_programme_offerings o ON o.id = COALESCE(p.offering_id, a.offering_id)
             LEFT JOIN universities un ON un.id = COALESCE(p.university_id, o.university_id, c.university_id)
             LEFT JOIN users vu ON vu.id = p.verified_by_user_id
             LEFT JOIN payment_receipts r ON r.payment_id = p.id
             WHERE p.user_id = :user_id
             ORDER BY COALESCE(p.paid_at, p.created_at) DESC, p.id DESC'
        );
        $stmt->execute([':user_id' => $userId]);
        return array_map([self::class, 'formatPayment'], $stmt->fetchAll());
    }

    public static function listAllForAdmin(PDO $pdo): array
    {
        $stmt = $pdo->query(
            'SELECT p.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                    a.public_id AS app_public_id, a.reference_id AS app_ref,
                    o.public_id AS offering_public_id, o.offering_code,
                    COALESCE(o.intake_label, a.intake_label) AS intake_label,
                    un.public_id AS university_public_id,
                    COALESCE(un.name, c.university) AS university_name,
                    vu.full_name AS verified_by_name,
                    r.public_id AS receipt_public_id, r.receipt_number
             FROM payments p
             INNER JOIN users u ON u.id = p.user_id
             INNER JOIN applications a ON a.id = p.application_id
             LEFT JOIN courses c ON c.id = COALESCE(p.course_id, a.course_id)
             LEFT JOIN university_programme_offerings o ON o.id = COALESCE(p.offering_id, a.offering_id)
             LEFT JOIN universities un ON un.id = COALESCE(p.university_id, o.university_id, c.university_id)
             LEFT JOIN users vu ON vu.id = p.verified_by_user_id
             LEFT JOIN payment_receipts r ON r.payment_id = p.id
             ORDER BY COALESCE(p.paid_at, p.created_at) DESC, p.id DESC'
        );
        return array_map([self::class, 'formatPayment'], $stmt->fetchAll());
    }

    public static function listUnpaidApprovedForAdmin(PDO $pdo): array
    {
        $stmt = $pdo->query(
            "SELECT a.public_id AS app_public_id, a.reference_id AS app_ref, a.course_slug, a.course_title,
                    a.status AS app_status, a.updated_at,
                    u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                    u.country_code,
                    o.public_id AS offering_public_id, o.offering_code,
                    COALESCE(o.intake_label, a.intake_label) AS intake_label,
                    COALESCE(un.name, c.university) AS university_name
             FROM applications a
             INNER JOIN users u ON u.id = a.user_id
             LEFT JOIN courses c ON c.id = a.course_id
             LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
             LEFT JOIN universities un ON un.id = COALESCE(o.university_id, c.university_id)
             WHERE a.status = 'approved'
               AND NOT EXISTS (
                   SELECT 1 FROM payments p
                   WHERE p.application_id = a.id AND p.status IN ('pending', 'succeeded')
               )
             ORDER BY a.updated_at DESC, a.id DESC"
        );
        return array_map(static fn(array $r): array => [
            'applicationId' => $r['app_public_id'],
            'applicationRef' => $r['app_ref'],
            'studentId' => $r['student_public_id'],
            'studentName' => $r['student_name'],
            'studentEmail' => $r['student_email'],
            'countryCode' => $r['country_code'],
            'universityName' => $r['university_name'] ?? '',
            'offeringId' => $r['offering_public_id'] ?? '',
            'offeringCode' => $r['offering_code'] ?? '',
            'intakeLabel' => $r['intake_label'] ?? '',
            'courseSlug' => $r['course_slug'],
            'courseTitle' => $r['course_title'],
            'status' => 'no_payment_initiated',
            'updatedAt' => gmdate('c', strtotime((string) $r['updated_at']) ?: time()),
        ], $stmt->fetchAll());
    }

    public static function findByPublicId(PDO $pdo, string $paymentPublicId, ?int $restrictUserId = null): ?array
    {
        $where = 'WHERE p.public_id = :public_id';
        $params = [':public_id' => $paymentPublicId];
        if ($restrictUserId !== null) {
            $where .= ' AND p.user_id = :user_id';
            $params[':user_id'] = $restrictUserId;
        }
        $stmt = $pdo->prepare(
            "SELECT p.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                    a.public_id AS app_public_id, a.reference_id AS app_ref,
                    o.public_id AS offering_public_id, o.offering_code,
                    COALESCE(o.intake_label, a.intake_label) AS intake_label,
                    un.public_id AS university_public_id,
                    COALESCE(un.name, c.university) AS university_name,
                    vu.full_name AS verified_by_name,
                    r.public_id AS receipt_public_id, r.receipt_number
             FROM payments p
             INNER JOIN users u ON u.id = p.user_id
             INNER JOIN applications a ON a.id = p.application_id
             LEFT JOIN courses c ON c.id = COALESCE(p.course_id, a.course_id)
             LEFT JOIN university_programme_offerings o ON o.id = COALESCE(p.offering_id, a.offering_id)
             LEFT JOIN universities un ON un.id = COALESCE(p.university_id, o.university_id, c.university_id)
             LEFT JOIN users vu ON vu.id = p.verified_by_user_id
             LEFT JOIN payment_receipts r ON r.payment_id = p.id
             {$where}
             LIMIT 1"
        );
        $stmt->execute($params);
        $row = $stmt->fetch();
        return $row ? self::formatPayment($row) : null;
    }

    public static function getFinancialSummaryForAdmin(PDO $pdo): array
    {
        $byCurrencyStmt = $pdo->query(
            "SELECT currency,
                    COUNT(*) AS total_transactions,
                    SUM(CASE WHEN status = 'succeeded' THEN 1 ELSE 0 END) AS succeeded_count,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
                    SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
                    COALESCE(SUM(CASE WHEN status = 'succeeded' THEN amount_paid ELSE 0 END), 0) AS collected_amount,
                    COALESCE(SUM(CASE WHEN status = 'pending' THEN amount_paid ELSE 0 END), 0) AS pending_amount
             FROM payments
             GROUP BY currency
             ORDER BY currency ASC"
        );

        $byInstitutionStmt = $pdo->query(
            "SELECT un.public_id AS university_id, un.name AS university_name, p.currency,
                    COUNT(CASE WHEN p.status = 'succeeded' THEN 1 END) AS verified_payments,
                    COALESCE(SUM(CASE WHEN p.status = 'succeeded' THEN p.amount_paid ELSE 0 END), 0) AS collected_amount
             FROM universities un
             LEFT JOIN payments p ON p.university_id = un.id
             GROUP BY un.id, un.public_id, un.name, p.currency
             ORDER BY un.name ASC"
        );

        $receiptCountsStmt = $pdo->query(
            "SELECT receipt_status, COUNT(*) AS cnt, COALESCE(SUM(amount_paid), 0) AS total_amount
             FROM payment_receipts
             GROUP BY receipt_status"
        );

        return [
            'byCurrency' => array_map(static fn(array $r): array => [
                'currency' => $r['currency'],
                'totalTransactions' => (int) $r['total_transactions'],
                'succeededCount' => (int) $r['succeeded_count'],
                'pendingCount' => (int) $r['pending_count'],
                'failedCount' => (int) $r['failed_count'],
                'collectedAmount' => (float) $r['collected_amount'],
                'pendingAmount' => (float) $r['pending_amount'],
            ], $byCurrencyStmt->fetchAll()),
            'byInstitution' => array_map(static fn(array $r): array => [
                'universityId' => $r['university_id'],
                'universityName' => $r['university_name'],
                'currency' => $r['currency'],
                'verifiedPayments' => (int) $r['verified_payments'],
                'collectedAmount' => (float) $r['collected_amount'],
            ], $byInstitutionStmt->fetchAll()),
            'receiptsByStatus' => array_map(static fn(array $r): array => [
                'status' => $r['receipt_status'],
                'count' => (int) $r['cnt'],
                'totalAmount' => (float) $r['total_amount'],
            ], $receiptCountsStmt->fetchAll()),
        ];
    }

    /**
     * Initiates a tuition payment in 'pending' status using authoritative DB pricing.
     * Never accepts client-submitted pricing, discounts, currency, or success confirmation.
     */
    public static function initiatePayment(
        PDO $pdo,
        int $userId,
        string $appPublicId,
        string $method
    ): array {
        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_init_payment');
        }
        try {
            $appStmt = $pdo->prepare(
                'SELECT * FROM applications WHERE public_id = :pid LIMIT 1 FOR UPDATE'
            );
            $appStmt->execute([':pid' => $appPublicId]);
            $appRow = $appStmt->fetch();

            if (!$appRow) {
                throw new RuntimeException('Application record not found.', 404);
            }
            if ((int) $appRow['user_id'] !== $userId) {
                throw new RuntimeException('You are not authorized to pay for this application.', 403);
            }
            if ($appRow['status'] === 'enrolled') {
                throw new DomainException('This application is already enrolled.', 409);
            }
            if (!in_array($appRow['status'], ['approved', 'payment_pending'], true)) {
                throw new DomainException('Payment is available only after admission approval.', 422);
            }

            // Strictly resolve the exact university programme offering selected in the application.
            $offeringId = !empty($appRow['offering_id']) ? (int) $appRow['offering_id'] : 0;
            if ($offeringId <= 0) {
                throw new DomainException(
                    'Application does not reference a valid university programme offering.',
                    422
                );
            }

            $offStmt = $pdo->prepare(
                'SELECT o.*, un.is_active AS university_active, un.partnership_status, un.name AS university_name
                 FROM university_programme_offerings o
                 INNER JOIN universities un ON un.id = o.university_id
                 WHERE o.id = :oid
                 LIMIT 1 FOR UPDATE'
            );
            $offStmt->execute([':oid' => $offeringId]);
            $offeringRow = $offStmt->fetch();
            if (!$offeringRow) {
                throw new DomainException('The programme offering linked to this application no longer exists.', 422);
            }
            if (
                empty($offeringRow['is_active'])
                || empty($offeringRow['university_active'])
                || !in_array($offeringRow['partnership_status'] ?? '', ['active', 'provisional'], true)
            ) {
                throw new DomainException('This programme offering or institution intake is currently inactive.', 422);
            }
            if (!empty($appRow['course_id']) && (int) $appRow['course_id'] !== (int) $offeringRow['course_id']) {
                throw new DomainException('Application course does not match the selected programme offering.', 422);
            }

            $appDbId = (int) $appRow['id'];
            $universityId = (int) $offeringRow['university_id'];

            // Guard against duplicate enrollments for this application or active course enrollment
            $enrChk = $pdo->prepare(
                "SELECT id FROM enrollments
                 WHERE application_id = :app_id
                    OR (user_id = :user_id AND course_slug = :course_slug AND status = 'active')
                 LIMIT 1 FOR UPDATE"
            );
            $enrChk->execute([
                ':app_id' => $appDbId,
                ':user_id' => $userId,
                ':course_slug' => $appRow['course_slug'],
            ]);
            if ($enrChk->fetch()) {
                throw new DomainException('An active enrollment already exists for this programme.', 409);
            }

            // Prevent duplicate payment processing when a payment is already succeeded or pending
            $dupStmt = $pdo->prepare(
                "SELECT status, transaction_ref FROM payments
                 WHERE application_id = :app_id AND status IN ('succeeded', 'pending')
                 ORDER BY id DESC LIMIT 1 FOR UPDATE"
            );
            $dupStmt->execute([':app_id' => $appDbId]);
            $existingPay = $dupStmt->fetch();
            if ($existingPay) {
                if ($existingPay['status'] === 'succeeded') {
                    throw new DomainException('Tuition payment has already been confirmed for this application.', 409);
                }
                throw new DomainException(
                    "A pending payment ({$existingPay['transaction_ref']}) is already awaiting verification.",
                    409
                );
            }

            // Resolve user's validated country from the database
            $uStmt = $pdo->prepare('SELECT country_code, email FROM users WHERE id = :id LIMIT 1');
            $uStmt->execute([':id' => $userId]);
            $uRow = $uStmt->fetch() ?: [];
            $userCountry = (string) ($uRow['country_code'] ?? 'IN');
            $userEmail = $uRow['email'] ?? null;

            // Resolve authoritative course pricing strictly from DB
            $pricing = CourseModel::resolveAuthoritativePricing(
                $pdo,
                (string) $appRow['course_slug'],
                $userCountry
            );
            $resolvedCourseId = (int) ($offeringRow['course_id'] ?: $pricing['courseId']);

            $payPublicId = 'pay-' . bin2hex(random_bytes(6));
            $txRef = 'TXN-' . gmdate('Ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));

            try {
                $pStmt = $pdo->prepare(
                    'INSERT INTO payments (
                        public_id, transaction_ref, user_id, application_id,
                        university_id, offering_id, course_id,
                        course_slug, course_title,
                        country_code, currency, base_fee, discount, additional_charges, amount_paid,
                        method, status, paid_at
                     ) VALUES (
                        :public_id, :tx_ref, :user_id, :app_id,
                        :university_id, :offering_id, :course_id,
                        :course_slug, :course_title,
                        :country_code, :currency, :base_fee, :discount, :charges, :amount_paid,
                        :method, :status, NULL
                     )'
                );
                $pStmt->execute([
                    ':public_id' => $payPublicId,
                    ':tx_ref' => $txRef,
                    ':user_id' => $userId,
                    ':app_id' => $appDbId,
                    ':university_id' => $universityId,
                    ':offering_id' => $offeringId,
                    ':course_id' => $resolvedCourseId,
                    ':course_slug' => $pricing['courseSlug'],
                    ':course_title' => $pricing['courseTitle'],
                    ':country_code' => $pricing['countryCode'],
                    ':currency' => $pricing['currency'],
                    ':base_fee' => $pricing['baseFee'],
                    ':discount' => $pricing['discount'],
                    ':charges' => $pricing['additionalCharges'],
                    ':amount_paid' => $pricing['amountPaid'],
                    ':method' => $method,
                    ':status' => 'pending',
                ]);
            } catch (PDOException $pdoEx) {
                if ((string) $pdoEx->getCode() === '23000') {
                    throw new DomainException(
                        'An active or completed payment already exists for this application.',
                        409
                    );
                }
                throw $pdoEx;
            }
            $newPayDbId = (int) $pdo->lastInsertId();

            $reviewNote = "Payment initiated ({$txRef}) for {$pricing['currency']} "
                . number_format($pricing['amountPaid'], 2)
                . '. Awaiting administrator verification.';

            if ($appRow['status'] !== 'payment_pending') {
                $aStmt = $pdo->prepare(
                    'UPDATE applications SET status = :status, review_note = :note WHERE id = :id'
                );
                $aStmt->execute([
                    ':status' => 'payment_pending',
                    ':note' => $reviewNote,
                    ':id' => $appDbId,
                ]);
            }

            $rStmt = $pdo->prepare(
                'INSERT INTO application_reviews (application_id, status, label, note, actor, reviewer_user_id)
                 VALUES (:app_id, :status, :label, :note, :actor, NULL)'
            );
            $rStmt->execute([
                ':app_id' => $appDbId,
                ':status' => 'payment_pending',
                ':label' => 'Payment Pending',
                ':note' => $reviewNote,
                ':actor' => 'Payment System',
            ]);

            $auditId = AuditLogModel::record(
                $pdo,
                'candidate.payment_initiated',
                'success',
                $userId,
                $userEmail,
                'student',
                'payment',
                $payPublicId,
                [
                    'transactionRef' => $txRef,
                    'applicationRef' => $appRow['reference_id'],
                    'offeringId' => $offeringRow['public_id'],
                    'currency' => $pricing['currency'],
                    'amountPaid' => $pricing['amountPaid'],
                ]
            );

            PaymentVerificationHistoryModel::recordTransition(
                $pdo,
                $newPayDbId,
                null,
                'pending',
                $userId,
                'student',
                $reviewNote,
                $auditId,
                $txRef
            );

            NotificationModel::create(
                $pdo,
                $userId,
                'Payment Submitted (Pending Verification): ' . $pricing['courseTitle'],
                "Reference {$txRef} has been recorded. Smart Campus unlocks once an administrator confirms receipt."
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_init_payment');
            }

            return [
                'ok' => true,
                'pending' => true,
                'payment' => self::findByPublicId($pdo, $payPublicId),
                'pricing' => $pricing,
                'enrollment' => null,
            ];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_init_payment');
            }
            throw $e;
        }
    }

    /**
     * Authoritatively verifies a pending payment (Super Admin only) and atomically creates
     * enrolment, official receipt, verification history, course entitlement, and audit trail.
     */
    public static function verifyPayment(
        PDO $pdo,
        string $paymentPublicId,
        int $verifierUserId,
        string $verifierName,
        string $note = ''
    ): array {
        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_verify_payment');
        }
        try {
            $pStmt = $pdo->prepare(
                'SELECT * FROM payments WHERE public_id = :pid LIMIT 1 FOR UPDATE'
            );
            $pStmt->execute([':pid' => $paymentPublicId]);
            $pay = $pStmt->fetch();

            if (!$pay) {
                throw new RuntimeException('Payment record not found.', 404);
            }
            if ($pay['status'] === 'succeeded') {
                throw new DomainException('Payment has already been verified and confirmed.', 409);
            }
            if ($pay['status'] !== 'pending') {
                throw new DomainException("Cannot verify payment with status '{$pay['status']}'.", 422);
            }

            $appDbId = (int) $pay['application_id'];
            $studentUserId = (int) $pay['user_id'];

            $appStmt = $pdo->prepare('SELECT * FROM applications WHERE id = :id LIMIT 1 FOR UPDATE');
            $appStmt->execute([':id' => $appDbId]);
            $app = $appStmt->fetch();

            if (!$app || (int) $app['user_id'] !== $studentUserId) {
                throw new RuntimeException('Associated application ownership validation failed.', 422);
            }
            if ($app['status'] === 'enrolled') {
                throw new DomainException('Application is already enrolled.', 409);
            }
            if (!in_array($app['status'], ['approved', 'payment_pending'], true)) {
                throw new DomainException(
                    "Application must be approved or payment_pending before payment verification (current: {$app['status']}).",
                    422
                );
            }

            // Validate offering & institution linkage across payment and application
            $resolvedOfferingId = !empty($pay['offering_id'])
                ? (int) $pay['offering_id']
                : (!empty($app['offering_id']) ? (int) $app['offering_id'] : 0);

            if ($resolvedOfferingId <= 0) {
                throw new DomainException('Payment is missing an associated programme offering.', 422);
            }
            if (!empty($pay['offering_id']) && !empty($app['offering_id']) && (int) $pay['offering_id'] !== (int) $app['offering_id']) {
                throw new DomainException('Payment offering does not match the application offering.', 422);
            }

            $offStmt = $pdo->prepare(
                'SELECT o.*, un.name AS university_name, un.public_id AS university_public_id
                 FROM university_programme_offerings o
                 INNER JOIN universities un ON un.id = o.university_id
                 WHERE o.id = :oid
                 LIMIT 1 FOR UPDATE'
            );
            $offStmt->execute([':oid' => $resolvedOfferingId]);
            $offeringRow = $offStmt->fetch();
            if (!$offeringRow) {
                throw new DomainException('Associated programme offering record not found.', 422);
            }
            $resolvedUniversityId = (int) $offeringRow['university_id'];
            if (!empty($pay['university_id']) && (int) $pay['university_id'] !== $resolvedUniversityId) {
                throw new DomainException('Payment institution mismatch with offering institution.', 422);
            }

            // Re-validate payment amount & currency against authoritative DB pricing
            $pricing = CourseModel::resolveAuthoritativePricing(
                $pdo,
                (string) $app['course_slug'],
                (string) $pay['country_code'],
                (string) $pay['currency']
            );
            if ((float) $pay['amount_paid'] <= 0 || abs((float) $pay['amount_paid'] - (float) $pricing['amountPaid']) >= 0.01) {
                throw new DomainException(
                    'Payment amount verification failed against authoritative programme pricing.',
                    422
                );
            }
            $resolvedCourseId = !empty($pay['course_id'])
                ? (int) $pay['course_id']
                : (!empty($app['course_id']) ? (int) $app['course_id'] : (int) ($offeringRow['course_id'] ?: $pricing['courseId']));

            // Enforce single enrollment per application/payment and single active enrollment per user+course
            $enrChk = $pdo->prepare(
                "SELECT id FROM enrollments
                 WHERE application_id = :app_id
                    OR payment_id = :pay_id
                    OR (user_id = :user_id AND course_slug = :course_slug AND status = 'active')
                 LIMIT 1 FOR UPDATE"
            );
            $enrChk->execute([
                ':app_id' => $appDbId,
                ':pay_id' => (int) $pay['id'],
                ':user_id' => $studentUserId,
                ':course_slug' => $app['course_slug'],
            ]);
            if ($enrChk->fetch()) {
                throw new DomainException('Duplicate enrollment prevented: an active enrollment already exists.', 409);
            }

            $finalNote = trim($note) !== '' ? substr(trim($note), 0, 255) : 'Payment verified and confirmed by admissions administrator.';

            $updPay = $pdo->prepare(
                "UPDATE payments
                 SET status = 'succeeded',
                     paid_at = UTC_TIMESTAMP(),
                     verified_by_user_id = :verifier_id,
                     verified_at = UTC_TIMESTAMP(),
                     verification_note = :vnote,
                     university_id = COALESCE(university_id, :university_id),
                     offering_id = COALESCE(offering_id, :offering_id),
                     course_id = COALESCE(course_id, :course_id)
                 WHERE id = :id AND status = 'pending'"
            );
            $updPay->execute([
                ':verifier_id' => $verifierUserId,
                ':vnote' => $finalNote,
                ':university_id' => $resolvedUniversityId,
                ':offering_id' => $resolvedOfferingId,
                ':course_id' => $resolvedCourseId,
                ':id' => (int) $pay['id'],
            ]);
            if ($updPay->rowCount() !== 1) {
                throw new DomainException('Payment state changed concurrently; verification aborted.', 409);
            }

            // Reload verified payment row with exact DB verified_at timestamp
            $freshPayStmt = $pdo->prepare('SELECT * FROM payments WHERE id = :id LIMIT 1');
            $freshPayStmt->execute([':id' => (int) $pay['id']]);
            $updatedPayRow = $freshPayStmt->fetch();
            if (!$updatedPayRow) {
                throw new RuntimeException('Failed to reload verified payment row.');
            }

            $enrPublicId = 'enr-' . bin2hex(random_bytes(6));
            $enrNumber = 'ENR-' . gmdate('Y') . '-' . random_int(10000, 99999);

            $eStmt = $pdo->prepare(
                'INSERT INTO enrollments (
                    public_id, enrollment_number, user_id, application_id, payment_id,
                    university_id, course_id, offering_id,
                    course_slug, course_title, status, enrolled_at
                 ) VALUES (
                    :public_id, :enr_num, :user_id, :app_id, :payment_id,
                    :university_id, :course_id, :offering_id,
                    :course_slug, :course_title, :status, UTC_TIMESTAMP()
                 )'
            );
            $eStmt->execute([
                ':public_id' => $enrPublicId,
                ':enr_num' => $enrNumber,
                ':user_id' => $studentUserId,
                ':app_id' => $appDbId,
                ':payment_id' => (int) $pay['id'],
                ':university_id' => $resolvedUniversityId,
                ':course_id' => $resolvedCourseId,
                ':offering_id' => $resolvedOfferingId,
                ':course_slug' => $app['course_slug'],
                ':course_title' => $app['course_title'],
                ':status' => 'active',
            ]);
            $newEnrollmentDbId = (int) $pdo->lastInsertId();

            $reviewNote = "Tuition verified ({$pay['transaction_ref']}) · Enrollment {$enrNumber} confirmed.";
            $aStmt = $pdo->prepare('UPDATE applications SET status = :status, review_note = :note WHERE id = :id');
            $aStmt->execute([
                ':status' => 'enrolled',
                ':note' => $reviewNote,
                ':id' => $appDbId,
            ]);

            $rStmt = $pdo->prepare(
                'INSERT INTO application_reviews (application_id, status, label, note, actor, reviewer_user_id)
                 VALUES (:app_id, :status, :label, :note, :actor, :reviewer_user_id)'
            );
            $rStmt->execute([
                ':app_id' => $appDbId,
                ':status' => 'enrolled',
                ':label' => 'Enrolled',
                ':note' => $reviewNote,
                ':actor' => $verifierName,
                ':reviewer_user_id' => $verifierUserId,
            ]);

            // Issue exactly one official receipt inside the same transaction
            $receipt = ReceiptModel::createForVerifiedPayment(
                $pdo,
                $updatedPayRow,
                $verifierUserId,
                [
                    'verifierName' => $verifierName,
                    'applicationRef' => (string) $app['reference_id'],
                    'universityName' => (string) $offeringRow['university_name'],
                    'offeringCode' => (string) $offeringRow['offering_code'],
                ]
            );

            // Grant course access entitlement strictly tied to confirmed enrolment + offering
            $entitlement = EntitlementModel::createForEnrollment(
                $pdo,
                $studentUserId,
                $appDbId,
                $newEnrollmentDbId,
                $resolvedUniversityId,
                $resolvedOfferingId,
                $resolvedCourseId,
                $verifierUserId,
                (string) $updatedPayRow['verified_at']
            );

            $verifierStmt = $pdo->prepare('SELECT email, role FROM users WHERE id = :id LIMIT 1');
            $verifierStmt->execute([':id' => $verifierUserId]);
            $verifierMeta = $verifierStmt->fetch() ?: [];

            $auditId = AuditLogModel::record(
                $pdo,
                'admin.payment_verified',
                'success',
                $verifierUserId,
                $verifierMeta['email'] ?? null,
                $verifierMeta['role'] ?? 'admin',
                'payment',
                $paymentPublicId,
                [
                    'transactionRef' => $pay['transaction_ref'],
                    'receiptNumber' => $receipt['receiptNumber'] ?? null,
                    'enrollmentNumber' => $enrNumber,
                    'entitlementId' => $entitlement['id'] ?? null,
                    'universityId' => $offeringRow['university_public_id'],
                    'note' => $finalNote,
                ]
            );

            $history = PaymentVerificationHistoryModel::recordTransition(
                $pdo,
                (int) $pay['id'],
                'pending',
                'succeeded',
                $verifierUserId,
                $verifierMeta['role'] ?? 'admin',
                $finalNote,
                $auditId,
                $receipt['receiptNumber'] ?? (string) $pay['transaction_ref'],
                (string) $updatedPayRow['verified_at']
            );

            NotificationModel::create(
                $pdo,
                $studentUserId,
                'Enrollment Confirmed: ' . $app['course_title'],
                "Payment verified ({$pay['transaction_ref']}). Receipt " . ($receipt['receiptNumber'] ?? '') . " issued and Enrollment {$enrNumber} is active."
            );

            NotificationModel::notifyInstitutionAdmins(
                $pdo,
                $resolvedUniversityId,
                'New Confirmed Enrolment',
                "Candidate enrolment {$enrNumber} confirmed for {$app['course_title']} (Application {$app['reference_id']})."
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_verify_payment');
            }

            return [
                'payment' => self::findByPublicId($pdo, $paymentPublicId),
                'receipt' => $receipt,
                'entitlement' => $entitlement,
                'verificationHistory' => $history,
                'enrollment' => [
                    'id' => $enrPublicId,
                    'enrollmentNumber' => $enrNumber,
                    'applicationId' => $app['public_id'],
                    'paymentId' => $paymentPublicId,
                    'universityId' => $offeringRow['university_public_id'],
                    'offeringId' => $offeringRow['public_id'],
                    'courseSlug' => $app['course_slug'],
                    'courseTitle' => $app['course_title'],
                    'status' => 'active',
                    'unlocked' => true,
                    'enrolledAt' => gmdate('c'),
                ],
            ];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_verify_payment');
            }
            throw $e;
        }
    }

    /**
     * Marks a pending payment as failed (Super Admin only) without creating receipt, enrolment, or entitlement.
     */
    public static function rejectPayment(
        PDO $pdo,
        string $paymentPublicId,
        int $verifierUserId,
        string $verifierName,
        string $note = ''
    ): array {
        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_reject_payment');
        }
        try {
            $pStmt = $pdo->prepare('SELECT * FROM payments WHERE public_id = :pid LIMIT 1 FOR UPDATE');
            $pStmt->execute([':pid' => $paymentPublicId]);
            $pay = $pStmt->fetch();

            if (!$pay) {
                throw new RuntimeException('Payment record not found.', 404);
            }
            if ($pay['status'] === 'succeeded') {
                throw new DomainException('Verified payments cannot be rejected.', 409);
            }
            if ($pay['status'] !== 'pending') {
                throw new DomainException("Cannot reject payment with status '{$pay['status']}'.", 422);
            }

            $finalNote = trim($note) !== '' ? substr(trim($note), 0, 255) : 'Payment could not be confirmed by admissions finance.';
            $upd = $pdo->prepare(
                "UPDATE payments
                 SET status = 'failed',
                     verified_by_user_id = :verifier_id,
                     verified_at = UTC_TIMESTAMP(),
                     verification_note = :vnote
                 WHERE id = :id AND status = 'pending'"
            );
            $upd->execute([
                ':verifier_id' => $verifierUserId,
                ':vnote' => $finalNote,
                ':id' => (int) $pay['id'],
            ]);

            $appStmt = $pdo->prepare('SELECT * FROM applications WHERE id = :id LIMIT 1 FOR UPDATE');
            $appStmt->execute([':id' => (int) $pay['application_id']]);
            $app = $appStmt->fetch();
            if ($app && $app['status'] === 'payment_pending') {
                $aStmt = $pdo->prepare("UPDATE applications SET status = 'approved', review_note = :note WHERE id = :id");
                $aStmt->execute([
                    ':note' => "Payment {$pay['transaction_ref']} declined ({$finalNote}). You may re-initiate payment.",
                    ':id' => (int) $app['id'],
                ]);
            }

            $verifierStmt = $pdo->prepare('SELECT email, role FROM users WHERE id = :id LIMIT 1');
            $verifierStmt->execute([':id' => $verifierUserId]);
            $verifierMeta = $verifierStmt->fetch() ?: [];

            $auditId = AuditLogModel::record(
                $pdo,
                'admin.payment_rejected',
                'warning',
                $verifierUserId,
                $verifierMeta['email'] ?? null,
                $verifierMeta['role'] ?? 'admin',
                'payment',
                $paymentPublicId,
                [
                    'transactionRef' => $pay['transaction_ref'],
                    'reason' => $finalNote,
                ]
            );

            $history = PaymentVerificationHistoryModel::recordTransition(
                $pdo,
                (int) $pay['id'],
                'pending',
                'failed',
                $verifierUserId,
                $verifierMeta['role'] ?? 'admin',
                $finalNote,
                $auditId,
                (string) $pay['transaction_ref']
            );

            NotificationModel::create(
                $pdo,
                (int) $pay['user_id'],
                'Payment Verification Failed: ' . $pay['course_title'],
                "Reference {$pay['transaction_ref']}: {$finalNote}"
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_reject_payment');
            }
            return [
                'payment' => self::findByPublicId($pdo, $paymentPublicId),
                'verificationHistory' => $history,
            ];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_reject_payment');
            }
            throw $e;
        }
    }

    public static function refundPayment(
        PDO $pdo,
        string $paymentPublicId,
        int $verifierUserId,
        string $verifierName,
        string $note = ''
    ): array {
        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_refund_payment');
        }
        try {
            $pStmt = $pdo->prepare('SELECT * FROM payments WHERE public_id = :pid LIMIT 1 FOR UPDATE');
            $pStmt->execute([':pid' => $paymentPublicId]);
            $pay = $pStmt->fetch();

            if (!$pay) {
                throw new RuntimeException('Payment record not found.', 404);
            }
            if ($pay['status'] !== 'succeeded') {
                throw new DomainException("Only verified payments can be refunded (current status: '{$pay['status']}').", 422);
            }

            $finalNote = trim($note) !== '' ? substr(trim($note), 0, 255) : 'Demo payment marked as refunded by Super Admin.';
            $upd = $pdo->prepare(
                "UPDATE payments
                 SET status = 'refunded',
                     verified_by_user_id = :verifier_id,
                     verified_at = UTC_TIMESTAMP(),
                     verification_note = :vnote
                 WHERE id = :id AND status = 'succeeded'"
            );
            $upd->execute([
                ':verifier_id' => $verifierUserId,
                ':vnote' => $finalNote,
                ':id' => (int) $pay['id'],
            ]);

            $enrUpd = $pdo->prepare(
                "UPDATE enrollments
                 SET status = 'suspended'
                 WHERE payment_id = :pid AND status = 'active'"
            );
            $enrUpd->execute([':pid' => (int) $pay['id']]);

            $entUpd = $pdo->prepare(
                "UPDATE course_access_entitlements
                 SET entitlement_status = 'revoked',
                     revocation_reason = :reason
                 WHERE application_id = :app_id AND entitlement_status = 'active'"
            );
            $entUpd->execute([
                ':reason' => $finalNote,
                ':app_id' => (int) $pay['application_id'],
            ]);

            $appUpd = $pdo->prepare(
                "UPDATE applications
                 SET status = 'withdrawn',
                     review_note = :note
                 WHERE id = :id"
            );
            $appUpd->execute([
                ':note' => "Payment {$pay['transaction_ref']} refunded ({$finalNote}).",
                ':id' => (int) $pay['application_id'],
            ]);

            $verifierStmt = $pdo->prepare('SELECT email, role FROM users WHERE id = :id LIMIT 1');
            $verifierStmt->execute([':id' => $verifierUserId]);
            $verifierMeta = $verifierStmt->fetch() ?: [];

            $auditId = AuditLogModel::record(
                $pdo,
                'admin.payment_refunded',
                'warning',
                $verifierUserId,
                $verifierMeta['email'] ?? null,
                $verifierMeta['role'] ?? 'admin',
                'payment',
                $paymentPublicId,
                [
                    'transactionRef' => $pay['transaction_ref'],
                    'reason' => $finalNote,
                ]
            );

            $history = PaymentVerificationHistoryModel::listForPayment($pdo, (int) $pay['id']);

            NotificationModel::create(
                $pdo,
                (int) $pay['user_id'],
                'Payment Refunded: ' . $pay['course_title'],
                "Reference {$pay['transaction_ref']}: {$finalNote}. Enrolment and Smart Campus access have been suspended."
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_refund_payment');
            }
            return [
                'payment' => self::findByPublicId($pdo, $paymentPublicId),
                'verificationHistory' => $history,
            ];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_refund_payment');
            }
            throw $e;
        }
    }
}
