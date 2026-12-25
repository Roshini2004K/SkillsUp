<?php

declare(strict_types=1);

require_once __DIR__ . '/AuditLogModel.php';

class EntitlementModel
{
    public const ALLOWED_STATUSES = ['active', 'suspended', 'revoked', 'expired', 'completed'];

    public static function formatEntitlement(array $row): array
    {
        $override = $row['campus_access_override'] ?? null;
        $accessEndTs = !empty($row['access_end_at']) ? strtotime((string) $row['access_end_at'] . ' UTC') : null;
        $notExpired = ($accessEndTs === null || $accessEndTs >= time());

        if ($override !== null) {
            $effectiveUnlocked = (bool) $override;
        } else {
            $effectiveUnlocked = (($row['entitlement_status'] ?? '') === 'active')
                && (($row['enrollment_status'] ?? '') === 'active')
                && (($row['app_status'] ?? '') === 'enrolled')
                && (($row['pay_status'] ?? '') === 'succeeded')
                && $notExpired;
        }

        return [
            'id' => $row['public_id'],
            'enrollmentId' => $row['enrollment_public_id'] ?? '',
            'enrollmentNumber' => $row['enrollment_number'] ?? '',
            'enrollmentStatus' => $row['enrollment_status'] ?? '',
            'applicationId' => $row['app_public_id'] ?? '',
            'applicationRef' => $row['app_ref'] ?? '',
            'candidateId' => $row['student_public_id'] ?? '',
            'candidateName' => $row['student_name'] ?? '',
            'candidateEmail' => $row['student_email'] ?? '',
            'universityId' => $row['university_public_id'] ?? '',
            'universityName' => $row['university_name'] ?? '',
            'offeringId' => $row['offering_public_id'] ?? '',
            'offeringCode' => $row['offering_code'] ?? '',
            'intakeLabel' => $row['intake_label'] ?? '',
            'courseId' => $row['course_id'] !== null ? (int) $row['course_id'] : null,
            'courseSlug' => $row['course_slug'] ?? '',
            'courseTitle' => $row['course_title'] ?? '',
            'programmeType' => $row['programme_type'] ?? ($row['course_level'] ?? ''),
            'durationMonths' => isset($row['duration_months']) ? (int) $row['duration_months'] : null,
            'enrolledAt' => !empty($row['enrolled_at'])
                ? gmdate('c', strtotime((string) $row['enrolled_at']) ?: time())
                : gmdate('c', strtotime((string) $row['created_at']) ?: time()),
            'entitlementStatus' => $row['entitlement_status'],
            'accessStartAt' => gmdate('c', strtotime((string) $row['access_start_at'] . ' UTC') ?: time()),
            'accessEndAt' => !empty($row['access_end_at'])
                ? gmdate('c', strtotime((string) $row['access_end_at'] . ' UTC') ?: time())
                : null,
            'revocationReason' => $row['revocation_reason'] ?? null,
            'campusAccessOverride' => $override === null ? null : (bool) $override,
            'effectiveUnlocked' => $effectiveUnlocked,
            'grantedByName' => $row['granted_by_name'] ?? null,
            'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
            'updatedAt' => gmdate('c', strtotime((string) $row['updated_at']) ?: time()),
        ];
    }

    private static function baseSelectSql(): string
    {
        return 'SELECT cae.*,
                       e.public_id AS enrollment_public_id, e.enrollment_number,
                       e.status AS enrollment_status, e.campus_access_override, e.enrolled_at,
                       a.public_id AS app_public_id, a.reference_id AS app_ref, a.status AS app_status,
                       p.status AS pay_status,
                       u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                       un.public_id AS university_public_id, un.name AS university_name,
                       o.public_id AS offering_public_id, o.offering_code,
                       COALESCE(o.intake_label, a.intake_label) AS intake_label,
                       COALESCE(c.slug, e.course_slug, a.course_slug) AS course_slug,
                       COALESCE(c.title, e.course_title, a.course_title) AS course_title,
                       c.level AS course_level, c.duration_months,
                       pr.level_type AS programme_type,
                       gb.full_name AS granted_by_name
                FROM course_access_entitlements cae
                INNER JOIN enrollments e ON e.id = cae.enrollment_id
                INNER JOIN applications a ON a.id = cae.application_id
                INNER JOIN payments p ON p.id = e.payment_id
                INNER JOIN users u ON u.id = cae.user_id
                INNER JOIN universities un ON un.id = cae.university_id
                INNER JOIN university_programme_offerings o ON o.id = cae.offering_id
                LEFT JOIN courses c ON c.id = cae.course_id
                LEFT JOIN programmes pr ON pr.id = c.programme_id
                LEFT JOIN users gb ON gb.id = cae.granted_by_user_id';
    }

    /**
     * Grants one active entitlement for a verified enrolment.
     * Prevents duplicates on enrollment_id, application_id, and (user_id, offering_id).
     */
    public static function createForEnrollment(
        PDO $pdo,
        int $userId,
        int $applicationId,
        int $enrollmentId,
        int $universityId,
        int $offeringId,
        ?int $courseId,
        ?int $grantedByUserId,
        ?string $accessStartAtSql = null
    ): array {
        if ($userId <= 0 || $applicationId <= 0 || $enrollmentId <= 0 || $universityId <= 0 || $offeringId <= 0) {
            throw new RuntimeException('Cannot grant course access entitlement without complete enrolment and offering keys.');
        }

        $dupStmt = $pdo->prepare(
            'SELECT id FROM course_access_entitlements
             WHERE enrollment_id = :eid OR application_id = :aid OR (user_id = :uid AND offering_id = :oid)
             LIMIT 1 FOR UPDATE'
        );
        $dupStmt->execute([
            ':eid' => $enrollmentId,
            ':aid' => $applicationId,
            ':uid' => $userId,
            ':oid' => $offeringId,
        ]);
        if ($dupStmt->fetch()) {
            throw new RuntimeException('A course access entitlement already exists for this enrolment or offering.');
        }

        $publicId = 'ent-' . bin2hex(random_bytes(8));
        $startAtExpr = $accessStartAtSql !== null ? ':start_at' : 'UTC_TIMESTAMP()';

        $ins = $pdo->prepare(
            "INSERT INTO course_access_entitlements (
                public_id, user_id, application_id, enrollment_id,
                university_id, offering_id, course_id,
                entitlement_status, access_start_at, granted_by_user_id
             ) VALUES (
                :public_id, :user_id, :application_id, :enrollment_id,
                :university_id, :offering_id, :course_id,
                'active', {$startAtExpr}, :granted_by_user_id
             )"
        );
        $params = [
            ':public_id' => $publicId,
            ':user_id' => $userId,
            ':application_id' => $applicationId,
            ':enrollment_id' => $enrollmentId,
            ':university_id' => $universityId,
            ':offering_id' => $offeringId,
            ':course_id' => $courseId,
            ':granted_by_user_id' => $grantedByUserId,
        ];
        if ($accessStartAtSql !== null) {
            $params[':start_at'] = $accessStartAtSql;
        }
        $ins->execute($params);

        $id = (int) $pdo->lastInsertId();
        return self::findByDbId($pdo, $id) ?? [];
    }

    public static function findByDbId(PDO $pdo, int $id): ?array
    {
        $stmt = $pdo->prepare(self::baseSelectSql() . ' WHERE cae.id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch();
        return $row ? self::formatEntitlement($row) : null;
    }

    public static function findByPublicId(PDO $pdo, string $publicId, ?int $restrictUserId = null): ?array
    {
        $where = 'WHERE cae.public_id = :pid';
        $params = [':pid' => $publicId];
        if ($restrictUserId !== null) {
            $where .= ' AND cae.user_id = :uid';
            $params[':uid'] = $restrictUserId;
        }
        $stmt = $pdo->prepare(self::baseSelectSql() . " {$where} LIMIT 1");
        $stmt->execute($params);
        $row = $stmt->fetch();
        return $row ? self::formatEntitlement($row) : null;
    }

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            self::baseSelectSql() . ' WHERE cae.user_id = :user_id ORDER BY cae.access_start_at DESC, cae.id DESC'
        );
        $stmt->execute([':user_id' => $userId]);
        return array_map([self::class, 'formatEntitlement'], $stmt->fetchAll());
    }

    public static function listAllForAdmin(PDO $pdo, array $filters = [], int $limit = 150): array
    {
        $safeLimit = max(1, min(300, $limit));
        $conditions = [];
        $params = [];

        if (!empty($filters['status']) && in_array($filters['status'], self::ALLOWED_STATUSES, true)) {
            $conditions[] = 'cae.entitlement_status = :status';
            $params[':status'] = $filters['status'];
        }
        if (!empty($filters['universityId'])) {
            $conditions[] = 'un.public_id = :univ_pid';
            $params[':univ_pid'] = $filters['universityId'];
        }

        $whereSql = empty($conditions) ? '' : ('WHERE ' . implode(' AND ', $conditions));
        $stmt = $pdo->prepare(
            self::baseSelectSql() . " {$whereSql} ORDER BY cae.created_at DESC, cae.id DESC LIMIT {$safeLimit}"
        );
        $stmt->execute($params);
        return array_map([self::class, 'formatEntitlement'], $stmt->fetchAll());
    }

    public static function updateStatus(
        PDO $pdo,
        string $publicId,
        string $status,
        ?string $reason,
        ?string $accessEndAtSql,
        int $actorUserId
    ): array {
        if (!in_array($status, self::ALLOWED_STATUSES, true)) {
            throw new RuntimeException('Invalid entitlement status.', 422);
        }

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_entitlement_status');
        }
        try {
            $stmt = $pdo->prepare('SELECT * FROM course_access_entitlements WHERE public_id = :pid LIMIT 1 FOR UPDATE');
            $stmt->execute([':pid' => $publicId]);
            $row = $stmt->fetch();
            if (!$row) {
                throw new RuntimeException('Course access entitlement not found.', 404);
            }

            $cleanReason = $reason !== null && trim($reason) !== '' ? substr(trim($reason), 0, 255) : null;
            if (in_array($status, ['suspended', 'revoked'], true) && $cleanReason === null) {
                throw new RuntimeException('A reason is required when suspending or revoking course access.', 422);
            }

            $upd = $pdo->prepare(
                'UPDATE course_access_entitlements
                 SET entitlement_status = :status,
                     revocation_reason = :reason,
                     access_end_at = :end_at
                 WHERE id = :id'
            );
            $upd->execute([
                ':status' => $status,
                ':reason' => $cleanReason,
                ':end_at' => $accessEndAtSql,
                ':id' => (int) $row['id'],
            ]);

            AuditLogModel::record(
                $pdo,
                'admin.entitlement_updated',
                'success',
                $actorUserId,
                null,
                'admin',
                'course_access_entitlement',
                $publicId,
                [
                    'previousStatus' => $row['entitlement_status'],
                    'newStatus' => $status,
                    'reason' => $cleanReason,
                ]
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_entitlement_status');
            }
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_entitlement_status');
            }
            throw $e;
        }

        return self::findByPublicId($pdo, $publicId) ?? [];
    }

    /**
     * Authoritative course access check combining entitlement status, verified payment,
     * active enrolment, and optional Super Admin campus_access_override.
     */
    public static function isUserCourseUnlocked(PDO $pdo, int $userId, string $courseSlug): bool
    {
        $stmt = $pdo->prepare(
            "SELECT e.campus_access_override, e.status AS enrollment_status,
                    a.status AS app_status, p.status AS pay_status,
                    cae.entitlement_status, cae.access_start_at, cae.access_end_at
             FROM enrollments e
             INNER JOIN applications a ON a.id = e.application_id
             LEFT JOIN payments p ON p.id = e.payment_id
             LEFT JOIN course_access_entitlements cae ON cae.enrollment_id = e.id
             WHERE e.user_id = :uid
               AND e.course_slug = :slug
             ORDER BY e.id DESC"
        );
        $stmt->execute([
            ':uid' => $userId,
            ':slug' => $courseSlug,
        ]);

        foreach ($stmt->fetchAll() as $row) {
            if ($row['campus_access_override'] !== null) {
                if ((bool) $row['campus_access_override']) {
                    return true;
                }
                continue;
            }

            $validStatus = ($row['enrollment_status'] === 'active')
                && ($row['app_status'] === 'enrolled')
                && ($row['pay_status'] === 'succeeded')
                && ($row['entitlement_status'] === 'active');

            if (!$validStatus) {
                continue;
            }

            $startTs = !empty($row['access_start_at']) ? strtotime((string) $row['access_start_at'] . ' UTC') : null;
            $endTs = !empty($row['access_end_at']) ? strtotime((string) $row['access_end_at'] . ' UTC') : null;
            $now = time();

            if (($startTs === null || $startTs <= $now) && ($endTs === null || $endTs >= $now)) {
                return true;
            }
        }

        return false;
    }
}
