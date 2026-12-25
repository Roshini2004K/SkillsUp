<?php

declare(strict_types=1);

class UniversityModel
{
    public static function formatUniversity(array $row): array
    {
        $verifiedDocs = (int) ($row['verified_doc_count'] ?? 0);
        $submittedDocs = (int) ($row['submitted_doc_count'] ?? 0);
        $rejectedDocs = (int) ($row['rejected_doc_count'] ?? 0);
        $pendingDocs = (int) ($row['pending_doc_count'] ?? 0);

        $courseCount = (int) ($row['course_count'] ?? 0);
        $sampleCourses = (int) ($row['sample_course_count'] ?? 0);
        $publishedCourses = (int) ($row['published_course_count'] ?? 0);
        $pendingCourses = (int) ($row['pending_course_count'] ?? 0);
        $draftCourses = (int) ($row['draft_course_count'] ?? 0);
        $realCourses = max(0, $courseCount - $sampleCourses);

        $approvedOfferings = (int) ($row['approved_offering_count'] ?? 0);
        $pendingOfferings = (int) ($row['pending_offering_count'] ?? 0);

        $activeAdmins = (int) ($row['admin_count'] ?? 0);
        $pendingAdmins = (int) ($row['pending_admin_count'] ?? 0);
        $suspendedAdmins = (int) ($row['suspended_admin_count'] ?? 0);
        $totalAdmins = (int) ($row['total_admin_count'] ?? ($activeAdmins + $pendingAdmins + $suspendedAdmins));
        $pendingInvites = (int) ($row['pending_invite_count'] ?? 0);

        $onboardingStage = $row['onboarding_stage'] ?? null;
        $partnershipStatus = (string) ($row['partnership_status'] ?? 'active');
        $isActive = (bool) ($row['is_active'] ?? false);

        // 1. University Data Type: Real / Sample / Demo
        if ($sampleCourses > 0 && $realCourses === 0) {
            $dataType = 'sample';
        } else {
            $dataType = 'real';
        }

        // 2. Verification Status: Not Submitted / Pending Review / Verified / Rejected
        // Strictly derived from verification documents and onboarding review stage — never from admin count or sample flag.
        if ($rejectedDocs > 0 || in_array($onboardingStage, ['documents_reupload_required', 'partnership_rejected'], true)) {
            $verificationStatus = 'rejected';
        } elseif (
            $verifiedDocs >= 3 &&
            $pendingDocs === 0 &&
            $rejectedDocs === 0
        ) {
            $verificationStatus = 'verified';
        } elseif ($submittedDocs > 0 || $onboardingStage === 'documents_under_review') {
            $verificationStatus = 'pending_review';
        } else {
            $verificationStatus = 'not_submitted';
        }

        // 3. Onboarding Status: Not Started / In Progress / Completed
        if ($onboardingStage === 'completed') {
            $onboardingStatus = 'completed';
        } elseif (
            $onboardingStage !== null ||
            $submittedDocs > 0 ||
            $totalAdmins > 0 ||
            $realCourses > 0
        ) {
            $onboardingStatus = 'in_progress';
        } else {
            $onboardingStatus = 'not_started';
        }

        // 4. Institution Administrator Account Status: Not Provisioned / Invitation Pending / Active / Suspended
        if ($activeAdmins > 0) {
            $adminAccountStatus = 'active';
        } elseif ($pendingAdmins > 0 || $pendingInvites > 0) {
            $adminAccountStatus = 'invitation_pending';
        } elseif ($suspendedAdmins > 0) {
            $adminAccountStatus = 'suspended';
        } else {
            $adminAccountStatus = 'not_provisioned';
        }

        $hasMissingDocs = $verifiedDocs < 3;

        return [
            'id' => $row['public_id'],
            'dbId' => (int) $row['id'],
            'slug' => $row['slug'],
            'name' => $row['name'],
            'officialEmail' => $row['official_email'] ?? '',
            'officialPhone' => $row['official_phone'] ?? '',
            'websiteUrl' => $row['website_url'] ?? '',
            'address' => $row['address'] ?? '',
            'country' => $row['country'] ?? '',
            'institutionType' => $row['institution_type'] ?? null,
            'registrationNumber' => $row['registration_number'] ?? null,
            'authorizedRepName' => $row['authorized_rep_name'] ?? null,
            'authorizedRepEmail' => $row['authorized_rep_email'] ?? null,
            'authorizedRepPhone' => $row['authorized_rep_phone'] ?? null,
            'partnershipStatus' => $partnershipStatus,
            'isActive' => $isActive,
            'dataType' => $dataType,
            'verificationStatus' => $verificationStatus,
            'readinessClassification' => $verificationStatus,
            'onboardingStatus' => $onboardingStatus,
            'onboardingStage' => $onboardingStage,
            'adminAccountStatus' => $adminAccountStatus,
            'courseCount' => $courseCount,
            'publishedCourseCount' => $publishedCourses,
            'pendingReviewCourseCount' => $pendingCourses,
            'draftCourseCount' => $draftCourses,
            'sampleCourseCount' => $sampleCourses,
            'offeringCount' => (int) ($row['offering_count'] ?? 0),
            'approvedOfferingCount' => $approvedOfferings,
            'pendingOfferingCount' => $pendingOfferings,
            'verifiedDocCount' => $verifiedDocs,
            'submittedDocCount' => $submittedDocs,
            'rejectedDocCount' => $rejectedDocs,
            'pendingDocCount' => $pendingDocs,
            'missingDocCount' => max(0, 3 - $verifiedDocs),
            'hasMissingDocs' => $hasMissingDocs,
            'adminCount' => $activeAdmins,
            'pendingAdminCount' => $pendingAdmins,
            'suspendedAdminCount' => $suspendedAdmins,
            'totalAdminCount' => $totalAdmins,
            'applicationCount' => (int) ($row['application_count'] ?? 0),
            'enrolledCount' => (int) ($row['enrolled_count'] ?? 0),
            'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
            'updatedAt' => gmdate('c', strtotime((string) $row['updated_at']) ?: time()),
        ];
    }

    public static function toApiResponse(array $uni): array
    {
        unset($uni['dbId']);
        return $uni;
    }

    private static function baseSelectClause(): string
    {
        return "SELECT u.*,
                       op.institution_type,
                       op.registration_number,
                       op.authorized_rep_name,
                       op.authorized_rep_email,
                       op.authorized_rep_phone,
                       op.onboarding_stage,
                       (SELECT COUNT(*) FROM courses c WHERE c.university_id = u.id) AS course_count,
                       (SELECT COUNT(*) FROM courses c WHERE c.university_id = u.id AND c.is_sample_record = 1) AS sample_course_count,
                       (SELECT COUNT(*) FROM courses c WHERE c.university_id = u.id AND c.status = 'published') AS published_course_count,
                       (SELECT COUNT(*) FROM courses c WHERE c.university_id = u.id AND c.status IN ('submitted_for_review', 'under_review', 'resubmitted')) AS pending_course_count,
                       (SELECT COUNT(*) FROM courses c WHERE c.university_id = u.id AND c.status = 'draft') AS draft_course_count,
                       (SELECT COUNT(*) FROM university_programme_offerings o WHERE o.university_id = u.id) AS offering_count,
                       (SELECT COUNT(*) FROM university_programme_offerings o WHERE o.university_id = u.id AND o.offering_review_status = 'approved' AND o.is_active = 1) AS approved_offering_count,
                       (SELECT COUNT(*) FROM university_programme_offerings o WHERE o.university_id = u.id AND o.offering_review_status IN ('submitted', 'under_review')) AS pending_offering_count,
                       (SELECT COUNT(*) FROM applications a
                        LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
                        LEFT JOIN courses c ON c.id = a.course_id
                        WHERE COALESCE(o.university_id, c.university_id) = u.id) AS application_count,
                       (SELECT COUNT(DISTINCT e.id) FROM enrollments e
                        INNER JOIN applications a ON a.id = e.application_id
                        INNER JOIN payments p ON p.id = e.payment_id
                        LEFT JOIN university_programme_offerings o ON o.id = COALESCE(e.offering_id, a.offering_id)
                        LEFT JOIN courses c ON c.id = COALESCE(e.course_id, a.course_id)
                        WHERE COALESCE(e.university_id, o.university_id, c.university_id) = u.id
                          AND a.status = 'enrolled' AND p.status = 'succeeded') AS enrolled_count,
                       (SELECT COUNT(*) FROM institution_documents d WHERE d.university_id = u.id AND d.is_current = 1) AS submitted_doc_count,
                       (SELECT COUNT(*) FROM institution_documents d WHERE d.university_id = u.id AND d.is_current = 1 AND d.verified_status = 'verified') AS verified_doc_count,
                       (SELECT COUNT(*) FROM institution_documents d WHERE d.university_id = u.id AND d.is_current = 1 AND d.verified_status IN ('rejected', 'reupload_requested')) AS rejected_doc_count,
                       (SELECT COUNT(*) FROM institution_documents d WHERE d.university_id = u.id AND d.is_current = 1 AND d.verified_status = 'pending') AS pending_doc_count,
                       (SELECT COUNT(*) FROM institution_users iu WHERE iu.university_id = u.id) AS total_admin_count,
                       (SELECT COUNT(*) FROM institution_users iu INNER JOIN users u2 ON u2.id = iu.user_id WHERE iu.university_id = u.id AND iu.status = 'active' AND u2.status = 'active') AS admin_count,
                       (SELECT COUNT(*) FROM institution_users iu INNER JOIN users u2 ON u2.id = iu.user_id WHERE iu.university_id = u.id AND iu.status = 'active' AND u2.status = 'pending_verification') AS pending_admin_count,
                       (SELECT COUNT(*) FROM institution_users iu INNER JOIN users u2 ON u2.id = iu.user_id WHERE iu.university_id = u.id AND (iu.status = 'suspended' OR u2.status = 'suspended')) AS suspended_admin_count,
                       (SELECT COUNT(*) FROM institution_admin_invitations iai WHERE iai.university_id = u.id AND iai.status = 'pending' AND iai.expires_at > UTC_TIMESTAMP()) AS pending_invite_count
                FROM universities u
                LEFT JOIN institution_onboarding_profiles op ON op.university_id = u.id";
    }

    public static function listAll(PDO $pdo, string $q = '', string $statusFilter = 'all', array $filters = []): array
    {
        $sql = self::baseSelectClause();
        $where = [];
        $params = [];

        if ($q !== '') {
            $where[] = "(u.name LIKE :q1
                OR u.official_email LIKE :q2
                OR u.public_id LIKE :q3
                OR u.country LIKE :q4
                OR EXISTS (
                    SELECT 1 FROM institution_users iu_s
                    INNER JOIN users u_s ON u_s.id = iu_s.user_id
                    WHERE iu_s.university_id = u.id
                      AND (u_s.full_name LIKE :q5 OR u_s.email LIKE :q6)
                ))";
            $term = '%' . $q . '%';
            $params[':q1'] = $term;
            $params[':q2'] = $term;
            $params[':q3'] = $term;
            $params[':q4'] = $term;
            $params[':q5'] = $term;
            $params[':q6'] = $term;
        }

        if ($statusFilter === 'active') {
            $where[] = 'u.is_active = 1';
        } elseif ($statusFilter === 'inactive') {
            $where[] = 'u.is_active = 0';
        }

        $countryFilter = trim((string) ($filters['country'] ?? ''));
        if ($countryFilter !== '' && strtolower($countryFilter) !== 'all') {
            $where[] = 'LOWER(u.country) = LOWER(:country)';
            $params[':country'] = $countryFilter;
        }

        $partnershipFilter = strtolower(trim((string) ($filters['partnershipStatus'] ?? '')));
        if ($partnershipFilter !== '' && $partnershipFilter !== 'all') {
            $where[] = 'u.partnership_status = :pstatus';
            $params[':pstatus'] = $partnershipFilter;
        }

        if (!empty($where)) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }

        $sort = strtolower(trim((string) ($filters['sort'] ?? 'name_asc')));
        $orderBy = match ($sort) {
            'name_desc' => 'u.name DESC',
            'created_desc' => 'u.created_at DESC, u.id DESC',
            'created_asc' => 'u.created_at ASC, u.id ASC',
            'status' => "FIELD(u.partnership_status, 'active', 'provisional', 'paused', 'archived'), u.name ASC",
            default => 'u.name ASC',
        };
        $sql .= " ORDER BY {$orderBy}";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = array_map([self::class, 'formatUniversity'], $stmt->fetchAll());

        $verificationFilter = strtolower(trim((string) ($filters['verificationStatus'] ?? '')));
        if ($verificationFilter !== '' && $verificationFilter !== 'all') {
            $rows = array_values(array_filter(
                $rows,
                static fn(array $u): bool => ($u['verificationStatus'] ?? '') === $verificationFilter
            ));
        }

        $onboardingFilter = strtolower(trim((string) ($filters['onboardingStatus'] ?? '')));
        if ($onboardingFilter !== '' && $onboardingFilter !== 'all') {
            $rows = array_values(array_filter(
                $rows,
                static fn(array $u): bool => $onboardingFilter === 'pending'
                    ? ($u['onboardingStatus'] ?? '') !== 'completed'
                    : ($u['onboardingStatus'] ?? '') === $onboardingFilter
            ));
        }

        $adminStatusFilter = strtolower(trim((string) ($filters['adminAccountStatus'] ?? '')));
        if ($adminStatusFilter !== '' && $adminStatusFilter !== 'all') {
            $rows = array_values(array_filter(
                $rows,
                static fn(array $u): bool => ($u['adminAccountStatus'] ?? '') === $adminStatusFilter
            ));
        }

        $dataTypeFilter = strtolower(trim((string) ($filters['dataType'] ?? '')));
        if ($dataTypeFilter !== '' && $dataTypeFilter !== 'all') {
            $rows = array_values(array_filter(
                $rows,
                static fn(array $u): bool => ($u['dataType'] ?? '') === $dataTypeFilter
            ));
        }

        $programmeActivity = strtolower(trim((string) ($filters['programmeActivity'] ?? '')));
        if ($programmeActivity !== '' && $programmeActivity !== 'all') {
            $rows = array_values(array_filter($rows, static function (array $u) use ($programmeActivity): bool {
                return match ($programmeActivity) {
                    'has_published' => ($u['publishedCourseCount'] ?? 0) > 0,
                    'has_pending_review' => ($u['pendingReviewCourseCount'] ?? 0) > 0,
                    'no_programmes' => ($u['courseCount'] ?? 0) === 0,
                    'has_any' => ($u['courseCount'] ?? 0) > 0,
                    default => true,
                };
            }));
        }

        if ($sort === 'status') {
            $verOrder = ['verified' => 1, 'pending_review' => 2, 'rejected' => 3, 'not_submitted' => 4];
            $partOrder = ['active' => 1, 'provisional' => 2, 'paused' => 3, 'archived' => 4];
            usort($rows, static function (array $a, array $b) use ($verOrder, $partOrder): int {
                $pa = $partOrder[$a['partnershipStatus'] ?? ''] ?? 9;
                $pb = $partOrder[$b['partnershipStatus'] ?? ''] ?? 9;
                if ($pa !== $pb) return $pa <=> $pb;
                $va = $verOrder[$a['verificationStatus'] ?? ''] ?? 9;
                $vb = $verOrder[$b['verificationStatus'] ?? ''] ?? 9;
                if ($va !== $vb) return $va <=> $vb;
                return strcasecmp((string) $a['name'], (string) $b['name']);
            });
        }

        return $rows;
    }

    public static function getSummaryAndCountries(PDO $pdo): array
    {
        $all = self::listAll($pdo);
        $countries = [];
        $activePartnerships = 0;
        $pendingVerification = 0;
        $pendingOnboarding = 0;
        $universitiesWithPublishedProgrammes = 0;

        foreach ($all as $u) {
            if (!empty($u['country'])) {
                $countries[(string) $u['country']] = true;
            }
            if (($u['partnershipStatus'] ?? '') === 'active') {
                $activePartnerships++;
            }
            if (($u['verificationStatus'] ?? '') === 'pending_review') {
                $pendingVerification++;
            }
            if (($u['onboardingStatus'] ?? '') !== 'completed') {
                $pendingOnboarding++;
            }
            if (($u['publishedCourseCount'] ?? 0) > 0) {
                $universitiesWithPublishedProgrammes++;
            }
        }

        $countryList = array_keys($countries);
        sort($countryList, SORT_NATURAL | SORT_FLAG_CASE);

        $activeInstitutionAdmins = (int) $pdo->query(
            "SELECT COUNT(*) FROM institution_users iu
             INNER JOIN users u ON u.id = iu.user_id
             WHERE iu.status = 'active' AND u.status = 'active'"
        )->fetchColumn();

        return [
            'summary' => [
                'totalUniversities' => count($all),
                'activePartnerships' => $activePartnerships,
                'pendingVerification' => $pendingVerification,
                'pendingOnboarding' => $pendingOnboarding,
                'activeInstitutionAdmins' => $activeInstitutionAdmins,
                'universitiesWithPublishedProgrammes' => $universitiesWithPublishedProgrammes,
            ],
            'countries' => $countryList,
        ];
    }

    public static function findByPublicId(PDO $pdo, string $publicId): ?array
    {
        $sql = self::baseSelectClause() . ' WHERE u.public_id = :pid LIMIT 1';
        $stmt = $pdo->prepare($sql);
        $stmt->execute([':pid' => $publicId]);
        $row = $stmt->fetch();
        return $row ? self::formatUniversity($row) : null;
    }

    private static function makeSlug(string $name): string
    {
        $slug = strtolower(trim($name));
        $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? '';
        $slug = trim($slug, '-');
        return $slug !== '' ? substr($slug, 0, 120) : ('university-' . bin2hex(random_bytes(3)));
    }

    public static function create(PDO $pdo, array $data): array
    {
        $name = trim((string) ($data['name'] ?? ''));
        $slug = self::makeSlug($name);

        $dup = $pdo->prepare('SELECT id FROM universities WHERE LOWER(name) = LOWER(:name) OR slug = :slug LIMIT 1');
        $dup->execute([':name' => $name, ':slug' => $slug]);
        if ($dup->fetch()) {
            throw new DomainException('A partner university with this name already exists.', 409);
        }

        $publicId = 'univ-' . bin2hex(random_bytes(6));
        $rawPartnershipStatus = $data['partnershipStatus'] ?? 'active';
        $partnershipStatus = in_array($rawPartnershipStatus, ['active', 'provisional', 'paused', 'archived'], true)
            ? $rawPartnershipStatus
            : 'active';
        $isActive = array_key_exists('isActive', $data) ? (!empty($data['isActive']) ? 1 : 0) : 1;

        $stmt = $pdo->prepare(
            'INSERT INTO universities (
                public_id, slug, name, official_email, official_phone, website_url,
                address, country, partnership_status, is_active
             ) VALUES (
                :public_id, :slug, :name, :official_email, :official_phone, :website_url,
                :address, :country, :partnership_status, :is_active
             )'
        );
        $stmt->execute([
            ':public_id' => $publicId,
            ':slug' => $slug,
            ':name' => $name,
            ':official_email' => $data['officialEmail'] ?? '',
            ':official_phone' => $data['officialPhone'] ?? '',
            ':website_url' => $data['websiteUrl'] ?? '',
            ':address' => $data['address'] ?? '',
            ':country' => $data['country'] ?? 'India',
            ':partnership_status' => $partnershipStatus,
            ':is_active' => $isActive,
        ]);

        if (!empty($data['institutionType']) && in_array($data['institutionType'], ['university', 'college', 'specialist_institute', 'edtech_partner'], true)) {
            $newDbId = (int) $pdo->lastInsertId();
            if ($newDbId > 0) {
                $opStmt = $pdo->prepare(
                    'INSERT INTO institution_onboarding_profiles (university_id, institution_type, onboarding_stage)
                     VALUES (:uid, :itype, :stage)'
                );
                $opStmt->execute([
                    ':uid' => $newDbId,
                    ':itype' => $data['institutionType'],
                    ':stage' => 'not_started',
                ]);
            }
        }

        return self::findByPublicId($pdo, $publicId) ?? [];
    }

    public static function update(PDO $pdo, string $publicId, array $data): array
    {
        $existing = self::findByPublicId($pdo, $publicId);
        if (!$existing) {
            throw new RuntimeException('University not found.', 404);
        }

        $dbId = (int) $existing['dbId'];
        $nextName = array_key_exists('name', $data) ? trim((string) $data['name']) : $existing['name'];
        $nextSlug = self::makeSlug($nextName);

        if ($nextName === '') {
            throw new DomainException('University name is required.', 422);
        }

        $dup = $pdo->prepare(
            'SELECT id FROM universities WHERE (LOWER(name) = LOWER(:name) OR slug = :slug) AND id != :id LIMIT 1'
        );
        $dup->execute([':name' => $nextName, ':slug' => $nextSlug, ':id' => $dbId]);
        if ($dup->fetch()) {
            throw new DomainException('Another university already uses that name.', 409);
        }

        $partnershipStatus = array_key_exists('partnershipStatus', $data)
            ? (in_array($data['partnershipStatus'], ['active', 'provisional', 'paused', 'archived'], true)
                ? $data['partnershipStatus']
                : $existing['partnershipStatus'])
            : $existing['partnershipStatus'];
        $isActive = array_key_exists('isActive', $data)
            ? (!empty($data['isActive']) ? 1 : 0)
            : ($existing['isActive'] ? 1 : 0);

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'UPDATE universities
                 SET slug = :slug,
                     name = :name,
                     official_email = :official_email,
                     official_phone = :official_phone,
                     website_url = :website_url,
                     address = :address,
                     country = :country,
                     partnership_status = :partnership_status,
                     is_active = :is_active
                 WHERE id = :id'
            );
            $stmt->execute([
                ':slug' => $nextSlug,
                ':name' => $nextName,
                ':official_email' => array_key_exists('officialEmail', $data) ? $data['officialEmail'] : $existing['officialEmail'],
                ':official_phone' => array_key_exists('officialPhone', $data) ? $data['officialPhone'] : $existing['officialPhone'],
                ':website_url' => array_key_exists('websiteUrl', $data) ? $data['websiteUrl'] : $existing['websiteUrl'],
                ':address' => array_key_exists('address', $data) ? $data['address'] : $existing['address'],
                ':country' => array_key_exists('country', $data) ? $data['country'] : $existing['country'],
                ':partnership_status' => $partnershipStatus,
                ':is_active' => $isActive,
                ':id' => $dbId,
            ]);

            if (!empty($data['institutionType']) && in_array($data['institutionType'], ['university', 'college', 'specialist_institute', 'edtech_partner'], true)) {
                $opChk = $pdo->prepare('SELECT id FROM institution_onboarding_profiles WHERE university_id = :uid LIMIT 1');
                $opChk->execute([':uid' => $dbId]);
                if ($opChk->fetch()) {
                    $pdo->prepare('UPDATE institution_onboarding_profiles SET institution_type = :itype WHERE university_id = :uid')
                        ->execute([':itype' => $data['institutionType'], ':uid' => $dbId]);
                } else {
                    $pdo->prepare('INSERT INTO institution_onboarding_profiles (university_id, institution_type, onboarding_stage) VALUES (:uid, :itype, :stage)')
                        ->execute([':uid' => $dbId, ':itype' => $data['institutionType'], ':stage' => 'not_started']);
                }
            }

            if ($nextName !== $existing['name']) {
                $syncCourses = $pdo->prepare('UPDATE courses SET university = :uname WHERE university_id = :uid');
                $syncCourses->execute([':uname' => $nextName, ':uid' => $dbId]);
            }

            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        return self::findByPublicId($pdo, $publicId) ?? [];
    }

    public static function delete(PDO $pdo, string $publicId): void
    {
        $existing = self::findByPublicId($pdo, $publicId);
        if (!$existing) {
            throw new RuntimeException('University not found.', 404);
        }

        $dbId = (int) $existing['dbId'];

        $pdo->beginTransaction();
        try {
            // Collect institution admin user IDs linked to this university before removing mappings
            $adminUserStmt = $pdo->prepare(
                'SELECT DISTINCT user_id FROM institution_users WHERE university_id = :uid'
            );
            $adminUserStmt->execute([':uid' => $dbId]);
            $candidateAdminUserIds = array_map('intval', $adminUserStmt->fetchAll(PDO::FETCH_COLUMN));

            // Collect course IDs and offering IDs owned by this university
            $courseStmt = $pdo->prepare('SELECT id FROM courses WHERE university_id = :uid');
            $courseStmt->execute([':uid' => $dbId]);
            $courseIds = array_map('intval', $courseStmt->fetchAll(PDO::FETCH_COLUMN));

            $offeringStmt = $pdo->prepare('SELECT id FROM university_programme_offerings WHERE university_id = :uid');
            $offeringStmt->execute([':uid' => $dbId]);
            $offeringIds = array_map('intval', $offeringStmt->fetchAll(PDO::FETCH_COLUMN));

            if (!empty($courseIds)) {
                $cPlaceholders = implode(',', array_fill(0, count($courseIds), '?'));
                $extraOffStmt = $pdo->prepare(
                    "SELECT id FROM university_programme_offerings WHERE course_id IN ({$cPlaceholders})"
                );
                $extraOffStmt->execute($courseIds);
                $offeringIds = array_values(array_unique(array_merge(
                    $offeringIds,
                    array_map('intval', $extraOffStmt->fetchAll(PDO::FETCH_COLUMN))
                )));
            }

            // 1. Delete receipt_adjustments -> payment_receipts -> course_access_entitlements -> enrollments -> payments
            if (!empty($offeringIds)) {
                $oPlaceholders = implode(',', array_fill(0, count($offeringIds), '?'));
                $pdo->prepare(
                    "DELETE FROM receipt_adjustments
                     WHERE receipt_id IN (
                         SELECT id FROM payment_receipts
                         WHERE university_id = ? OR offering_id IN ({$oPlaceholders})
                     )
                     OR payment_id IN (
                         SELECT id FROM payments
                         WHERE university_id = ? OR offering_id IN ({$oPlaceholders})
                     )"
                )->execute(array_merge([$dbId], $offeringIds, [$dbId], $offeringIds));

                $pdo->prepare(
                    "DELETE FROM payment_receipts WHERE university_id = ? OR offering_id IN ({$oPlaceholders})"
                )->execute(array_merge([$dbId], $offeringIds));

                $pdo->prepare(
                    "DELETE FROM course_access_entitlements WHERE university_id = ? OR offering_id IN ({$oPlaceholders})"
                )->execute(array_merge([$dbId], $offeringIds));

                $pdo->prepare(
                    "DELETE FROM enrollments WHERE university_id = ? OR offering_id IN ({$oPlaceholders})"
                )->execute(array_merge([$dbId], $offeringIds));

                $pdo->prepare(
                    "DELETE FROM payments WHERE university_id = ? OR offering_id IN ({$oPlaceholders})"
                )->execute(array_merge([$dbId], $offeringIds));
            } else {
                $pdo->prepare(
                    'DELETE FROM receipt_adjustments
                     WHERE receipt_id IN (SELECT id FROM payment_receipts WHERE university_id = ?)
                        OR payment_id IN (SELECT id FROM payments WHERE university_id = ?)'
                )->execute([$dbId, $dbId]);
                $pdo->prepare('DELETE FROM payment_receipts WHERE university_id = ?')->execute([$dbId]);
                $pdo->prepare('DELETE FROM course_access_entitlements WHERE university_id = ?')->execute([$dbId]);
                $pdo->prepare('DELETE FROM enrollments WHERE university_id = ?')->execute([$dbId]);
                $pdo->prepare('DELETE FROM payments WHERE university_id = ?')->execute([$dbId]);
            }

            // 2. Delete applications linked to this university's offerings or courses
            if (!empty($offeringIds) && !empty($courseIds)) {
                $oPlaceholders = implode(',', array_fill(0, count($offeringIds), '?'));
                $cPlaceholders = implode(',', array_fill(0, count($courseIds), '?'));
                $pdo->prepare(
                    "DELETE FROM applications WHERE offering_id IN ({$oPlaceholders}) OR course_id IN ({$cPlaceholders})"
                )->execute(array_merge($offeringIds, $courseIds));
            } elseif (!empty($offeringIds)) {
                $oPlaceholders = implode(',', array_fill(0, count($offeringIds), '?'));
                $pdo->prepare("DELETE FROM applications WHERE offering_id IN ({$oPlaceholders})")->execute($offeringIds);
            } elseif (!empty($courseIds)) {
                $cPlaceholders = implode(',', array_fill(0, count($courseIds), '?'));
                $pdo->prepare("DELETE FROM applications WHERE course_id IN ({$cPlaceholders})")->execute($courseIds);
            }

            // 3. Delete certificates, offerings, and courses
            if (!empty($courseIds)) {
                $cPlaceholders = implode(',', array_fill(0, count($courseIds), '?'));
                $pdo->prepare("DELETE FROM certificates WHERE course_id IN ({$cPlaceholders})")->execute($courseIds);
            }
            if (!empty($offeringIds)) {
                $oPlaceholders = implode(',', array_fill(0, count($offeringIds), '?'));
                $pdo->prepare("DELETE FROM university_programme_offerings WHERE id IN ({$oPlaceholders})")->execute($offeringIds);
            }
            if (!empty($courseIds)) {
                $cPlaceholders = implode(',', array_fill(0, count($courseIds), '?'));
                $pdo->prepare("DELETE FROM courses WHERE id IN ({$cPlaceholders})")->execute($courseIds);
            }

            // 4. Delete institution documents, onboarding profile, invitations, and institution_users
            $pdo->prepare('DELETE FROM institution_admin_invitations WHERE university_id = :uid')->execute([':uid' => $dbId]);
            $pdo->prepare('DELETE FROM institution_documents WHERE university_id = :uid')->execute([':uid' => $dbId]);
            $pdo->prepare('DELETE FROM institution_onboarding_profiles WHERE university_id = :uid')->execute([':uid' => $dbId]);
            $pdo->prepare('DELETE FROM institution_users WHERE university_id = :uid')->execute([':uid' => $dbId]);

            // 5. Delete institution_admin user accounts that are no longer tied to any other university
            if (!empty($candidateAdminUserIds)) {
                $stillAssignedStmt = $pdo->prepare(
                    'SELECT 1 FROM institution_users WHERE user_id = :user_id LIMIT 1'
                );
                $deleteUserStmt = $pdo->prepare(
                    "DELETE FROM users WHERE id = :user_id AND role = 'institution_admin' LIMIT 1"
                );
                foreach ($candidateAdminUserIds as $adminUserId) {
                    $stillAssignedStmt->execute([':user_id' => $adminUserId]);
                    if (!$stillAssignedStmt->fetch()) {
                        $deleteUserStmt->execute([':user_id' => $adminUserId]);
                    }
                }
            }

            // 6. Finally delete the university record itself
            $stmt = $pdo->prepare('DELETE FROM universities WHERE id = :id LIMIT 1');
            $stmt->execute([':id' => $dbId]);

            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
