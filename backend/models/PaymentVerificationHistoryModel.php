<?php

declare(strict_types=1);

class PaymentVerificationHistoryModel
{
    private const ALLOWED_STATUSES = ['pending', 'succeeded', 'failed'];

    public static function formatRow(array $row): array
    {
        return [
            'id' => $row['public_id'],
            'paymentId' => $row['pay_public_id'] ?? '',
            'transactionRef' => $row['transaction_ref'] ?? '',
            'previousStatus' => $row['previous_status'] ?? null,
            'newStatus' => $row['new_status'],
            'actionByUserId' => $row['actor_public_id'] ?? null,
            'actionByName' => $row['actor_name'] ?? null,
            'actionByEmail' => $row['actor_email'] ?? null,
            'actionByRole' => $row['action_by_role'] ?? null,
            'actionAt' => gmdate('c', strtotime((string) $row['action_at']) ?: time()),
            'verificationNotes' => $row['verification_notes'] ?? '',
            'auditLogId' => $row['audit_log_id'] !== null ? (int) $row['audit_log_id'] : null,
            'auditReference' => $row['audit_reference'] ?? null,
            'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
        ];
    }

    /**
     * Append-only verification history record for payment status transitions.
     */
    public static function recordTransition(
        PDO $pdo,
        int $paymentId,
        ?string $previousStatus,
        string $newStatus,
        ?int $actorUserId = null,
        ?string $actorRole = null,
        ?string $notes = null,
        ?int $auditLogId = null,
        ?string $auditReference = null,
        ?string $actionAtSql = null
    ): array {
        if ($previousStatus !== null && !in_array($previousStatus, self::ALLOWED_STATUSES, true)) {
            throw new InvalidArgumentException('Invalid previous payment status for verification history.');
        }
        if (!in_array($newStatus, self::ALLOWED_STATUSES, true)) {
            throw new InvalidArgumentException('Invalid new payment status for verification history.');
        }

        $publicId = 'pvh-' . bin2hex(random_bytes(8));
        $cleanNote = $notes !== null && trim($notes) !== '' ? substr(trim($notes), 0, 255) : null;
        $cleanRole = $actorRole !== null && trim($actorRole) !== '' ? substr(trim($actorRole), 0, 32) : null;
        $cleanAuditRef = $auditReference !== null && trim($auditReference) !== ''
            ? substr(trim($auditReference), 0, 80)
            : ($auditLogId !== null ? ('AUDIT-' . $auditLogId) : null);
        $atExpr = $actionAtSql !== null ? ':action_at' : 'UTC_TIMESTAMP()';

        $sql = "INSERT INTO payment_verification_history (
                    public_id, payment_id, previous_status, new_status,
                    action_by_user_id, action_by_role, action_at,
                    verification_notes, audit_log_id, audit_reference
                ) VALUES (
                    :public_id, :payment_id, :previous_status, :new_status,
                    :action_by_user_id, :action_by_role, {$atExpr},
                    :verification_notes, :audit_log_id, :audit_reference
                )";

        $params = [
            ':public_id' => $publicId,
            ':payment_id' => $paymentId,
            ':previous_status' => $previousStatus,
            ':new_status' => $newStatus,
            ':action_by_user_id' => $actorUserId,
            ':action_by_role' => $cleanRole,
            ':verification_notes' => $cleanNote,
            ':audit_log_id' => $auditLogId,
            ':audit_reference' => $cleanAuditRef,
        ];
        if ($actionAtSql !== null) {
            $params[':action_at'] = $actionAtSql;
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $id = (int) $pdo->lastInsertId();

        $fetch = $pdo->prepare(
            'SELECT h.*, p.public_id AS pay_public_id, p.transaction_ref,
                    u.public_id AS actor_public_id, u.full_name AS actor_name, u.email AS actor_email
             FROM payment_verification_history h
             INNER JOIN payments p ON p.id = h.payment_id
             LEFT JOIN users u ON u.id = h.action_by_user_id
             WHERE h.id = :id
             LIMIT 1'
        );
        $fetch->execute([':id' => $id]);
        $row = $fetch->fetch();
        return $row ? self::formatRow($row) : [];
    }

    public static function listForPayment(PDO $pdo, int $paymentId): array
    {
        $stmt = $pdo->prepare(
            'SELECT h.*, p.public_id AS pay_public_id, p.transaction_ref,
                    u.public_id AS actor_public_id, u.full_name AS actor_name, u.email AS actor_email
             FROM payment_verification_history h
             INNER JOIN payments p ON p.id = h.payment_id
             LEFT JOIN users u ON u.id = h.action_by_user_id
             WHERE h.payment_id = :payment_id
             ORDER BY h.action_at ASC, h.id ASC'
        );
        $stmt->execute([':payment_id' => $paymentId]);
        return array_map([self::class, 'formatRow'], $stmt->fetchAll());
    }

    public static function listForPaymentPublicId(PDO $pdo, string $paymentPublicId): array
    {
        $stmt = $pdo->prepare(
            'SELECT h.*, p.public_id AS pay_public_id, p.transaction_ref,
                    u.public_id AS actor_public_id, u.full_name AS actor_name, u.email AS actor_email
             FROM payment_verification_history h
             INNER JOIN payments p ON p.id = h.payment_id
             LEFT JOIN users u ON u.id = h.action_by_user_id
             WHERE p.public_id = :public_id
             ORDER BY h.action_at ASC, h.id ASC'
        );
        $stmt->execute([':public_id' => $paymentPublicId]);
        return array_map([self::class, 'formatRow'], $stmt->fetchAll());
    }

    public static function listAllForAdmin(PDO $pdo, int $limit = 150): array
    {
        $safeLimit = max(1, min(300, $limit));
        $stmt = $pdo->query(
            "SELECT h.*, p.public_id AS pay_public_id, p.transaction_ref,
                    u.public_id AS actor_public_id, u.full_name AS actor_name, u.email AS actor_email
             FROM payment_verification_history h
             INNER JOIN payments p ON p.id = h.payment_id
             LEFT JOIN users u ON u.id = h.action_by_user_id
             ORDER BY h.action_at DESC, h.id DESC
             LIMIT {$safeLimit}"
        );
        return array_map([self::class, 'formatRow'], $stmt->fetchAll());
    }
}
