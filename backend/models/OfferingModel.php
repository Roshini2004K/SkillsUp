<?php

declare(strict_types=1);

class OfferingModel
{
    public static function formatOffering(array $row): array
    {
        return [
            'id' => $row['public_id'],
            'dbId' => (int) $row['id'],
            'offeringCode' => $row['offering_code'],
            'universityId' => $row['university_public_id'] ?? '',
            'universityName' => $row['university_name'] ?? '',
            'universityActive' => isset($row['university_active']) ? (bool) $row['university_active'] : true,
            'programmeId' => (int) $row['programme_id'],
            'programmeName' => $row['programme_name'] ?? '',
            'programmeType' => $row['programme_level_type'] ?? '',
            'courseId' => (int) $row['course_id'],
            'courseSlug' => $row['course_slug'] ?? '',
            'courseTitle' => $row['course_title'] ?? '',
            'durationMonths' => isset($row['duration_months']) ? (int) $row['duration_months'] : null,
            'intakeLabel' => $row['intake_label'],
            'studyMode' => $row['study_mode'],
            'currency' => $row['currency'],
            'feeAmount' => (float) $row['fee_amount'],
            'applicationStartDate' => $row['application_start_date'] ?? null,
            'applicationDeadline' => $row['application_deadline'] ?? null,
            'intakeStartDate' => $row['intake_start_date'] ?? null,
            'isActive' => (bool) $row['is_active'],
            'applicationCount' => (int) ($row['application_count'] ?? 0),
            'enrolledCount' => (int) ($row['enrolled_count'] ?? 0),
            'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
            'updatedAt' => gmdate('c', strtotime((string) $row['updated_at']) ?: time()),
        ];
    }

    public static function toApiResponse(array $offering): array
    {
        unset($offering['dbId']);
        return $offering;
    }

    public static function listAll(PDO $pdo, ?string $universityPublicId = null, string $statusFilter = 'all'): array
    {
        $sql = 'SELECT o.*,
                       u.public_id AS university_public_id,
                       u.name AS university_name,
                       u.is_active AS university_active,
                       p.name AS programme_name,
                       p.level_type AS programme_level_type,
                       c.slug AS course_slug,
                       c.title AS course_title,
                       c.duration_months,
                       COUNT(DISTINCT a.id) AS application_count,
                       COUNT(DISTINCT CASE WHEN a.status = "enrolled" THEN a.id END) AS enrolled_count
                FROM university_programme_offerings o
                INNER JOIN universities u ON u.id = o.university_id
                INNER JOIN programmes p ON p.id = o.programme_id
                INNER JOIN courses c ON c.id = o.course_id
                LEFT JOIN applications a ON a.offering_id = o.id';

        $where = [];
        $params = [];
        if ($universityPublicId !== null && $universityPublicId !== '' && $universityPublicId !== 'all') {
            $where[] = 'u.public_id = :univ_pid';
            $params[':univ_pid'] = $universityPublicId;
        }
        if ($statusFilter === 'active') {
            $where[] = 'o.is_active = 1';
        } elseif ($statusFilter === 'inactive') {
            $where[] = 'o.is_active = 0';
        }
        if (!empty($where)) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' GROUP BY o.id ORDER BY u.name ASC, c.title ASC, o.id DESC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return array_map([self::class, 'formatOffering'], $stmt->fetchAll());
    }

    public static function findByPublicId(PDO $pdo, string $publicId): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT o.*,
                    u.public_id AS university_public_id,
                    u.name AS university_name,
                    u.is_active AS university_active,
                    p.name AS programme_name,
                    p.level_type AS programme_level_type,
                    c.slug AS course_slug,
                    c.title AS course_title,
                    c.duration_months,
                    COUNT(DISTINCT a.id) AS application_count,
                    COUNT(DISTINCT CASE WHEN a.status = "enrolled" THEN a.id END) AS enrolled_count
             FROM university_programme_offerings o
             INNER JOIN universities u ON u.id = o.university_id
             INNER JOIN programmes p ON p.id = o.programme_id
             INNER JOIN courses c ON c.id = o.course_id
             LEFT JOIN applications a ON a.offering_id = o.id
             WHERE o.public_id = :pid
             GROUP BY o.id
             LIMIT 1'
        );
        $stmt->execute([':pid' => $publicId]);
        $row = $stmt->fetch();
        return $row ? self::formatOffering($row) : null;
    }

    public static function create(PDO $pdo, array $data): array
    {
        $univStmt = $pdo->prepare('SELECT id, name, is_active, partnership_status FROM universities WHERE public_id = :pid LIMIT 1');
        $univStmt->execute([':pid' => (string) ($data['universityId'] ?? '')]);
        $univ = $univStmt->fetch();
        if (!$univ) {
            throw new RuntimeException('Selected partner university not found.', 404);
        }
        if (empty($univ['is_active']) || !in_array($univ['partnership_status'] ?? '', ['active', 'provisional'], true)) {
            throw new DomainException('Cannot publish or create an offering for an inactive or paused institution.', 422);
        }

        $courseStmt = $pdo->prepare('SELECT id, programme_id, slug, title FROM courses WHERE slug = :slug LIMIT 1');
        $courseStmt->execute([':slug' => strtolower(trim((string) ($data['courseSlug'] ?? '')))]);
        $course = $courseStmt->fetch();
        if (!$course) {
            throw new RuntimeException('Selected programme/course not found.', 404);
        }

        $intakeLabel = trim((string) ($data['intakeLabel'] ?? ''));
        if ($intakeLabel === '') {
            throw new DomainException('Intake label is required (e.g. Spring 2027).', 422);
        }

        $dup = $pdo->prepare(
            'SELECT id FROM university_programme_offerings
             WHERE university_id = :uid AND course_id = :cid AND LOWER(intake_label) = LOWER(:intake)
             LIMIT 1'
        );
        $dup->execute([
            ':uid' => (int) $univ['id'],
            ':cid' => (int) $course['id'],
            ':intake' => $intakeLabel,
        ]);
        if ($dup->fetch()) {
            throw new DomainException('An offering for this university, programme, and intake already exists.', 409);
        }

        $studyMode = in_array($data['studyMode'] ?? 'Online', ['Online', 'Hybrid', 'Online & Hybrid'], true)
            ? $data['studyMode']
            : 'Online';
        $currency = in_array(strtoupper((string) ($data['currency'] ?? 'INR')), ['INR', 'USD', 'GBP', 'EUR', 'AED'], true)
            ? strtoupper((string) ($data['currency'] ?? 'INR'))
            : 'INR';
        $feeAmount = round((float) ($data['feeAmount'] ?? 0), 2);
        if ($feeAmount <= 0) {
            throw new DomainException('Offering fee amount must be greater than zero.', 422);
        }

        $publicId = 'off-' . bin2hex(random_bytes(6));
        $offeringCode = !empty($data['offeringCode'])
            ? strtoupper(trim((string) $data['offeringCode']))
            : ('OFF-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(2))));

        $codeDup = $pdo->prepare('SELECT id FROM university_programme_offerings WHERE offering_code = :code LIMIT 1');
        $codeDup->execute([':code' => $offeringCode]);
        if ($codeDup->fetch()) {
            $offeringCode .= '-' . strtoupper(bin2hex(random_bytes(2)));
        }

        $stmt = $pdo->prepare(
            'INSERT INTO university_programme_offerings (
                public_id, offering_code, university_id, programme_id, course_id,
                intake_label, study_mode, currency, fee_amount,
                application_start_date, application_deadline, intake_start_date, is_active
             ) VALUES (
                :public_id, :offering_code, :university_id, :programme_id, :course_id,
                :intake_label, :study_mode, :currency, :fee_amount,
                :app_start, :app_deadline, :intake_start, :is_active
             )'
        );
        $stmt->execute([
            ':public_id' => $publicId,
            ':offering_code' => $offeringCode,
            ':university_id' => (int) $univ['id'],
            ':programme_id' => (int) $course['programme_id'],
            ':course_id' => (int) $course['id'],
            ':intake_label' => $intakeLabel,
            ':study_mode' => $studyMode,
            ':currency' => $currency,
            ':fee_amount' => $feeAmount,
            ':app_start' => !empty($data['applicationStartDate']) ? $data['applicationStartDate'] : null,
            ':app_deadline' => !empty($data['applicationDeadline']) ? $data['applicationDeadline'] : null,
            ':intake_start' => !empty($data['intakeStartDate']) ? $data['intakeStartDate'] : null,
            ':is_active' => array_key_exists('isActive', $data) ? (!empty($data['isActive']) ? 1 : 0) : 1,
        ]);

        return self::findByPublicId($pdo, $publicId) ?? [];
    }

    public static function update(PDO $pdo, string $publicId, array $data): array
    {
        $existing = self::findByPublicId($pdo, $publicId);
        if (!$existing) {
            throw new RuntimeException('Programme offering not found.', 404);
        }

        $dbId = (int) $existing['dbId'];
        $intakeLabel = array_key_exists('intakeLabel', $data)
            ? trim((string) $data['intakeLabel'])
            : $existing['intakeLabel'];
        if ($intakeLabel === '') {
            throw new DomainException('Intake label cannot be empty.', 422);
        }

        $studyMode = array_key_exists('studyMode', $data)
            ? (in_array($data['studyMode'], ['Online', 'Hybrid', 'Online & Hybrid'], true)
                ? $data['studyMode']
                : $existing['studyMode'])
            : $existing['studyMode'];

        $currency = array_key_exists('currency', $data)
            ? (in_array(strtoupper((string) $data['currency']), ['INR', 'USD', 'GBP', 'EUR', 'AED'], true)
                ? strtoupper((string) $data['currency'])
                : $existing['currency'])
            : $existing['currency'];

        $feeAmount = array_key_exists('feeAmount', $data)
            ? round((float) $data['feeAmount'], 2)
            : (float) $existing['feeAmount'];
        if ($feeAmount <= 0) {
            throw new DomainException('Offering fee amount must be greater than zero.', 422);
        }

        $isActive = array_key_exists('isActive', $data)
            ? (!empty($data['isActive']) ? 1 : 0)
            : ($existing['isActive'] ? 1 : 0);

        if ($isActive === 1) {
            $univChk = $pdo->prepare(
                'SELECT u.is_active, u.partnership_status
                 FROM university_programme_offerings o
                 INNER JOIN universities u ON u.id = o.university_id
                 WHERE o.id = :id
                 LIMIT 1'
            );
            $univChk->execute([':id' => $dbId]);
            $univRow = $univChk->fetch();
            if (!$univRow || empty($univRow['is_active']) || !in_array($univRow['partnership_status'] ?? '', ['active', 'provisional'], true)) {
                throw new DomainException('Cannot activate an offering while its partner institution is inactive or paused.', 422);
            }
        }

        $stmt = $pdo->prepare(
            'UPDATE university_programme_offerings
             SET intake_label = :intake_label,
                 study_mode = :study_mode,
                 currency = :currency,
                 fee_amount = :fee_amount,
                 application_start_date = :app_start,
                 application_deadline = :app_deadline,
                 intake_start_date = :intake_start,
                 is_active = :is_active
             WHERE id = :id'
        );
        $stmt->execute([
            ':intake_label' => $intakeLabel,
            ':study_mode' => $studyMode,
            ':currency' => $currency,
            ':fee_amount' => $feeAmount,
            ':app_start' => array_key_exists('applicationStartDate', $data)
                ? (!empty($data['applicationStartDate']) ? $data['applicationStartDate'] : null)
                : $existing['applicationStartDate'],
            ':app_deadline' => array_key_exists('applicationDeadline', $data)
                ? (!empty($data['applicationDeadline']) ? $data['applicationDeadline'] : null)
                : $existing['applicationDeadline'],
            ':intake_start' => array_key_exists('intakeStartDate', $data)
                ? (!empty($data['intakeStartDate']) ? $data['intakeStartDate'] : null)
                : $existing['intakeStartDate'],
            ':is_active' => $isActive,
            ':id' => $dbId,
        ]);

        return self::findByPublicId($pdo, $publicId) ?? [];
    }
}
