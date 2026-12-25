<?php

declare(strict_types=1);

require_once __DIR__ . '/AuditLogModel.php';

class ReceiptModel
{
    public const ALLOWED_STATUSES = ['issued', 'adjusted', 'refunded', 'voided'];

    public static function formatReceipt(array $row): array
    {
        $snapshot = null;
        if (!empty($row['snapshot_json'])) {
            $decoded = json_decode((string) $row['snapshot_json'], true);
            if (is_array($decoded)) {
                $snapshot = $decoded;
            }
        }

        return [
            'id' => $row['public_id'],
            'receiptNumber' => $row['receipt_number'],
            'paymentId' => $row['pay_public_id'] ?? '',
            'paymentStatus' => $row['pay_status'] ?? 'succeeded',
            'transactionRef' => $row['transaction_ref'],
            'paymentMethod' => $row['payment_method'],
            'amountPaid' => (float) $row['amount_paid'],
            'currency' => $row['currency'],
            'paymentVerifiedAt' => gmdate('c', strtotime((string) $row['payment_verified_at']) ?: time()),
            'receiptStatus' => $row['receipt_status'],
            'adjustmentNote' => $row['adjustment_note'] ?? null,
            'adjustedAt' => !empty($row['adjusted_at'])
                ? gmdate('c', strtotime((string) $row['adjusted_at']) ?: time())
                : null,
            'candidateId' => $row['student_public_id'] ?? '',
            'candidateName' => $row['student_name'] ?? '',
            'candidateEmail' => $row['student_email'] ?? '',
            'applicationId' => $row['app_public_id'] ?? '',
            'applicationRef' => $row['app_ref'] ?? '',
            'universityId' => $row['university_public_id'] ?? '',
            'universityName' => $row['university_name'] ?? '',
            'universityCountry' => $row['university_country'] ?? '',
            'offeringId' => $row['offering_public_id'] ?? '',
            'offeringCode' => $row['offering_code'] ?? '',
            'programmeName' => $row['programme_name'] ?? '',
            'intakeLabel' => $row['intake_label'] ?? '',
            'courseId' => $row['course_id'] !== null ? (int) $row['course_id'] : null,
            'courseSlug' => $row['course_slug'] ?? '',
            'courseTitle' => $row['course_title'] ?? '',
            'issuedByName' => $row['issued_by_name'] ?? null,
            'adjustedByName' => $row['adjusted_by_name'] ?? null,
            'snapshot' => $snapshot,
            'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
            'updatedAt' => gmdate('c', strtotime((string) $row['updated_at']) ?: time()),
        ];
    }

    private static function baseSelectSql(): string
    {
        return 'SELECT r.*,
                       p.public_id AS pay_public_id, p.status AS pay_status,
                       u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                       a.public_id AS app_public_id, a.reference_id AS app_ref,
                       un.public_id AS university_public_id, un.name AS university_name, un.country AS university_country,
                       o.public_id AS offering_public_id, o.offering_code,
                       pr.name AS programme_name,
                       COALESCE(o.intake_label, a.intake_label) AS intake_label,
                       COALESCE(c.slug, p.course_slug, a.course_slug) AS course_slug,
                       COALESCE(c.title, p.course_title, a.course_title) AS course_title,
                       ib.full_name AS issued_by_name,
                       ab.full_name AS adjusted_by_name
                FROM payment_receipts r
                INNER JOIN payments p ON p.id = r.payment_id
                INNER JOIN users u ON u.id = r.user_id
                INNER JOIN applications a ON a.id = r.application_id
                INNER JOIN universities un ON un.id = r.university_id
                INNER JOIN university_programme_offerings o ON o.id = r.offering_id
                LEFT JOIN courses c ON c.id = r.course_id
                LEFT JOIN programmes pr ON pr.id = COALESCE(o.programme_id, c.programme_id)
                LEFT JOIN users ib ON ib.id = r.issued_by_user_id
                LEFT JOIN users ab ON ab.id = r.adjusted_by_user_id';
    }

    /**
     * Generates exactly one official payment receipt for an already-verified successful payment.
     * Must be executed inside an open DB transaction.
     */
    public static function createForVerifiedPayment(
        PDO $pdo,
        array $paymentRow,
        int $issuedByUserId,
        array $snapshotContext = []
    ): array {
        if (($paymentRow['status'] ?? '') !== 'succeeded') {
            throw new RuntimeException('Official receipts can only be issued for verified successful payments.');
        }

        $paymentId = (int) ($paymentRow['id'] ?? 0);
        $userId = (int) ($paymentRow['user_id'] ?? 0);
        $applicationId = (int) ($paymentRow['application_id'] ?? 0);
        $universityId = (int) ($paymentRow['university_id'] ?? 0);
        $offeringId = (int) ($paymentRow['offering_id'] ?? 0);
        $courseId = !empty($paymentRow['course_id']) ? (int) $paymentRow['course_id'] : null;
        $amountPaid = (float) ($paymentRow['amount_paid'] ?? 0);

        if ($paymentId <= 0 || $userId <= 0 || $applicationId <= 0 || $universityId <= 0 || $offeringId <= 0) {
            throw new RuntimeException('Payment is missing validated application, institution, or offering linkage.');
        }
        if ($amountPaid <= 0) {
            throw new RuntimeException('Payment amount must be greater than zero to issue a receipt.');
        }

        // Prevent duplicate receipts cleanly
        $dupStmt = $pdo->prepare('SELECT id FROM payment_receipts WHERE payment_id = :pid LIMIT 1 FOR UPDATE');
        $dupStmt->execute([':pid' => $paymentId]);
        if ($dupStmt->fetch()) {
            throw new RuntimeException('An official receipt already exists for this payment.');
        }

        $verifiedAt = (string) ($paymentRow['verified_at'] ?? $paymentRow['paid_at'] ?? gmdate('Y-m-d H:i:s'));
        $verifiedTs = strtotime($verifiedAt) ?: time();
        $receiptNumber = sprintf('RCPT-%s-%06d', gmdate('Ymd', $verifiedTs), $paymentId);
        $publicId = 'rcpt-' . bin2hex(random_bytes(8));

        $snapshot = array_merge([
            'receiptNumber' => $receiptNumber,
            'transactionRef' => (string) $paymentRow['transaction_ref'],
            'paymentMethod' => (string) $paymentRow['method'],
            'amountPaid' => $amountPaid,
            'currency' => (string) $paymentRow['currency'],
            'courseSlug' => (string) ($paymentRow['course_slug'] ?? ''),
            'courseTitle' => (string) ($paymentRow['course_title'] ?? ''),
            'verifiedAt' => gmdate('c', $verifiedTs),
        ], $snapshotContext);

        $ins = $pdo->prepare(
            'INSERT INTO payment_receipts (
                public_id, receipt_number, payment_id, user_id, application_id,
                university_id, offering_id, course_id, amount_paid, currency,
                payment_verified_at, transaction_ref, payment_method,
                receipt_status, issued_by_user_id, snapshot_json
             ) VALUES (
                :public_id, :receipt_number, :payment_id, :user_id, :application_id,
                :university_id, :offering_id, :course_id, :amount_paid, :currency,
                :payment_verified_at, :transaction_ref, :payment_method,
                :receipt_status, :issued_by_user_id, :snapshot_json
             )'
        );

        $ins->execute([
            ':public_id' => $publicId,
            ':receipt_number' => $receiptNumber,
            ':payment_id' => $paymentId,
            ':user_id' => $userId,
            ':application_id' => $applicationId,
            ':university_id' => $universityId,
            ':offering_id' => $offeringId,
            ':course_id' => $courseId,
            ':amount_paid' => number_format($amountPaid, 2, '.', ''),
            ':currency' => (string) $paymentRow['currency'],
            ':payment_verified_at' => $verifiedAt,
            ':transaction_ref' => (string) $paymentRow['transaction_ref'],
            ':payment_method' => (string) $paymentRow['method'],
            ':receipt_status' => 'issued',
            ':issued_by_user_id' => $issuedByUserId,
            ':snapshot_json' => json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
        ]);

        $newId = (int) $pdo->lastInsertId();
        return self::findByDbId($pdo, $newId) ?? [];
    }

    public static function listAdjustmentsForReceiptDbId(PDO $pdo, int $receiptDbId): array
    {
        $stmt = $pdo->prepare(
            'SELECT ra.*, u.full_name AS actor_name
             FROM receipt_adjustments ra
             LEFT JOIN users u ON u.id = ra.actor_user_id
             WHERE ra.receipt_id = :rid
             ORDER BY ra.id ASC'
        );
        $stmt->execute([':rid' => $receiptDbId]);
        return array_map(static fn(array $r): array => [
            'id' => $r['public_id'],
            'previousStatus' => $r['previous_status'],
            'newStatus' => $r['new_status'],
            'adjustmentType' => $r['adjustment_type'],
            'reason' => $r['reason'],
            'actorName' => $r['actor_name'] ?? 'Super Admin',
            'createdAt' => gmdate('c', strtotime((string) $r['created_at']) ?: time()),
        ], $stmt->fetchAll());
    }

    public static function findByDbId(PDO $pdo, int $id): ?array
    {
        $stmt = $pdo->prepare(self::baseSelectSql() . ' WHERE r.id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        $formatted = self::formatReceipt($row);
        $formatted['adjustments'] = self::listAdjustmentsForReceiptDbId($pdo, (int) $row['id']);
        return $formatted;
    }

    public static function findByPublicId(PDO $pdo, string $publicId, ?int $restrictUserId = null): ?array
    {
        $where = 'WHERE r.public_id = :public_id';
        $params = [':public_id' => $publicId];
        if ($restrictUserId !== null) {
            $where .= ' AND r.user_id = :user_id';
            $params[':user_id'] = $restrictUserId;
        }
        $stmt = $pdo->prepare(self::baseSelectSql() . " {$where} LIMIT 1");
        $stmt->execute($params);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        $formatted = self::formatReceipt($row);
        $formatted['adjustments'] = self::listAdjustmentsForReceiptDbId($pdo, (int) $row['id']);
        return $formatted;
    }

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            self::baseSelectSql() . ' WHERE r.user_id = :user_id ORDER BY r.payment_verified_at DESC, r.id DESC'
        );
        $stmt->execute([':user_id' => $userId]);
        return array_map([self::class, 'formatReceipt'], $stmt->fetchAll());
    }

    public static function listAllForAdmin(PDO $pdo, array $filters = [], int $limit = 150): array
    {
        $safeLimit = max(1, min(300, $limit));
        $conditions = [];
        $params = [];

        if (!empty($filters['status']) && in_array($filters['status'], self::ALLOWED_STATUSES, true)) {
            $conditions[] = 'r.receipt_status = :status';
            $params[':status'] = $filters['status'];
        }
        if (!empty($filters['universityId'])) {
            $conditions[] = 'un.public_id = :univ_pid';
            $params[':univ_pid'] = $filters['universityId'];
        }

        $whereSql = empty($conditions) ? '' : ('WHERE ' . implode(' AND ', $conditions));
        $stmt = $pdo->prepare(
            self::baseSelectSql() . " {$whereSql} ORDER BY r.payment_verified_at DESC, r.id DESC LIMIT {$safeLimit}"
        );
        $stmt->execute($params);
        return array_map([self::class, 'formatReceipt'], $stmt->fetchAll());
    }

    /**
     * Records an immutable adjustment/void entry in receipt_adjustments while preserving
     * original verified payment snapshot, receipt number, amount, and transaction reference.
     */
    public static function updateAdjustmentStatus(
        PDO $pdo,
        string $publicId,
        string $newStatus,
        int $actorUserId,
        string $note,
        string $adjustmentType = 'administrative_adjustment',
        ?string $idempotencyKey = null
    ): array {
        if ($newStatus === 'refunded') {
            throw new RuntimeException(
                'Automated payment gateway refunds are not enabled yet. Use adjusted or voided after offline reconciliation.',
                422
            );
        }
        if (!in_array($newStatus, ['adjusted', 'voided'], true)) {
            throw new RuntimeException('Receipt status can only transition to adjusted or voided.', 422);
        }
        $cleanNote = trim($note);
        if (mb_strlen($cleanNote, 'UTF-8') < 5) {
            throw new RuntimeException('An adjustment reason of at least 5 characters is required.', 422);
        }
        $cleanType = in_array($adjustmentType, ['administrative_adjustment', 'metadata_correction', 'accounting_void'], true)
            ? $adjustmentType
            : 'administrative_adjustment';
        $cleanKey = ($idempotencyKey !== null && trim($idempotencyKey) !== '')
            ? substr(trim($idempotencyKey), 0, 80)
            : null;

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_receipt_adjust');
        }
        try {
            $stmt = $pdo->prepare('SELECT * FROM payment_receipts WHERE public_id = :pid LIMIT 1 FOR UPDATE');
            $stmt->execute([':pid' => $publicId]);
            $row = $stmt->fetch();
            if (!$row) {
                throw new RuntimeException('Official receipt not found.', 404);
            }

            $prevStatus = (string) $row['receipt_status'];
            if ($prevStatus === 'voided') {
                throw new RuntimeException('Voided receipts are final and cannot be adjusted again.', 409);
            }

            if ($cleanKey !== null) {
                $dupStmt = $pdo->prepare(
                    'SELECT id FROM receipt_adjustments WHERE receipt_id = :rid AND idempotency_key = :ikey LIMIT 1'
                );
                $dupStmt->execute([':rid' => (int) $row['id'], ':ikey' => $cleanKey]);
                if ($dupStmt->fetch()) {
                    throw new RuntimeException('Duplicate receipt adjustment request prevented.', 409);
                }
            } elseif ($prevStatus === $newStatus) {
                throw new RuntimeException("Receipt is already marked as {$newStatus}. Provide a unique idempotency key for a follow-up adjustment.", 409);
            }

            $adjPublicId = 'radj-' . bin2hex(random_bytes(6));
            $insAdj = $pdo->prepare(
                'INSERT INTO receipt_adjustments (
                    public_id, receipt_id, payment_id, previous_status, new_status,
                    adjustment_type, reason, idempotency_key, actor_user_id
                 ) VALUES (
                    :public_id, :receipt_id, :payment_id, :prev_status, :new_status,
                    :adj_type, :reason, :ikey, :actor
                 )'
            );
            $insAdj->execute([
                ':public_id' => $adjPublicId,
                ':receipt_id' => (int) $row['id'],
                ':payment_id' => (int) $row['payment_id'],
                ':prev_status' => $prevStatus,
                ':new_status' => $newStatus,
                ':adj_type' => $cleanType,
                ':reason' => mb_substr($cleanNote, 0, 500, 'UTF-8'),
                ':ikey' => $cleanKey,
                ':actor' => $actorUserId,
            ]);

            $upd = $pdo->prepare(
                'UPDATE payment_receipts
                 SET receipt_status = :status,
                     adjustment_note = :note,
                     adjusted_at = UTC_TIMESTAMP(),
                     adjusted_by_user_id = :actor
                 WHERE id = :id'
            );
            $upd->execute([
                ':status' => $newStatus,
                ':note' => mb_substr($cleanNote, 0, 255, 'UTF-8'),
                ':actor' => $actorUserId,
                ':id' => (int) $row['id'],
            ]);

            AuditLogModel::record(
                $pdo,
                'admin.receipt_status_updated',
                'warning',
                $actorUserId,
                null,
                'admin',
                'payment_receipt',
                (string) $row['receipt_number'],
                [
                    'adjustmentId' => $adjPublicId,
                    'previousStatus' => $prevStatus,
                    'newStatus' => $newStatus,
                    'adjustmentType' => $cleanType,
                    'note' => mb_substr($cleanNote, 0, 255, 'UTF-8'),
                ]
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_receipt_adjust');
            }
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_receipt_adjust');
            }
            throw $e;
        }

        return self::findByPublicId($pdo, $publicId) ?? [];
    }

    public static function renderPrintableHtml(array $r): string
    {
        $e = static fn($v): string => htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
        $payStatusRaw = strtolower((string) ($r['paymentStatus'] ?? 'succeeded'));
        $payStatusLabel = $payStatusRaw === 'succeeded' ? 'VERIFIED / SUCCEEDED' : strtoupper($payStatusRaw);
        $programmeLabel = trim((string) ($r['programmeName'] ?? ''));
        $intakeLabel = trim((string) ($r['intakeLabel'] ?? ''));
        $courseOfferingLabel = trim((string) ($r['courseTitle'] ?? ''))
            . (!empty($r['offeringCode']) ? ' (' . $r['offeringCode'] . ')' : '');

        return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Receipt ' . $e($r['receiptNumber']) . '</title>'
            . '<style>body{font-family:Arial,sans-serif;max-width:720px;margin:32px auto;color:#111;line-height:1.5}'
            . '.box{border:1px solid #d1d5db;border-radius:8px;padding:24px}h1{margin:0 0 4px;font-size:20px}'
            . 'table{width:100%;border-collapse:collapse;margin-top:16px}td{padding:8px 0;border-bottom:1px solid #eee}'
            . 'td:first-child{color:#4b5563;width:38%}td:last-child{font-weight:600}</style></head><body><div class="box">'
            . '<h1>SkillsPath Official Payment Receipt</h1>'
            . '<div>Receipt #: <strong>' . $e($r['receiptNumber']) . '</strong> &middot; Receipt Status: ' . $e(strtoupper((string) $r['receiptStatus'])) . '</div>'
            . '<table>'
            . '<tr><td>Candidate</td><td>' . $e($r['candidateName']) . ' (' . $e($r['candidateEmail']) . ')</td></tr>'
            . '<tr><td>Application Reference</td><td>' . $e($r['applicationRef']) . '</td></tr>'
            . '<tr><td>Institution</td><td>' . $e($r['universityName']) . '</td></tr>'
            . ($programmeLabel !== '' ? '<tr><td>Programme</td><td>' . $e($programmeLabel) . '</td></tr>' : '')
            . '<tr><td>Course &amp; Offering</td><td>' . $e($courseOfferingLabel) . '</td></tr>'
            . ($intakeLabel !== '' ? '<tr><td>Intake</td><td>' . $e($intakeLabel) . '</td></tr>' : '')
            . '<tr><td>Amount Paid</td><td>' . $e($r['currency']) . ' ' . $e(number_format((float) $r['amountPaid'], 2)) . '</td></tr>'
            . '<tr><td>Payment Status</td><td>' . $e($payStatusLabel) . '</td></tr>'
            . '<tr><td>Payment Method</td><td>' . $e($r['paymentMethod']) . '</td></tr>'
            . '<tr><td>Transaction Reference</td><td>' . $e($r['transactionRef']) . '</td></tr>'
            . '<tr><td>Verified Date (UTC)</td><td>' . $e($r['paymentVerifiedAt']) . '</td></tr>'
            . '</table>'
            . (!empty($r['adjustments']) ? (
                '<h2 style="font-size:15px;margin:20px 0 6px;color:#374151">Official Adjustment History</h2><table>'
                . implode('', array_map(static fn(array $a): string =>
                    '<tr><td>' . $e(strtoupper((string) $a['newStatus'])) . ' (' . $e($a['createdAt']) . ')</td>'
                    . '<td>' . $e($a['reason']) . ' — ' . $e($a['actorName']) . '</td></tr>',
                    $r['adjustments']
                ))
                . '</table>'
            ) : '')
            . '</div></body></html>';
    }
}
