<?php

declare(strict_types=1);

require_once __DIR__ . '/EntitlementModel.php';

class EnrollmentModel
{
    public static function formatEnrollment(array $row, bool $includeFinancials = true): array
    {
        $override = $row['campus_access_override'];
        $unlocked = false;
        if ($override !== null) {
            $unlocked = (bool) $override;
        } else {
            $entStatus = $row['entitlement_status'] ?? null;
            $accessEndTs = !empty($row['access_end_at']) ? strtotime((string) $row['access_end_at'] . ' UTC') : null;
            $notExpired = ($accessEndTs === null || $accessEndTs >= time());
            $entitlementOk = ($entStatus === null) || ($entStatus === 'active' && $notExpired);

            $unlocked = ($row['status'] === 'active')
                && (($row['app_status'] ?? '') === 'enrolled')
                && (($row['pay_status'] ?? '') === 'succeeded')
                && $entitlementOk;
        }

        $formatted = [
            'id' => $row['public_id'],
            'enrollmentNumber' => $row['enrollment_number'],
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
            'programmeName' => $row['programme_name'] ?? '',
            'status' => $row['status'],
            'entitlementStatus' => $row['entitlement_status'] ?? null,
            'enrolledAt' => gmdate('c', strtotime((string) $row['enrolled_at']) ?: time()),
            'campusAccessOverride' => $override === null ? null : (bool) $override,
            'unlocked' => $unlocked,
        ];

        if ($includeFinancials) {
            $formatted['paymentId'] = $row['pay_public_id'] ?? '';
            $formatted['transactionRef'] = $row['transaction_ref'] ?? '';
            $formatted['currency'] = $row['currency'] ?? '';
            $formatted['amountPaid'] = isset($row['amount_paid']) ? (float) $row['amount_paid'] : null;
            $formatted['verifiedAt'] = !empty($row['verified_at'])
                ? gmdate('c', strtotime((string) $row['verified_at']) ?: time())
                : null;
        }

        return $formatted;
    }

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            'SELECT e.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                    a.public_id AS app_public_id, a.reference_id AS app_ref, a.status AS app_status,
                    p.public_id AS pay_public_id, p.transaction_ref, p.currency, p.amount_paid,
                    p.status AS pay_status, p.verified_at,
                    o.public_id AS offering_public_id, o.offering_code,
                    COALESCE(o.intake_label, a.intake_label) AS intake_label,
                    pr.name AS programme_name,
                    un.public_id AS university_public_id,
                    COALESCE(un.name, c.university) AS university_name,
                    cae.entitlement_status, cae.access_end_at
             FROM enrollments e
             INNER JOIN users u ON u.id = e.user_id
             INNER JOIN applications a ON a.id = e.application_id
             LEFT JOIN payments p ON p.id = e.payment_id
             LEFT JOIN courses c ON c.id = COALESCE(e.course_id, a.course_id)
             LEFT JOIN university_programme_offerings o ON o.id = COALESCE(e.offering_id, a.offering_id)
             LEFT JOIN programmes pr ON pr.id = COALESCE(o.programme_id, c.programme_id)
             LEFT JOIN universities un ON un.id = COALESCE(e.university_id, o.university_id, c.university_id)
             LEFT JOIN course_access_entitlements cae ON cae.enrollment_id = e.id
             WHERE e.user_id = :user_id
             ORDER BY e.enrolled_at DESC, e.id DESC'
        );
        $stmt->execute([':user_id' => $userId]);
        return array_map([self::class, 'formatEnrollment'], $stmt->fetchAll());
    }

    public static function listAllForAdmin(PDO $pdo, bool $includeFinancials = true): array
    {
        $paymentCols = $includeFinancials
            ? 'p.public_id AS pay_public_id, p.transaction_ref, p.currency, p.amount_paid, p.status AS pay_status, p.verified_at,'
            : 'p.status AS pay_status,';

        $stmt = $pdo->query(
            "SELECT e.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                    a.public_id AS app_public_id, a.reference_id AS app_ref, a.status AS app_status,
                    {$paymentCols}
                    o.public_id AS offering_public_id, o.offering_code,
                    COALESCE(o.intake_label, a.intake_label) AS intake_label,
                    un.public_id AS university_public_id,
                    COALESCE(un.name, c.university) AS university_name,
                    cae.entitlement_status, cae.access_end_at
             FROM enrollments e
             INNER JOIN users u ON u.id = e.user_id
             INNER JOIN applications a ON a.id = e.application_id
             INNER JOIN payments p ON p.id = e.payment_id
             LEFT JOIN courses c ON c.id = COALESCE(e.course_id, a.course_id)
             LEFT JOIN university_programme_offerings o ON o.id = COALESCE(e.offering_id, a.offering_id)
             LEFT JOIN universities un ON un.id = COALESCE(e.university_id, o.university_id, c.university_id)
             LEFT JOIN course_access_entitlements cae ON cae.enrollment_id = e.id
             WHERE a.status = 'enrolled' AND p.status = 'succeeded'
             ORDER BY e.enrolled_at DESC, e.id DESC"
        );
        return array_map(
            static fn(array $row): array => self::formatEnrollment($row, $includeFinancials),
            $stmt->fetchAll()
        );
    }

    /**
     * Institution-scoped confirmed enrolments ONLY, with zero financial/payment columns selected.
     */
    public static function listConfirmedForInstitution(
        PDO $pdo,
        int $universityId,
        ?string $offeringPublicId = null,
        array $filters = []
    ): array {
        $params = [
            ':univ_id' => $universityId,
            ':univ_id_check' => $universityId,
        ];
        $extraWhere = '';
        if ($offeringPublicId !== null && $offeringPublicId !== '' && $offeringPublicId !== 'all') {
            $extraWhere .= ' AND o.public_id = :off_pid';
            $params[':off_pid'] = $offeringPublicId;
        }
        if (!empty($filters['courseSlug']) && $filters['courseSlug'] !== 'all') {
            $extraWhere .= ' AND e.course_slug = :course_slug';
            $params[':course_slug'] = strtolower(trim((string) $filters['courseSlug']));
        }
        if (!empty($filters['intakeLabel']) && $filters['intakeLabel'] !== 'all') {
            $extraWhere .= ' AND COALESCE(o.intake_label, a.intake_label) = :intake_label';
            $params[':intake_label'] = trim((string) $filters['intakeLabel']);
        }
        if (!empty($filters['q'])) {
            $term = '%' . trim((string) $filters['q']) . '%';
            $extraWhere .= ' AND (u.full_name LIKE :q1 OR u.public_id LIKE :q2 OR e.enrollment_number LIKE :q3 OR a.reference_id LIKE :q4 OR e.course_title LIKE :q5)';
            $params[':q1'] = $term;
            $params[':q2'] = $term;
            $params[':q3'] = $term;
            $params[':q4'] = $term;
            $params[':q5'] = $term;
        }

        $stmt = $pdo->prepare(
            "SELECT e.public_id, e.enrollment_number, e.course_slug, e.course_title,
                    e.status, e.enrolled_at, e.campus_access_override,
                    u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                    u.country_code AS student_country, u.city AS student_city,
                    u.highest_qualification AS student_qualification, u.graduation_year AS student_graduation_year,
                    a.public_id AS app_public_id, a.reference_id AS app_ref, a.status AS app_status,
                    o.public_id AS offering_public_id, o.offering_code,
                    COALESCE(o.intake_label, a.intake_label) AS intake_label,
                    o.study_mode,
                    pr.name AS programme_name, pr.level_type AS programme_type,
                    un.public_id AS university_public_id, un.name AS university_name,
                    cae.entitlement_status, cae.access_start_at, cae.access_end_at
             FROM enrollments e
             INNER JOIN users u ON u.id = e.user_id
             INNER JOIN applications a ON a.id = e.application_id
             INNER JOIN payments p ON p.id = e.payment_id
             INNER JOIN university_programme_offerings o ON o.id = COALESCE(e.offering_id, a.offering_id)
             INNER JOIN programmes pr ON pr.id = o.programme_id
             INNER JOIN universities un ON un.id = o.university_id
             LEFT JOIN course_access_entitlements cae ON cae.enrollment_id = e.id
             WHERE un.id = :univ_id
               AND COALESCE(e.university_id, o.university_id) = :univ_id_check
               AND e.status = 'active'
               AND a.status = 'enrolled'
               AND p.status = 'succeeded'
               {$extraWhere}
             ORDER BY e.enrolled_at DESC, e.id DESC"
        );
        $stmt->execute($params);

        return array_map(static function (array $row): array {
            return [
                'id' => $row['public_id'],
                'enrollmentNumber' => $row['enrollment_number'],
                'candidateId' => $row['student_public_id'],
                'candidateName' => $row['student_name'],
                'candidateEmail' => $row['student_email'],
                'candidateCountry' => $row['student_country'] ?? '',
                'candidateCity' => $row['student_city'] ?? '',
                'candidateQualification' => $row['student_qualification'] ?? '',
                'candidateGraduationYear' => $row['student_graduation_year'] ?? '',
                'applicationId' => $row['app_public_id'],
                'applicationRef' => $row['app_ref'],
                'universityId' => $row['university_public_id'],
                'universityName' => $row['university_name'],
                'programmeName' => $row['programme_name'] ?? '',
                'programmeType' => $row['programme_type'] ?? '',
                'offeringId' => $row['offering_public_id'],
                'offeringCode' => $row['offering_code'],
                'intakeLabel' => $row['intake_label'] ?? '',
                'studyMode' => $row['study_mode'] ?? 'online',
                'courseSlug' => $row['course_slug'],
                'courseTitle' => $row['course_title'],
                'status' => $row['status'],
                'entitlementStatus' => $row['entitlement_status'] ?? null,
                'enrolledAt' => gmdate('c', strtotime((string) $row['enrolled_at']) ?: time()),
            ];
        }, $stmt->fetchAll());
    }

    public static function isCourseUnlocked(PDO $pdo, int $userId, string $courseSlug): bool
    {
        return EntitlementModel::isUserCourseUnlocked($pdo, $userId, $courseSlug);
    }
}
