<?php

declare(strict_types=1);

class CourseModel
{
    public static function mapQualificationLabel(?string $level, ?string $levelType = null): string
    {
        $raw = trim((string) ($level !== null && $level !== '' ? $level : ($levelType ?? '')));
        if ($raw === '') {
            return 'Programme';
        }

        $key = strtolower((string) preg_replace('/\s+/', ' ', $raw));
        $map = [
            'mba' => 'MBA',
            "master's degree" => "Master's Degree",
            'masters degree' => "Master's Degree",
            'master' => "Master's Degree",
            'masters' => "Master's Degree",
            'msc' => "Master's Degree",
            'ma' => "Master's Degree",
            'mcom' => "Master's Degree",
            'mtech' => "Master's Degree",
            "bachelor's degree" => "Bachelor's Degree",
            'bachelors degree' => "Bachelor's Degree",
            'bachelor' => "Bachelor's Degree",
            'bachelors' => "Bachelor's Degree",
            'degree' => "Bachelor's Degree",
            'bsc' => "Bachelor's Degree",
            'ba' => "Bachelor's Degree",
            'bba' => "Bachelor's Degree",
            'bcom' => "Bachelor's Degree",
            'btech' => "Bachelor's Degree",
            'pg diploma' => 'PG Diploma',
            'postgraduate diploma' => 'PG Diploma',
            'pg_diploma' => 'PG Diploma',
            'pgd' => 'PG Diploma',
            'diploma' => 'Diploma',
            'certificate' => 'Professional Certificate',
            'professional certificate' => 'Professional Certificate',
            'cert' => 'Professional Certificate',
            'bootcamp' => 'Bootcamp',
            'boot camp' => 'Bootcamp',
            'short course' => 'Short Course',
            'short-term course' => 'Short Course',
            'skill course' => 'Short Course',
        ];

        return $map[$key] ?? $raw;
    }

    public static function expandStudyMode(?string $studyMode): array
    {
        $raw = strtolower(trim((string) ($studyMode ?? '')));
        if ($raw === '') {
            return [];
        }
        $modes = [];
        if (str_contains($raw, 'online')) {
            $modes[] = 'Online';
        }
        if (str_contains($raw, 'regular')) {
            $modes[] = 'Regular';
        }
        if (str_contains($raw, 'distance')) {
            $modes[] = 'Distance';
        }
        if (str_contains($raw, 'hybrid')) {
            $modes[] = 'Hybrid';
        }
        return $modes;
    }

    public static function formatCourse(array $row): array
    {
        $level = (string) ($row['level'] ?? '');
        $levelType = isset($row['level_type']) ? (string) $row['level_type'] : null;
        $learningModes = isset($row['offering_modes']) && is_array($row['offering_modes'])
            ? array_values(array_unique($row['offering_modes']))
            : (!empty($row['hybrid_available']) ? ['Online', 'Hybrid'] : ['Online']);

        return [
            'id' => (int) $row['id'],
            'programmeId' => (int) $row['programme_id'],
            'programmeName' => $row['programme_name'] ?? '',
            'programmeType' => $levelType !== null && $levelType !== '' ? $levelType : $level,
            'slug' => $row['slug'],
            'title' => $row['title'],
            'universityId' => $row['university_public_id'] ?? '',
            'university' => $row['university_name'] ?? $row['university'],
            'level' => $level,
            'degree' => self::mapQualificationLabel($level, $levelType),
            'programmeLevel' => (string) ($row['programme_level'] ?? ''),
            'academicStream' => (string) ($row['academic_stream'] ?? ''),
            'programme' => (string) ($row['programme_code'] ?? ''),
            'specialization' => (string) ($row['specialization'] ?? ''),
            'learningModes' => $learningModes,
            'field' => $row['field'],
            'months' => (int) $row['duration_months'],
            'hybrid' => (bool) $row['hybrid_available'],
            'feeInr' => (float) $row['fee_inr'],
            'pricing' => $row['pricing'] ?? null,
            'tag' => $row['badge_tag'] ?? '',
            'tagline' => $row['short_description'],
            'programmeSummary' => $row['programme_summary'] ?? '',
            'eligibilityOverview' => $row['eligibility_overview'] ?? '',
            'universityCountry' => $row['university_country'] ?? '',
            'nextIntake' => $row['next_intake'] ?? null,
            'isSampleRecord' => (bool) $row['is_sample_record'],
        ];
    }

    public static function listPublished(PDO $pdo, array $filters = []): array
    {
        $sql = 'SELECT c.*, p.name AS programme_name, p.level_type,
                       p.summary AS programme_summary, p.eligibility_overview,
                       u.public_id AS university_public_id,
                       u.country AS university_country,
                       COALESCE(u.name, c.university) AS university_name
                FROM courses c
                INNER JOIN programmes p ON p.id = c.programme_id
                LEFT JOIN universities u ON u.id = c.university_id
                WHERE c.status = :status
                  AND (c.university_id IS NULL OR (u.is_active = 1 AND u.partnership_status IN (\'active\', \'provisional\')))
                  AND EXISTS (
                      SELECT 1 FROM university_programme_offerings o_pub
                      WHERE o_pub.course_id = c.id
                        AND o_pub.is_active = 1
                        AND o_pub.offering_review_status = \'approved\'
                  )';
        $params = [':status' => 'published'];

        if (!empty($filters['level'])) {
            $sql .= ' AND LOWER(c.level) = :level';
            $params[':level'] = strtolower((string) $filters['level']);
        }
        if (!empty($filters['field'])) {
            $sql .= ' AND LOWER(c.field) = :field';
            $params[':field'] = strtolower((string) $filters['field']);
        }
        if (!empty($filters['programmeLevel'])) {
            $sql .= ' AND LOWER(c.programme_level) = :programme_level';
            $params[':programme_level'] = strtolower((string) $filters['programmeLevel']);
        }
        if (!empty($filters['academicStream'])) {
            $sql .= ' AND LOWER(c.academic_stream) = :academic_stream';
            $params[':academic_stream'] = strtolower((string) $filters['academicStream']);
        }
        if (!empty($filters['programme'])) {
            $sql .= ' AND LOWER(c.programme_code) = :programme_code';
            $params[':programme_code'] = strtolower((string) $filters['programme']);
        }
        if (!empty($filters['specialization'])) {
            $sql .= ' AND LOWER(c.specialization) = :specialization';
            $params[':specialization'] = strtolower((string) $filters['specialization']);
        }
        if (!empty($filters['learningMode'])) {
            $modeKey = strtolower(trim((string) $filters['learningMode']));
            $modePatterns = [
                'online' => ['Online', 'Online & Hybrid'],
                'hybrid' => ['Hybrid', 'Online & Hybrid'],
                'regular' => ['Regular'],
                'distance' => ['Distance'],
            ];
            if (isset($modePatterns[$modeKey])) {
                $modes = $modePatterns[$modeKey];
                $modePlaceholders = [];
                foreach ($modes as $idx => $mVal) {
                    $ph = ":lm_{$idx}";
                    $modePlaceholders[] = $ph;
                    $params[$ph] = $mVal;
                }
                $sql .= ' AND EXISTS (
                    SELECT 1 FROM university_programme_offerings o
                    WHERE o.course_id = c.id AND o.is_active = 1
                      AND o.offering_review_status = \'approved\'
                      AND o.study_mode IN (' . implode(', ', $modePlaceholders) . ')
                )';
            }
        }
        if (!empty($filters['q'])) {
            $sql .= ' AND (c.title LIKE :q1 OR c.university LIKE :q2 OR c.field LIKE :q3 OR c.short_description LIKE :q4 OR c.programme_code LIKE :q5 OR c.specialization LIKE :q6 OR c.academic_stream LIKE :q7)';
            $term = '%' . $filters['q'] . '%';
            $params[':q1'] = $term;
            $params[':q2'] = $term;
            $params[':q3'] = $term;
            $params[':q4'] = $term;
            $params[':q5'] = $term;
            $params[':q6'] = $term;
            $params[':q7'] = $term;
        }

        $sql .= ' ORDER BY c.id ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        if (!empty($rows)) {
            $courseIds = array_map(static fn(array $r): int => (int) $r['id'], $rows);
            $placeholders = implode(',', array_fill(0, count($courseIds), '?'));
            $pStmt = $pdo->prepare(
                "SELECT course_id, currency, base_fee
                 FROM course_pricing
                 WHERE is_active = 1 AND course_id IN ($placeholders)"
            );
            $pStmt->execute($courseIds);
            $pricingByCourse = [];
            foreach ($pStmt->fetchAll() as $pRow) {
                $pricingByCourse[(int) $pRow['course_id']][strtoupper((string) $pRow['currency'])] = (float) $pRow['base_fee'];
            }

            $mStmt = $pdo->prepare(
                "SELECT DISTINCT course_id, study_mode
                 FROM university_programme_offerings
                 WHERE is_active = 1 AND course_id IN ($placeholders)"
            );
            $mStmt->execute($courseIds);
            $modesByCourse = [];
            foreach ($mStmt->fetchAll() as $mRow) {
                $cid = (int) $mRow['course_id'];
                foreach (self::expandStudyMode((string) $mRow['study_mode']) as $mode) {
                    $modesByCourse[$cid][$mode] = true;
                }
            }

            foreach ($rows as &$r) {
                $cid = (int) $r['id'];
                if (isset($pricingByCourse[$cid])) {
                    $r['pricing'] = $pricingByCourse[$cid];
                }
                if (isset($modesByCourse[$cid])) {
                    $r['offering_modes'] = array_keys($modesByCourse[$cid]);
                }
            }
            unset($r);
        }

        return array_map([self::class, 'formatCourse'], $rows);
    }

    public static function getTaxonomyMetadata(array $courses): array
    {
        $levelsOrder = ['UG', 'PG', 'Diploma', 'Certificate', 'Doctoral', 'Integrated'];
        $qualOrder = [
            "Bachelor's Degree",
            "Master's Degree",
            'MBA',
            'PG Diploma',
            'Diploma',
            'Professional Certificate',
            'Short Course',
            'Bootcamp',
        ];
        $levelsMap = [];
        $qualMap = [];
        $fieldsMap = [];
        $streamsMap = [];
        $programmesMap = [];
        $specializationsMap = [];
        $modesMap = [];
        $universitiesMap = [];

        foreach ($courses as $c) {
            $qualLabel = $c['degree'] ?? ($c['level'] ?? '');
            if ($qualLabel !== '') {
                $qualMap[$qualLabel] = true;
            }
            if (!empty($c['field'])) {
                $fieldsMap[$c['field']] = true;
            }
            if (!empty($c['programmeLevel'])) {
                $levelsMap[$c['programmeLevel']] = true;
            }
            if (!empty($c['academicStream'])) {
                $streamsMap[$c['academicStream']] = true;
            }
            if (!empty($c['programme'])) {
                $programmesMap[$c['programme']] = true;
            }
            if (!empty($c['specialization'])) {
                $specializationsMap[$c['specialization']] = true;
            }
            if (!empty($c['university'])) {
                $uKey = $c['university'];
                $universitiesMap[$uKey] = [
                    'id' => $c['universityId'] ?? '',
                    'name' => $uKey,
                ];
            }
            foreach (($c['learningModes'] ?? []) as $m) {
                $modesMap[$m] = true;
            }
        }

        $orderedQuals = [];
        foreach ($qualOrder as $q) {
            if (isset($qualMap[$q])) {
                $orderedQuals[] = $q;
                unset($qualMap[$q]);
            }
        }
        $extraQuals = array_keys($qualMap);
        sort($extraQuals);
        foreach ($extraQuals as $eq) {
            $orderedQuals[] = $eq;
        }

        $fields = array_keys($fieldsMap);
        sort($fields);

        $orderedLevels = [];
        foreach ($levelsOrder as $lvl) {
            if (isset($levelsMap[$lvl])) {
                $orderedLevels[] = $lvl;
                unset($levelsMap[$lvl]);
            }
        }
        foreach (array_keys($levelsMap) as $extraLvl) {
            $orderedLevels[] = $extraLvl;
        }

        $streams = array_keys($streamsMap);
        sort($streams);
        $programmes = array_keys($programmesMap);
        sort($programmes);
        $specializations = array_keys($specializationsMap);
        sort($specializations);

        $modesOrder = ['Online', 'Regular', 'Distance', 'Hybrid'];
        $orderedModes = [];
        foreach ($modesOrder as $m) {
            if (isset($modesMap[$m])) {
                $orderedModes[] = $m;
            }
        }

        $universities = array_values($universitiesMap);
        usort($universities, static fn(array $a, array $b): int => strcmp($a['name'], $b['name']));

        return [
            'qualificationLevels' => $orderedQuals,
            'fields' => $fields,
            'universities' => $universities,
            'programmeLevels' => $orderedLevels,
            'academicStreams' => $streams,
            'programmes' => $programmes,
            'specializations' => $specializations,
            'learningModes' => $orderedModes,
        ];
    }

    public static function findBySlug(PDO $pdo, string $slug): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT c.*, p.name AS programme_name, p.level_type,
                    p.summary AS programme_summary, p.eligibility_overview,
                    u.public_id AS university_public_id,
                    u.country AS university_country,
                    COALESCE(u.name, c.university) AS university_name
             FROM courses c
             INNER JOIN programmes p ON p.id = c.programme_id
             LEFT JOIN universities u ON u.id = c.university_id
             WHERE c.slug = :slug AND c.status = :status
               AND (c.university_id IS NULL OR (u.is_active = 1 AND u.partnership_status IN (\'active\', \'provisional\')))
               AND EXISTS (
                   SELECT 1 FROM university_programme_offerings o_pub
                   WHERE o_pub.course_id = c.id
                     AND o_pub.is_active = 1
                     AND o_pub.offering_review_status = \'approved\'
               )
             LIMIT 1'
        );
        $stmt->execute([':slug' => strtolower(trim($slug)), ':status' => 'published']);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }

        $offeringStmt = $pdo->prepare(
            'SELECT public_id, intake_label, study_mode, application_deadline, intake_start_date
             FROM university_programme_offerings
             WHERE course_id = :course_id AND is_active = 1 AND offering_review_status = \'approved\'
             ORDER BY intake_start_date ASC
             LIMIT 1'
        );
        $offeringStmt->execute([':course_id' => (int) $row['id']]);
        $offering = $offeringStmt->fetch();
        $row['next_intake'] = $offering ? [
            'offeringId' => $offering['public_id'],
            'label' => $offering['intake_label'],
            'studyMode' => $offering['study_mode'],
            'applicationDeadline' => $offering['application_deadline'],
            'intakeStartDate' => $offering['intake_start_date'],
        ] : null;

        $modeStmt = $pdo->prepare(
            'SELECT DISTINCT study_mode
             FROM university_programme_offerings
             WHERE course_id = :course_id AND is_active = 1 AND offering_review_status = \'approved\''
        );
        $modeStmt->execute([':course_id' => (int) $row['id']]);
        $offeringModes = [];
        foreach ($modeStmt->fetchAll() as $mRow) {
            foreach (self::expandStudyMode((string) $mRow['study_mode']) as $mode) {
                $offeringModes[$mode] = true;
            }
        }
        if (!empty($offeringModes)) {
            $row['offering_modes'] = array_keys($offeringModes);
        }

        return self::formatCourse($row);
    }

    public static function countPublished(PDO $pdo): int
    {
        $stmt = $pdo->query(
            "SELECT COUNT(*)
             FROM courses c
             LEFT JOIN universities u ON u.id = c.university_id
             WHERE c.status = 'published'
               AND (c.university_id IS NULL OR (u.is_active = 1 AND u.partnership_status IN ('active', 'provisional')))
               AND EXISTS (
                   SELECT 1 FROM university_programme_offerings o_pub
                   WHERE o_pub.course_id = c.id
                     AND o_pub.is_active = 1
                     AND o_pub.offering_review_status = 'approved'
               )"
        );
        return (int) $stmt->fetchColumn();
    }

    /**
     * Maps a validated country code to an authoritative fixed-schedule currency.
     */
    public static function resolveCurrencyForCountry(string $countryCode): string
    {
        $code = strtoupper(trim($countryCode));
        $map = [
            'IN' => 'INR',
            'US' => 'USD',
            'SG' => 'USD',
            'AU' => 'USD',
            'CA' => 'USD',
            'OTHER' => 'USD',
            'GB' => 'GBP',
            'UK' => 'GBP',
            'AE' => 'AED',
            'EU' => 'EUR',
            'EUR' => 'EUR',
            'DE' => 'EUR',
            'FR' => 'EUR',
            'ES' => 'EUR',
            'IT' => 'EUR',
            'NL' => 'EUR',
            'IE' => 'EUR',
        ];
        if ($code === '' || !isset($map[$code])) {
            throw new DomainException('Pricing is unavailable for the configured account country.');
        }
        return $map[$code];
    }

    /**
     * Resolves authoritative tuition pricing from the database for a published course and country/currency.
     */
    public static function resolveAuthoritativePricing(
        PDO $pdo,
        string $courseSlug,
        string $countryCode,
        ?string $forcedCurrency = null
    ): array {
        $normalizedCountry = strtoupper(trim($countryCode));
        $currency = $forcedCurrency !== null
            ? strtoupper(trim($forcedCurrency))
            : self::resolveCurrencyForCountry($normalizedCountry);

        if (!in_array($currency, ['INR', 'USD', 'GBP', 'EUR', 'AED'], true)) {
            throw new DomainException('Unsupported pricing currency.');
        }

        $stmt = $pdo->prepare(
            "SELECT c.id, c.slug, c.title, c.fee_inr, cp.base_fee, cp.discount, cp.additional_charges
             FROM courses c
             INNER JOIN course_pricing cp ON cp.course_id = c.id AND cp.currency = :currency AND cp.is_active = 1
             WHERE c.slug = :slug AND c.status = 'published'
             LIMIT 1"
        );
        $stmt->execute([
            ':slug' => strtolower(trim($courseSlug)),
            ':currency' => $currency,
        ]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new DomainException("Authoritative pricing is not configured for {$courseSlug} ({$currency}).");
        }

        $baseFee = round((float) $row['base_fee'], 2);
        $discount = round((float) $row['discount'], 2);
        $additionalCharges = round((float) $row['additional_charges'], 2);

        if ($currency === 'INR' && abs($baseFee - (float) $row['fee_inr']) >= 0.01) {
            throw new DomainException('Authoritative INR fee configuration conflict detected for this programme.');
        }

        $netPayable = round($baseFee - $discount + $additionalCharges, 2);
        if ($baseFee <= 0 || $discount < 0 || $additionalCharges < 0 || $netPayable <= 0) {
            throw new DomainException('Invalid authoritative pricing amounts configured for this programme.');
        }

        return [
            'courseId' => (int) $row['id'],
            'courseSlug' => (string) $row['slug'],
            'courseTitle' => (string) $row['title'],
            'countryCode' => $normalizedCountry !== '' ? $normalizedCountry : 'IN',
            'currency' => $currency,
            'baseFee' => $baseFee,
            'discount' => $discount,
            'additionalCharges' => $additionalCharges,
            'amountPaid' => $netPayable,
        ];
    }

    public static function formatAdminCourse(array $row): array
    {
        $base = self::formatCourse($row);
        $base['status'] = (string) ($row['status'] ?? 'draft');
        $base['reviewRemarks'] = $row['review_remarks'] ?? null;
        $base['reviewedAt'] = !empty($row['reviewed_at'])
            ? gmdate('c', strtotime((string) $row['reviewed_at']) ?: time())
            : null;
        $base['submittedAt'] = !empty($row['submitted_at'])
            ? gmdate('c', strtotime((string) $row['submitted_at']) ?: time())
            : null;
        $base['universityDbId'] = isset($row['university_id']) ? (int) $row['university_id'] : null;
        $base['offeringCount'] = (int) ($row['offering_count'] ?? 0);
        $base['activeOfferingCount'] = (int) ($row['active_offering_count'] ?? 0);
        $base['applicationCount'] = (int) ($row['application_count'] ?? 0);
        $base['enrolledCount'] = (int) ($row['enrolled_count'] ?? 0);
        $base['createdAt'] = !empty($row['created_at'])
            ? gmdate('c', strtotime((string) $row['created_at']) ?: time())
            : null;
        $base['updatedAt'] = !empty($row['updated_at'])
            ? gmdate('c', strtotime((string) $row['updated_at']) ?: time())
            : null;
        return $base;
    }

    public static function inferProgrammeLevel(string $level): string
    {
        $k = strtolower(trim($level));
        if ($k === '') {
            return 'PG';
        }
        if (str_contains($k, 'bachelor') || in_array($k, ['ug', 'bba', 'bsc', 'ba', 'bcom', 'btech', 'bdes', 'llb', 'bed'], true)) {
            return 'UG';
        }
        if (str_contains($k, 'pg diploma') || str_contains($k, 'postgraduate') || str_contains($k, 'master') || $k === 'mba' || in_array($k, ['pg', 'msc', 'ma', 'mcom', 'mtech', 'mdes', 'llm', 'med'], true)) {
            return 'PG';
        }
        if (str_contains($k, 'diploma')) {
            return 'Diploma';
        }
        if (str_contains($k, 'certificate') || str_contains($k, 'short') || str_contains($k, 'bootcamp')) {
            return 'Certificate';
        }
        if (str_contains($k, 'doctoral') || str_contains($k, 'phd')) {
            return 'Doctoral';
        }
        return 'PG';
    }

    public static function inferProgrammeCode(string $level, ?string $explicit = null): string
    {
        if ($explicit !== null && trim($explicit) !== '') {
            return trim($explicit);
        }
        return self::mapQualificationLabel($level);
    }

    public static function inferAcademicStream(string $field, ?string $explicit = null): string
    {
        if ($explicit !== null && trim($explicit) !== '') {
            return trim($explicit);
        }
        $f = strtolower(trim($field));
        if (str_contains($f, 'ai') || str_contains($f, 'data') || str_contains($f, 'science')) {
            return 'Science';
        }
        if (str_contains($f, 'tech') || str_contains($f, 'engineer') || str_contains($f, 'it')) {
            return 'Engineering';
        }
        if (str_contains($f, 'finance') || str_contains($f, 'commerce') || str_contains($f, 'account')) {
            return 'Commerce';
        }
        if (str_contains($f, 'health') || str_contains($f, 'med')) {
            return 'Medical';
        }
        if (str_contains($f, 'design') || str_contains($f, 'creative')) {
            return 'Design';
        }
        if (str_contains($f, 'law') || str_contains($f, 'legal')) {
            return 'Law';
        }
        if (str_contains($f, 'art') || str_contains($f, 'educat') || str_contains($f, 'media')) {
            return 'Arts';
        }
        return 'Management';
    }

    private static function resolveProgrammeId(PDO $pdo, string $level, ?int $explicitProgrammeId = null): int
    {
        if ($explicitProgrammeId !== null && $explicitProgrammeId > 0) {
            $chk = $pdo->prepare('SELECT id FROM programmes WHERE id = :id LIMIT 1');
            $chk->execute([':id' => $explicitProgrammeId]);
            $found = $chk->fetchColumn();
            if ($found) {
                return (int) $found;
            }
        }

        $normalized = self::mapQualificationLabel($level);
        $stmt = $pdo->prepare(
            'SELECT id FROM programmes
             WHERE LOWER(level_type) = LOWER(:lt1) OR LOWER(name) LIKE :lt2
             ORDER BY id ASC LIMIT 1'
        );
        $stmt->execute([
            ':lt1' => $normalized,
            ':lt2' => '%' . strtolower($normalized) . '%',
        ]);
        $pid = $stmt->fetchColumn();
        if ($pid) {
            return (int) $pid;
        }

        // Create a matching programme master record if this qualification level is new
        $baseSlug = strtolower(trim((string) preg_replace('/[^a-z0-9]+/i', '-', $normalized), '-')) . '-programmes';
        $slug = $baseSlug;
        $suffix = 2;
        while (true) {
            $sChk = $pdo->prepare('SELECT id FROM programmes WHERE slug = :slug LIMIT 1');
            $sChk->execute([':slug' => $slug]);
            if (!$sChk->fetchColumn()) {
                break;
            }
            $slug = $baseSlug . '-' . $suffix++;
        }

        $ins = $pdo->prepare(
            'INSERT INTO programmes (slug, name, level_type, summary, eligibility_overview, is_sample_catalog)
             VALUES (:slug, :name, :level_type, :summary, :elig, 0)'
        );
        $ins->execute([
            ':slug' => $slug,
            ':name' => $normalized . ' Programmes',
            ':level_type' => $normalized,
            ':summary' => 'Database-managed ' . $normalized . ' programmes.',
            ':elig' => 'As per partner institution admission criteria.',
        ]);
        return (int) $pdo->lastInsertId();
    }

    private static function generateUniqueSlug(
        PDO $pdo,
        string $title,
        ?string $requestedSlug = null,
        ?int $excludeId = null
    ): string {
        $raw = ($requestedSlug !== null && trim($requestedSlug) !== '') ? trim($requestedSlug) : $title;
        $base = strtolower(trim((string) preg_replace('/[^a-z0-9]+/i', '-', $raw), '-'));
        if ($base === '') {
            $base = 'programme-' . bin2hex(random_bytes(3));
        }
        $base = substr($base, 0, 125);
        $candidate = $base;
        $counter = 2;

        while (true) {
            $sql = 'SELECT id FROM courses WHERE slug = :slug';
            $params = [':slug' => $candidate];
            if ($excludeId !== null) {
                $sql .= ' AND id != :excl';
                $params[':excl'] = $excludeId;
            }
            $sql .= ' LIMIT 1';
            $chk = $pdo->prepare($sql);
            $chk->execute($params);
            if (!$chk->fetchColumn()) {
                return $candidate;
            }
            $candidate = substr($base, 0, 118) . '-' . $counter++;
        }
    }

    public static function listForAdmin(PDO $pdo, array $filters = [], ?int $institutionDbId = null): array
    {
        $where = [];
        $params = [];

        if ($institutionDbId !== null) {
            $where[] = 'c.university_id = :inst_uid';
            $params[':inst_uid'] = $institutionDbId;
        } elseif (!empty($filters['universityId']) && $filters['universityId'] !== 'all') {
            $where[] = 'u.public_id = :univ_pid';
            $params[':univ_pid'] = (string) $filters['universityId'];
        }

        $status = strtolower(trim((string) ($filters['status'] ?? 'all')));
        $validStatuses = [
            'draft',
            'submitted_for_review',
            'under_review',
            'approved',
            'published',
            'rejected',
            'resubmitted',
            'archived',
        ];
        if (in_array($status, $validStatuses, true)) {
            $where[] = 'c.status = :status';
            $params[':status'] = $status;
        } elseif ($status === 'submissions') {
            $where[] = "c.status IN ('submitted_for_review', 'under_review', 'approved', 'rejected', 'resubmitted')";
        } elseif ($status === 'awaiting_review') {
            $where[] = "c.status IN ('submitted_for_review', 'under_review', 'resubmitted')";
        }

        if (!empty($filters['level']) && $filters['level'] !== 'all') {
            $where[] = 'LOWER(c.level) = :level';
            $params[':level'] = strtolower(trim((string) $filters['level']));
        }

        if (!empty($filters['field']) && $filters['field'] !== 'all') {
            $where[] = 'LOWER(c.field) = :field';
            $params[':field'] = strtolower(trim((string) $filters['field']));
        }

        if (!empty($filters['q'])) {
            $where[] = '(c.title LIKE :q1 OR c.slug LIKE :q2 OR c.field LIKE :q3 OR c.level LIKE :q4 OR COALESCE(u.name, c.university) LIKE :q5 OR c.specialization LIKE :q6 OR c.programme_code LIKE :q7)';
            $term = '%' . trim((string) $filters['q']) . '%';
            $params[':q1'] = $term;
            $params[':q2'] = $term;
            $params[':q3'] = $term;
            $params[':q4'] = $term;
            $params[':q5'] = $term;
            $params[':q6'] = $term;
            $params[':q7'] = $term;
        }

        $whereSql = !empty($where) ? ('WHERE ' . implode(' AND ', $where)) : '';

        $countStmt = $pdo->prepare(
            "SELECT COUNT(*)
             FROM courses c
             LEFT JOIN universities u ON u.id = c.university_id
             {$whereSql}"
        );
        $countStmt->execute($params);
        $total = (int) $countStmt->fetchColumn();

        $allFlag = !empty($filters['all']);
        $limit = $allFlag ? 500 : max(1, min(100, (int) ($filters['limit'] ?? 15)));
        $page = $allFlag ? 1 : max(1, (int) ($filters['page'] ?? 1));
        $totalPages = max(1, (int) ceil($total / $limit));
        if ($page > $totalPages) {
            $page = $totalPages;
        }
        $offset = ($page - 1) * $limit;

        $sql = "SELECT c.*, p.name AS programme_name, p.level_type,
                       p.summary AS programme_summary, p.eligibility_overview,
                       u.public_id AS university_public_id,
                       u.country AS university_country,
                       COALESCE(u.name, c.university) AS university_name,
                       COUNT(DISTINCT o.id) AS offering_count,
                       COUNT(DISTINCT CASE WHEN o.is_active = 1 THEN o.id END) AS active_offering_count,
                       COUNT(DISTINCT a.id) AS application_count,
                       COUNT(DISTINCT CASE WHEN a.status = 'enrolled' THEN a.id END) AS enrolled_count
                FROM courses c
                INNER JOIN programmes p ON p.id = c.programme_id
                LEFT JOIN universities u ON u.id = c.university_id
                LEFT JOIN university_programme_offerings o ON o.course_id = c.id
                LEFT JOIN applications a ON a.course_id = c.id
                {$whereSql}
                GROUP BY c.id
                ORDER BY c.updated_at DESC, c.id DESC
                LIMIT {$limit} OFFSET {$offset}";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $courses = array_map([self::class, 'formatAdminCourse'], $rows);

        // Build dynamic taxonomy & status counts across the scoped institution (or entire platform)
        $scopeWhere = $institutionDbId !== null ? 'WHERE c.university_id = :scope_uid' : '';
        $scopeParams = $institutionDbId !== null ? [':scope_uid' => $institutionDbId] : [];

        $taxStmt = $pdo->prepare(
            "SELECT DISTINCT c.level, c.field, c.programme_level, c.academic_stream, c.programme_code,
                             c.specialization, c.status, u.public_id AS university_public_id,
                             COALESCE(u.name, c.university) AS university_name
             FROM courses c
             LEFT JOIN universities u ON u.id = c.university_id
             {$scopeWhere}"
        );
        $taxStmt->execute($scopeParams);
        $taxRows = $taxStmt->fetchAll();

        $taxItems = array_map(static fn(array $tr): array => [
            'level' => $tr['level'],
            'degree' => self::mapQualificationLabel($tr['level']),
            'field' => $tr['field'],
            'programmeLevel' => $tr['programme_level'] ?? '',
            'academicStream' => $tr['academic_stream'] ?? '',
            'programme' => $tr['programme_code'] ?? '',
            'specialization' => $tr['specialization'] ?? '',
            'universityId' => $tr['university_public_id'] ?? '',
            'university' => $tr['university_name'] ?? '',
            'learningModes' => [],
        ], $taxRows);

        $statusStmt = $pdo->prepare(
            "SELECT status, COUNT(*) AS cnt FROM courses c {$scopeWhere} GROUP BY status"
        );
        $statusStmt->execute($scopeParams);
        $statusCounts = [
            'all' => 0,
            'draft' => 0,
            'submitted_for_review' => 0,
            'under_review' => 0,
            'approved' => 0,
            'published' => 0,
            'rejected' => 0,
            'resubmitted' => 0,
            'archived' => 0,
        ];
        foreach ($statusStmt->fetchAll() as $sr) {
            $st = (string) $sr['status'];
            $cnt = (int) $sr['cnt'];
            $statusCounts[$st] = $cnt;
            $statusCounts['all'] += $cnt;
        }

        return [
            'courses' => $courses,
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'totalPages' => $totalPages,
            'taxonomy' => self::getTaxonomyMetadata($taxItems),
            'statusCounts' => $statusCounts,
        ];
    }

    public static function findByIdentifierForAdmin(
        PDO $pdo,
        string $identifier,
        ?int $institutionDbId = null
    ): ?array {
        $isNumeric = ctype_digit($identifier);
        $where = $isNumeric ? 'c.id = :ident' : 'c.slug = :ident';
        $params = [':ident' => $isNumeric ? (int) $identifier : strtolower(trim($identifier))];

        $stmt = $pdo->prepare(
            "SELECT c.*, p.name AS programme_name, p.level_type,
                    p.summary AS programme_summary, p.eligibility_overview,
                    u.public_id AS university_public_id,
                    u.country AS university_country,
                    COALESCE(u.name, c.university) AS university_name,
                    COUNT(DISTINCT o.id) AS offering_count,
                    COUNT(DISTINCT CASE WHEN o.is_active = 1 THEN o.id END) AS active_offering_count,
                    COUNT(DISTINCT a.id) AS application_count,
                    COUNT(DISTINCT CASE WHEN a.status = 'enrolled' THEN a.id END) AS enrolled_count
             FROM courses c
             INNER JOIN programmes p ON p.id = c.programme_id
             LEFT JOIN universities u ON u.id = c.university_id
             LEFT JOIN university_programme_offerings o ON o.course_id = c.id
             LEFT JOIN applications a ON a.course_id = c.id
             WHERE {$where}
             GROUP BY c.id
             LIMIT 1"
        );
        $stmt->execute($params);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        if ($institutionDbId !== null && (int) ($row['university_id'] ?? 0) !== $institutionDbId) {
            throw new DomainException('Forbidden. You may only access programmes belonging to your assigned institution.', 403);
        }
        return self::formatAdminCourse($row);
    }

    public static function createCourse(PDO $pdo, array $data, ?int $institutionDbId = null): array
    {
        $title = trim((string) ($data['title'] ?? ''));
        if ($title === '' || strlen($title) < 3) {
            throw new DomainException('Programme title is required (minimum 3 characters).', 422);
        }

        $level = trim((string) ($data['level'] ?? ''));
        if ($level === '') {
            throw new DomainException('Qualification level is required.', 422);
        }
        $normalizedLevel = self::mapQualificationLabel($level);

        $field = trim((string) ($data['field'] ?? ''));
        if ($field === '') {
            throw new DomainException('Academic field is required.', 422);
        }

        $durationMonths = (int) ($data['durationMonths'] ?? ($data['months'] ?? 0));
        if ($durationMonths <= 0 || $durationMonths > 120) {
            throw new DomainException('Duration in months must be between 1 and 120.', 422);
        }

        $feeInr = round((float) ($data['feeInr'] ?? ($data['fee'] ?? 0)), 2);
        if ($feeInr <= 0) {
            throw new DomainException('Tuition fee (INR) must be greater than zero.', 422);
        }

        $shortDescription = trim((string) ($data['shortDescription'] ?? ($data['tagline'] ?? '')));
        if ($shortDescription === '') {
            throw new DomainException('Short description is required.', 422);
        }

        if ($institutionDbId !== null) {
            $uStmt = $pdo->prepare('SELECT id, name FROM universities WHERE id = :id LIMIT 1');
            $uStmt->execute([':id' => $institutionDbId]);
        } else {
            $univPid = trim((string) ($data['universityId'] ?? ''));
            if ($univPid === '') {
                throw new DomainException('Partner university is required.', 422);
            }
            $uStmt = $pdo->prepare('SELECT id, name FROM universities WHERE public_id = :pid LIMIT 1');
            $uStmt->execute([':pid' => $univPid]);
        }
        $univ = $uStmt->fetch();
        if (!$univ) {
            throw new RuntimeException('Selected partner university not found.', 404);
        }

        $status = strtolower(trim((string) ($data['status'] ?? 'draft')));
        if (!in_array($status, ['published', 'draft', 'archived'], true)) {
            $status = 'draft';
        }
        if ($institutionDbId !== null && $status === 'published') {
            throw new DomainException('Institution administrators cannot publish programmes directly. Super Admin approval is required.', 403);
        }

        $programmeLevel = trim((string) ($data['programmeLevel'] ?? '')) ?: self::inferProgrammeLevel($normalizedLevel);
        $academicStream = self::inferAcademicStream($field, $data['academicStream'] ?? null);
        $programmeCode = self::inferProgrammeCode($normalizedLevel, $data['programme'] ?? ($data['programmeCode'] ?? null));
        $specialization = trim((string) ($data['specialization'] ?? '')) ?: $field;
        $badgeTag = trim((string) ($data['tag'] ?? ($data['badgeTag'] ?? '')));
        $hybrid = !empty($data['hybrid']) || !empty($data['hybridAvailable']) ? 1 : 0;

        $pdo->beginTransaction();
        try {
            $programmeId = self::resolveProgrammeId(
                $pdo,
                $normalizedLevel,
                isset($data['programmeId']) ? (int) $data['programmeId'] : null
            );
            $slug = self::generateUniqueSlug($pdo, $title, $data['slug'] ?? null);

            $stmt = $pdo->prepare(
                'INSERT INTO courses (
                    programme_id, university_id, slug, title, university, level,
                    programme_level, academic_stream, programme_code, specialization,
                    field, duration_months, hybrid_available, fee_inr, badge_tag,
                    short_description, is_sample_record, status
                 ) VALUES (
                    :programme_id, :university_id, :slug, :title, :university, :level,
                    :programme_level, :academic_stream, :programme_code, :specialization,
                    :field, :duration_months, :hybrid_available, :fee_inr, :badge_tag,
                    :short_description, 0, :status
                 )'
            );
            $stmt->execute([
                ':programme_id' => $programmeId,
                ':university_id' => (int) $univ['id'],
                ':slug' => $slug,
                ':title' => $title,
                ':university' => (string) $univ['name'],
                ':level' => $normalizedLevel,
                ':programme_level' => $programmeLevel,
                ':academic_stream' => $academicStream,
                ':programme_code' => $programmeCode,
                ':specialization' => $specialization,
                ':field' => $field,
                ':duration_months' => $durationMonths,
                ':hybrid_available' => $hybrid,
                ':fee_inr' => $feeInr,
                ':badge_tag' => $badgeTag !== '' ? $badgeTag : null,
                ':short_description' => $shortDescription,
                ':status' => $status,
            ]);

            $courseId = (int) $pdo->lastInsertId();

            $pStmt = $pdo->prepare(
                'INSERT INTO course_pricing (course_id, currency, base_fee, discount, additional_charges, is_active)
                 VALUES (:cid, "INR", :fee, 0.00, 0.00, 1)'
            );
            $pStmt->execute([':cid' => $courseId, ':fee' => $feeInr]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        return self::findByIdentifierForAdmin($pdo, (string) $courseId, $institutionDbId);
    }

    public static function updateCourse(
        PDO $pdo,
        int $courseId,
        array $data,
        ?int $institutionDbId = null
    ): array {
        $existing = self::findByIdentifierForAdmin($pdo, (string) $courseId, $institutionDbId);
        if (!$existing) {
            throw new RuntimeException('Programme not found.', 404);
        }

        $fields = [];
        $params = [':id' => $courseId];

        if (array_key_exists('title', $data)) {
            $title = trim((string) $data['title']);
            if ($title === '' || strlen($title) < 3) {
                throw new DomainException('Programme title must be at least 3 characters.', 422);
            }
            $fields[] = 'title = :title';
            $params[':title'] = $title;
        }

        if (array_key_exists('level', $data)) {
            $level = trim((string) $data['level']);
            if ($level === '') {
                throw new DomainException('Qualification level cannot be empty.', 422);
            }
            $normalizedLevel = self::mapQualificationLabel($level);
            $fields[] = 'level = :level';
            $params[':level'] = $normalizedLevel;
            $fields[] = 'programme_id = :programme_id';
            $params[':programme_id'] = self::resolveProgrammeId($pdo, $normalizedLevel);
            if (!array_key_exists('programmeLevel', $data)) {
                $fields[] = 'programme_level = :programme_level';
                $params[':programme_level'] = self::inferProgrammeLevel($normalizedLevel);
            }
            if (!array_key_exists('programme', $data) && !array_key_exists('programmeCode', $data)) {
                $fields[] = 'programme_code = :programme_code';
                $params[':programme_code'] = self::inferProgrammeCode($normalizedLevel);
            }
        }

        if (array_key_exists('field', $data)) {
            $field = trim((string) $data['field']);
            if ($field === '') {
                throw new DomainException('Academic field cannot be empty.', 422);
            }
            $fields[] = 'field = :field';
            $params[':field'] = $field;
            if (!array_key_exists('academicStream', $data)) {
                $fields[] = 'academic_stream = :academic_stream';
                $params[':academic_stream'] = self::inferAcademicStream($field);
            }
        }

        if (array_key_exists('programmeLevel', $data)) {
            $fields[] = 'programme_level = :programme_level';
            $params[':programme_level'] = trim((string) $data['programmeLevel']);
        }
        if (array_key_exists('academicStream', $data)) {
            $fields[] = 'academic_stream = :academic_stream';
            $params[':academic_stream'] = trim((string) $data['academicStream']);
        }
        if (array_key_exists('programme', $data) || array_key_exists('programmeCode', $data)) {
            $fields[] = 'programme_code = :programme_code';
            $params[':programme_code'] = trim((string) ($data['programme'] ?? $data['programmeCode']));
        }
        if (array_key_exists('specialization', $data)) {
            $fields[] = 'specialization = :specialization';
            $params[':specialization'] = trim((string) $data['specialization']);
        }

        if ($institutionDbId === null && array_key_exists('universityId', $data) && trim((string) $data['universityId']) !== '') {
            $uStmt = $pdo->prepare('SELECT id, name FROM universities WHERE public_id = :pid LIMIT 1');
            $uStmt->execute([':pid' => trim((string) $data['universityId'])]);
            $univ = $uStmt->fetch();
            if (!$univ) {
                throw new RuntimeException('Selected partner university not found.', 404);
            }
            $fields[] = 'university_id = :university_id';
            $params[':university_id'] = (int) $univ['id'];
            $fields[] = 'university = :university';
            $params[':university'] = (string) $univ['name'];
        }

        if (array_key_exists('durationMonths', $data) || array_key_exists('months', $data)) {
            $months = (int) ($data['durationMonths'] ?? $data['months']);
            if ($months <= 0 || $months > 120) {
                throw new DomainException('Duration in months must be between 1 and 120.', 422);
            }
            $fields[] = 'duration_months = :duration_months';
            $params[':duration_months'] = $months;
        }

        $newFee = null;
        if (array_key_exists('feeInr', $data) || array_key_exists('fee', $data)) {
            $newFee = round((float) ($data['feeInr'] ?? $data['fee']), 2);
            if ($newFee <= 0) {
                throw new DomainException('Tuition fee (INR) must be greater than zero.', 422);
            }
            $fields[] = 'fee_inr = :fee_inr';
            $params[':fee_inr'] = $newFee;
        }

        if (array_key_exists('hybrid', $data) || array_key_exists('hybridAvailable', $data)) {
            $hybrid = !empty($data['hybrid'] ?? $data['hybridAvailable']) ? 1 : 0;
            $fields[] = 'hybrid_available = :hybrid_available';
            $params[':hybrid_available'] = $hybrid;
        }

        if (array_key_exists('tag', $data) || array_key_exists('badgeTag', $data)) {
            $tag = trim((string) ($data['tag'] ?? $data['badgeTag'] ?? ''));
            $fields[] = 'badge_tag = :badge_tag';
            $params[':badge_tag'] = $tag !== '' ? $tag : null;
        }

        if (array_key_exists('shortDescription', $data) || array_key_exists('tagline', $data)) {
            $desc = trim((string) ($data['shortDescription'] ?? $data['tagline'] ?? ''));
            if ($desc === '') {
                throw new DomainException('Short description cannot be empty.', 422);
            }
            $fields[] = 'short_description = :short_description';
            $params[':short_description'] = $desc;
        }

        if (array_key_exists('status', $data)) {
            $st = strtolower(trim((string) $data['status']));
            $allowed = ['draft', 'submitted_for_review', 'under_review', 'approved', 'published', 'rejected', 'resubmitted', 'archived'];
            if (!in_array($st, $allowed, true)) {
                throw new DomainException('Invalid programme status.', 422);
            }
            if ($institutionDbId !== null && !in_array($st, ['draft', 'submitted_for_review', 'resubmitted', 'archived'], true)) {
                throw new DomainException('Institution administrators cannot approve or publish programmes directly. Super Admin approval is required.', 403);
            }
            $fields[] = 'status = :status';
            $params[':status'] = $st;
        } elseif ($institutionDbId !== null && !in_array($existing['status'] ?? 'draft', ['draft', 'rejected'], true)) {
            throw new DomainException('Only draft or rejected programmes can be edited by Institution Administrators.', 403);
        }

        if (empty($fields)) {
            return $existing;
        }

        $pdo->beginTransaction();
        try {
            $sql = 'UPDATE courses SET ' . implode(', ', $fields) . ' WHERE id = :id';
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);

            if ($newFee !== null) {
                $chkP = $pdo->prepare("SELECT id FROM course_pricing WHERE course_id = :cid AND currency = 'INR' LIMIT 1");
                $chkP->execute([':cid' => $courseId]);
                $pid = $chkP->fetchColumn();
                if ($pid) {
                    $uP = $pdo->prepare('UPDATE course_pricing SET base_fee = :fee, is_active = 1 WHERE id = :pid');
                    $uP->execute([':fee' => $newFee, ':pid' => (int) $pid]);
                } else {
                    $iP = $pdo->prepare("INSERT INTO course_pricing (course_id, currency, base_fee, discount, additional_charges, is_active) VALUES (:cid, 'INR', :fee, 0.00, 0.00, 1)");
                    $iP->execute([':cid' => $courseId, ':fee' => $newFee]);
                }
            }

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        return self::findByIdentifierForAdmin($pdo, (string) $courseId, $institutionDbId);
    }

    public static function setCourseStatus(
        PDO $pdo,
        int $courseId,
        string $status,
        ?int $institutionDbId = null
    ): array {
        $st = strtolower(trim($status));
        if (!in_array($st, ['published', 'draft', 'archived'], true)) {
            throw new DomainException('Status must be published, draft, or archived.', 422);
        }
        if ($st === 'published' && $institutionDbId === null) {
            return self::reviewCourse($pdo, $courseId, 'published', '', 0);
        }
        return self::updateCourse($pdo, $courseId, ['status' => $st], $institutionDbId);
    }

    public static function submitForReview(
        PDO $pdo,
        int $courseId,
        int $institutionDbId
    ): array {
        $existing = self::findByIdentifierForAdmin($pdo, (string) $courseId, $institutionDbId);
        if (!$existing) {
            throw new RuntimeException('Programme not found.', 404);
        }
        $cur = strtolower((string) ($existing['status'] ?? 'draft'));
        if (!in_array($cur, ['draft', 'rejected'], true)) {
            throw new DomainException("Only draft or rejected programmes can be submitted for review (current: {$cur}).", 422);
        }
        $nextStatus = $cur === 'rejected' ? 'resubmitted' : 'submitted_for_review';
        $stmt = $pdo->prepare(
            'UPDATE courses SET status = :st, submitted_at = UTC_TIMESTAMP() WHERE id = :id AND university_id = :uid'
        );
        $stmt->execute([
            ':st' => $nextStatus,
            ':id' => $courseId,
            ':uid' => $institutionDbId,
        ]);
        return self::findByIdentifierForAdmin($pdo, (string) $courseId, $institutionDbId);
    }

    public static function reviewCourse(
        PDO $pdo,
        int $courseId,
        string $decision,
        string $remarks,
        int $reviewerUserId
    ): array {
        $existing = self::findByIdentifierForAdmin($pdo, (string) $courseId, null);
        if (!$existing) {
            throw new RuntimeException('Programme not found.', 404);
        }
        $dec = strtolower(trim($decision));
        if ($dec === 'request_corrections') {
            $dec = 'rejected';
        }
        if (!in_array($dec, ['under_review', 'approved', 'published', 'rejected'], true)) {
            throw new DomainException('Invalid review decision. Use under_review, approved, published, or rejected.', 422);
        }
        $cleanRemarks = trim($remarks);
        if ($dec === 'rejected' && mb_strlen($cleanRemarks, 'UTF-8') < 3) {
            throw new DomainException('A rejection/correction reason is required.', 422);
        }

        $pdo->beginTransaction();
        try {
            $upd = $pdo->prepare(
                'UPDATE courses
                 SET status = :st,
                     review_remarks = :rem,
                     reviewed_by_user_id = :rev_uid,
                     reviewed_at = UTC_TIMESTAMP()
                 WHERE id = :id'
            );
            $upd->execute([
                ':st' => $dec,
                ':rem' => $cleanRemarks !== '' ? $cleanRemarks : ($existing['reviewRemarks'] ?? null),
                ':rev_uid' => $reviewerUserId > 0 ? $reviewerUserId : null,
                ':id' => $courseId,
            ]);

            // When published, ensure at least one active approved offering exists if university is active
            // (never marks the university itself as verified/active).
            if ($dec === 'published' && !empty($existing['universityDbId'])) {
                $univDbId = (int) $existing['universityDbId'];
                $uChk = $pdo->prepare('SELECT is_active FROM universities WHERE id = :id LIMIT 1');
                $uChk->execute([':id' => $univDbId]);
                $univActive = (bool) $uChk->fetchColumn();

                $offChk = $pdo->prepare(
                    "SELECT id FROM university_programme_offerings
                     WHERE course_id = :cid AND university_id = :uid AND is_active = 1 AND offering_review_status = 'approved'
                     LIMIT 1"
                );
                $offChk->execute([':cid' => $courseId, ':uid' => $univDbId]);
                if (!$offChk->fetchColumn() && $univActive) {
                    $anyOff = $pdo->prepare(
                        'SELECT id FROM university_programme_offerings WHERE course_id = :cid AND university_id = :uid ORDER BY id ASC LIMIT 1'
                    );
                    $anyOff->execute([':cid' => $courseId, ':uid' => $univDbId]);
                    $existingOffId = $anyOff->fetchColumn();
                    if ($existingOffId) {
                        $pdo->prepare(
                            "UPDATE university_programme_offerings
                             SET is_active = 1, offering_review_status = 'approved'
                             WHERE id = :oid"
                        )->execute([':oid' => (int) $existingOffId]);
                    } else {
                        $offPid = 'off-' . bin2hex(random_bytes(6));
                        $offCode = 'ONL-' . gmdate('Y') . '-' . strtoupper(bin2hex(random_bytes(2)));
                        $pdo->prepare(
                            "INSERT INTO university_programme_offerings (
                                public_id, offering_code, university_id, programme_id, course_id,
                                intake_label, study_mode, currency, fee_amount, is_active, offering_review_status
                             ) VALUES (
                                :pid, :code, :uid, :prog_id, :cid,
                                :intake, 'Online', 'INR', :fee, 1, 'approved'
                             )"
                        )->execute([
                            ':pid' => $offPid,
                            ':code' => $offCode,
                            ':uid' => $univDbId,
                            ':prog_id' => (int) $existing['programmeId'],
                            ':cid' => $courseId,
                            ':intake' => 'Upcoming Intake',
                            ':fee' => (float) $existing['feeInr'],
                        ]);
                    }
                }
            }

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        return self::findByIdentifierForAdmin($pdo, (string) $courseId, null);
    }

    public static function deleteCourse(PDO $pdo, int $courseId, ?int $institutionDbId = null): void
    {
        $existing = self::findByIdentifierForAdmin($pdo, (string) $courseId, $institutionDbId);
        if (!$existing) {
            throw new RuntimeException('Programme not found.', 404);
        }

        $appChk = $pdo->prepare('SELECT COUNT(*) FROM applications WHERE course_id = :cid');
        $appChk->execute([':cid' => $courseId]);
        if ((int) $appChk->fetchColumn() > 0) {
            throw new DomainException('Cannot delete a programme with existing applications. Archive it instead.', 409);
        }

        $enrChk = $pdo->prepare('SELECT COUNT(*) FROM enrollments WHERE course_id = :cid');
        $enrChk->execute([':cid' => $courseId]);
        if ((int) $enrChk->fetchColumn() > 0) {
            throw new DomainException('Cannot delete a programme with existing enrolments. Archive it instead.', 409);
        }

        $offChk = $pdo->prepare('SELECT COUNT(*) FROM university_programme_offerings WHERE course_id = :cid');
        $offChk->execute([':cid' => $courseId]);
        if ((int) $offChk->fetchColumn() > 0) {
            throw new DomainException('Cannot delete a programme that has linked intake offerings. Remove offerings or archive the programme instead.', 409);
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare('DELETE FROM course_pricing WHERE course_id = :cid')->execute([':cid' => $courseId]);
            $pdo->prepare('DELETE FROM saved_courses WHERE course_id = :cid')->execute([':cid' => $courseId]);
            $pdo->prepare('DELETE FROM courses WHERE id = :cid')->execute([':cid' => $courseId]);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
