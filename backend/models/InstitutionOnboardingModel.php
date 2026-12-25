<?php

declare(strict_types=1);

class InstitutionOnboardingModel
{
    public const ONBOARDING_STAGES = [
        'registration_received',
        'profile_incomplete',
        'documents_pending',
        'documents_under_review',
        'documents_reupload_required',
        'partnership_pending',
        'partnership_approved',
        'partnership_rejected',
        'admin_provisioning_pending',
        'academic_pending',
        'offerings_under_review',
        'completed',
    ];

    public const INSTITUTION_TYPES = ['university', 'college', 'specialist_institute', 'edtech_partner'];

    public static function getRequiredDocuments(string $institutionType, string $jurisdiction): array
    {
        $base = [
            ['docType' => 'incorporation_registration', 'label' => 'Official Institution Registration / Incorporation Evidence', 'mandatory' => true],
            ['docType' => 'address_proof', 'label' => 'Official Institutional Address Evidence', 'mandatory' => true],
            ['docType' => 'authorized_rep_id', 'label' => 'Authorized Representative Identity & Authorization Letter', 'mandatory' => true],
            ['docType' => 'partnership_agreement', 'label' => 'Signed SkillsPath Partnership Agreement', 'mandatory' => true],
        ];

        $jur = strtolower(trim($jurisdiction));
        if (str_contains($jur, 'india')) {
            $base[] = ['docType' => 'statutory_recognition', 'label' => 'UGC / AICTE / Statutory Recognition Evidence (India)', 'mandatory' => $institutionType !== 'edtech_partner'];
        } elseif (str_contains($jur, 'united kingdom') || str_contains($jur, 'uk')) {
            $base[] = ['docType' => 'statutory_recognition', 'label' => 'OfS / QAA / UK Degree-Awarding Power Evidence', 'mandatory' => $institutionType !== 'edtech_partner'];
        } else {
            $base[] = ['docType' => 'statutory_recognition', 'label' => 'Government or Regulatory Recognition Evidence (Applicable Jurisdiction)', 'mandatory' => $institutionType !== 'edtech_partner'];
        }

        if (in_array($institutionType, ['university', 'college', 'specialist_institute'], true)) {
            $base[] = ['docType' => 'academic_program_auth', 'label' => 'Academic Board / Senate Programme Authorization', 'mandatory' => true];
        }

        return $base;
    }

    public static function buildStageChecklist(array $uni, ?array $profile, array $docs, array $offerings, int $adminCount): array
    {
        $stage = $profile['onboarding_stage'] ?? (($uni['is_active'] ?? false) ? 'academic_pending' : 'profile_incomplete');
        $hasProfile = !empty($uni['official_email']) && !empty($uni['address']) && !empty($profile['registration_number']) && !empty($profile['authorized_rep_name']);
        $verifiedDocs = count(array_filter($docs, static fn(array $d): bool => ($d['verifiedStatus'] ?? '') === 'verified'));
        $approvedOfferings = count(array_filter($offerings, static fn(array $o): bool => !empty($o['isActive']) || ($o['offeringReviewStatus'] ?? '') === 'approved'));

        return [
            ['step' => 1, 'key' => 'registration_received', 'label' => 'Institution Registration Received', 'done' => true],
            ['step' => 2, 'key' => 'profile_incomplete', 'label' => 'Institution Profile Completed', 'done' => $hasProfile],
            ['step' => 3, 'key' => 'documents_submitted', 'label' => 'Verification Documents Submitted', 'done' => count($docs) > 0],
            ['step' => 4, 'key' => 'documents_verified', 'label' => 'Super Admin Document Verification', 'done' => $verifiedDocs >= 3],
            ['step' => 5, 'key' => 'partnership_review', 'label' => 'Partnership Review', 'done' => in_array($uni['partnership_status'] ?? '', ['active', 'provisional'], true) && $verifiedDocs >= 3],
            ['step' => 6, 'key' => 'partnership_decision', 'label' => 'Partnership Decision Approved', 'done' => ($uni['partnership_status'] ?? '') === 'active' && !empty($uni['is_active'])],
            ['step' => 7, 'key' => 'admin_provisioning', 'label' => 'Institution Admin Account Provisioned', 'done' => $adminCount > 0],
            ['step' => 8, 'key' => 'mfa_setup', 'label' => 'Staff MFA Security Configured', 'done' => $adminCount > 0],
            ['step' => 9, 'key' => 'academic_submission', 'label' => 'Academic Programme & Offering Submitted', 'done' => count($offerings) > 0],
            ['step' => 10, 'key' => 'offering_approval', 'label' => 'Super Admin Offering Approval', 'done' => $approvedOfferings > 0],
            ['step' => 11, 'key' => 'completed', 'label' => 'Institution Onboarding Completed', 'done' => $stage === 'completed'],
        ];
    }

    public static function registerInstitution(PDO $pdo, array $data): array
    {
        $name = trim((string) ($data['name'] ?? ''));
        if (mb_strlen($name, 'UTF-8') < 2) {
            throw new DomainException('Official institution name must be at least 2 characters.', 422);
        }

        $dup = $pdo->prepare('SELECT id FROM universities WHERE LOWER(name) = LOWER(:name) LIMIT 1');
        $dup->execute([':name' => $name]);
        if ($dup->fetch()) {
            throw new DomainException('An institution with this name is already registered.', 409);
        }

        $slug = strtolower((string) preg_replace('/[^a-z0-9]+/', '-', $name));
        $slug = trim($slug, '-') ?: ('institution-' . bin2hex(random_bytes(3)));
        $slugDup = $pdo->prepare('SELECT id FROM universities WHERE slug = :slug LIMIT 1');
        $slugDup->execute([':slug' => $slug]);
        if ($slugDup->fetch()) {
            $slug .= '-' . bin2hex(random_bytes(2));
        }

        $instTypeRaw = (string) ($data['institutionType'] ?? 'university');
        $instType = in_array($instTypeRaw, self::INSTITUTION_TYPES, true)
            ? $instTypeRaw
            : 'university';
        $country = trim((string) ($data['country'] ?? 'India')) ?: 'India';
        $univPublicId = 'univ-' . bin2hex(random_bytes(6));
        $onbPublicId = 'onb-' . bin2hex(random_bytes(6));

        $pdo->beginTransaction();
        try {
            // Security invariant: Newly registered institutions ALWAYS start provisional & inactive (is_active = 0)
            $uStmt = $pdo->prepare(
                "INSERT INTO universities (
                    public_id, slug, name, official_email, official_phone, website_url,
                    address, country, partnership_status, is_active
                 ) VALUES (
                    :pid, :slug, :name, :email, :phone, :web,
                    :addr, :country, 'provisional', 0
                 )"
            );
            $uStmt->execute([
                ':pid' => $univPublicId,
                ':slug' => substr($slug, 0, 120),
                ':name' => $name,
                ':email' => trim((string) ($data['officialEmail'] ?? '')),
                ':phone' => trim((string) ($data['officialPhone'] ?? '')),
                ':web' => trim((string) ($data['websiteUrl'] ?? '')),
                ':addr' => trim((string) ($data['address'] ?? '')),
                ':country' => $country,
            ]);
            $univDbId = (int) $pdo->lastInsertId();

            $pStmt = $pdo->prepare(
                "INSERT INTO institution_onboarding_profiles (
                    public_id, university_id, institution_type, description, jurisdiction_country,
                    registration_number, authorized_rep_name, authorized_rep_email, authorized_rep_phone,
                    onboarding_stage, onboarding_remarks
                 ) VALUES (
                    :pid, :uid, :itype, :descr, :jur,
                    :regno, :rep_name, :rep_email, :rep_phone,
                    'documents_pending', 'Registration received. Pending document submission and Super Admin verification.'
                 )"
            );
            $pStmt->execute([
                ':pid' => $onbPublicId,
                ':uid' => $univDbId,
                ':itype' => $instType,
                ':descr' => trim((string) ($data['description'] ?? '')) ?: null,
                ':jur' => $country,
                ':regno' => trim((string) ($data['registrationNumber'] ?? '')) ?: null,
                ':rep_name' => trim((string) ($data['authorizedRepName'] ?? '')) ?: null,
                ':rep_email' => trim((string) ($data['authorizedRepEmail'] ?? '')) ?: null,
                ':rep_phone' => trim((string) ($data['authorizedRepPhone'] ?? '')) ?: null,
            ]);

            $pdo->commit();
            return self::getOnboardingState($pdo, $univDbId);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function getOnboardingState(PDO $pdo, int $universityDbId): array
    {
        $uStmt = $pdo->prepare('SELECT * FROM universities WHERE id = :id LIMIT 1');
        $uStmt->execute([':id' => $universityDbId]);
        $uni = $uStmt->fetch();
        if (!$uni) {
            throw new RuntimeException('Institution not found.', 404);
        }

        $pStmt = $pdo->prepare('SELECT * FROM institution_onboarding_profiles WHERE university_id = :uid LIMIT 1');
        $pStmt->execute([':uid' => $universityDbId]);
        $profile = $pStmt->fetch() ?: null;

        $dStmt = $pdo->prepare(
            'SELECT * FROM institution_documents WHERE university_id = :uid ORDER BY is_current DESC, version_no DESC, id DESC'
        );
        $dStmt->execute([':uid' => $universityDbId]);
        $docs = array_map(static fn(array $d): array => [
            'id' => $d['public_id'],
            'docType' => $d['doc_type'],
            'fileName' => $d['file_name'],
            'mimeType' => $d['mime_type'],
            'byteSize' => (int) $d['byte_size'],
            'versionNo' => (int) $d['version_no'],
            'isCurrent' => (bool) $d['is_current'],
            'verifiedStatus' => $d['verified_status'],
            'reviewerRemarks' => $d['reviewer_remarks'] ?? '',
            'reviewedAt' => !empty($d['reviewed_at']) ? gmdate('c', strtotime((string) $d['reviewed_at']) ?: time()) : null,
            'createdAt' => gmdate('c', strtotime((string) $d['created_at']) ?: time()),
        ], $dStmt->fetchAll());

        $oStmt = $pdo->prepare(
            'SELECT o.public_id, o.offering_code, o.intake_label, o.study_mode, o.currency, o.fee_amount,
                    o.is_active, o.offering_review_status, o.review_remarks,
                    c.slug AS course_slug, c.title AS course_title, c.duration_months
             FROM university_programme_offerings o
             INNER JOIN courses c ON c.id = o.course_id
             WHERE o.university_id = :uid
             ORDER BY o.id DESC'
        );
        $oStmt->execute([':uid' => $universityDbId]);
        $offerings = array_map(static fn(array $o): array => [
            'id' => $o['public_id'],
            'offeringCode' => $o['offering_code'],
            'courseSlug' => $o['course_slug'],
            'courseTitle' => $o['course_title'],
            'durationMonths' => (int) $o['duration_months'],
            'intakeLabel' => $o['intake_label'],
            'studyMode' => $o['study_mode'],
            'currency' => $o['currency'],
            'feeAmount' => (float) $o['fee_amount'],
            'isActive' => (bool) $o['is_active'],
            'offeringReviewStatus' => $o['offering_review_status'] ?? 'sample',
            'reviewRemarks' => $o['review_remarks'] ?? '',
        ], $oStmt->fetchAll());

        $aStmt = $pdo->prepare("SELECT COUNT(*) FROM institution_users WHERE university_id = :uid AND status = 'active'");
        $aStmt->execute([':uid' => $universityDbId]);
        $adminCount = (int) $aStmt->fetchColumn();

        $instType = $profile['institution_type'] ?? 'university';
        $jurisdiction = $profile['jurisdiction_country'] ?? ($uni['country'] ?? 'India');

        return [
            'universityId' => $uni['public_id'],
            'name' => $uni['name'],
            'country' => $uni['country'] ?? '',
            'officialEmail' => $uni['official_email'] ?? '',
            'officialPhone' => $uni['official_phone'] ?? '',
            'websiteUrl' => $uni['website_url'] ?? '',
            'address' => $uni['address'] ?? '',
            'partnershipStatus' => $uni['partnership_status'],
            'isActive' => (bool) $uni['is_active'],
            'institutionType' => $instType,
            'description' => $profile['description'] ?? '',
            'jurisdictionCountry' => $jurisdiction,
            'registrationNumber' => $profile['registration_number'] ?? '',
            'authorizedRepName' => $profile['authorized_rep_name'] ?? '',
            'authorizedRepEmail' => $profile['authorized_rep_email'] ?? '',
            'authorizedRepPhone' => $profile['authorized_rep_phone'] ?? '',
            'onboardingStage' => $profile['onboarding_stage'] ?? 'profile_incomplete',
            'onboardingRemarks' => $profile['onboarding_remarks'] ?? '',
            'adminCount' => $adminCount,
            'requiredDocuments' => self::getRequiredDocuments($instType, $jurisdiction),
            'documents' => $docs,
            'offerings' => $offerings,
            'checklist' => self::buildStageChecklist($uni, $profile, $docs, $offerings, $adminCount),
        ];
    }

    public static function listAllForSuperAdmin(PDO $pdo): array
    {
        $ids = $pdo->query('SELECT id FROM universities ORDER BY id ASC')->fetchAll(PDO::FETCH_COLUMN);
        return array_map(fn($id): array => self::getOnboardingState($pdo, (int) $id), $ids);
    }

    public static function updateProfile(PDO $pdo, int $universityDbId, array $data): array
    {
        $uStmt = $pdo->prepare('SELECT * FROM universities WHERE id = :id LIMIT 1');
        $uStmt->execute([':id' => $universityDbId]);
        $uni = $uStmt->fetch();
        if (!$uni) {
            throw new RuntimeException('Institution not found.', 404);
        }

        $pdo->prepare(
            'UPDATE universities
             SET official_email = COALESCE(:email, official_email),
                 official_phone = COALESCE(:phone, official_phone),
                 website_url = COALESCE(:web, website_url),
                 address = COALESCE(:addr, address),
                 country = COALESCE(:country, country)
             WHERE id = :id'
        )->execute([
            ':email' => array_key_exists('officialEmail', $data) ? trim((string) $data['officialEmail']) : null,
            ':phone' => array_key_exists('officialPhone', $data) ? trim((string) $data['officialPhone']) : null,
            ':web' => array_key_exists('websiteUrl', $data) ? trim((string) $data['websiteUrl']) : null,
            ':addr' => array_key_exists('address', $data) ? trim((string) $data['address']) : null,
            ':country' => array_key_exists('country', $data) ? trim((string) $data['country']) : null,
            ':id' => $universityDbId,
        ]);

        $exists = $pdo->prepare('SELECT id FROM institution_onboarding_profiles WHERE university_id = :uid LIMIT 1');
        $exists->execute([':uid' => $universityDbId]);
        $instTypeRaw = (string) ($data['institutionType'] ?? 'university');
        $instType = in_array($instTypeRaw, self::INSTITUTION_TYPES, true)
            ? $instTypeRaw
            : 'university';

        if ($exists->fetch()) {
            $pdo->prepare(
                'UPDATE institution_onboarding_profiles
                 SET institution_type = :itype,
                     description = COALESCE(:descr, description),
                     jurisdiction_country = COALESCE(:jur, jurisdiction_country),
                     registration_number = COALESCE(:regno, registration_number),
                     authorized_rep_name = COALESCE(:rep_name, authorized_rep_name),
                     authorized_rep_email = COALESCE(:rep_email, authorized_rep_email),
                     authorized_rep_phone = COALESCE(:rep_phone, authorized_rep_phone)
                 WHERE university_id = :uid'
            )->execute([
                ':itype' => $instType,
                ':descr' => $data['description'] ?? null,
                ':jur' => $data['jurisdictionCountry'] ?? null,
                ':regno' => $data['registrationNumber'] ?? null,
                ':rep_name' => $data['authorizedRepName'] ?? null,
                ':rep_email' => $data['authorizedRepEmail'] ?? null,
                ':rep_phone' => $data['authorizedRepPhone'] ?? null,
                ':uid' => $universityDbId,
            ]);
        } else {
            $pdo->prepare(
                "INSERT INTO institution_onboarding_profiles (
                    public_id, university_id, institution_type, description, jurisdiction_country,
                    registration_number, authorized_rep_name, authorized_rep_email, authorized_rep_phone, onboarding_stage
                 ) VALUES (:pid, :uid, :itype, :descr, :jur, :regno, :rep_name, :rep_email, :rep_phone, 'documents_pending')"
            )->execute([
                ':pid' => 'onb-' . bin2hex(random_bytes(6)),
                ':uid' => $universityDbId,
                ':itype' => $instType,
                ':descr' => $data['description'] ?? null,
                ':jur' => $data['jurisdictionCountry'] ?? ($uni['country'] ?? 'India'),
                ':regno' => $data['registrationNumber'] ?? null,
                ':rep_name' => $data['authorizedRepName'] ?? null,
                ':rep_email' => $data['authorizedRepEmail'] ?? null,
                ':rep_phone' => $data['authorizedRepPhone'] ?? null,
            ]);
        }

        return self::getOnboardingState($pdo, $universityDbId);
    }

    public static function updateOnboardingStage(PDO $pdo, int $universityDbId, string $stage, string $remarks, int $reviewerId): array
    {
        if (!in_array($stage, self::ONBOARDING_STAGES, true)) {
            throw new DomainException('Invalid onboarding stage.', 422);
        }

        $exists = $pdo->prepare('SELECT id FROM institution_onboarding_profiles WHERE university_id = :uid LIMIT 1');
        $exists->execute([':uid' => $universityDbId]);
        if ($exists->fetch()) {
            $pdo->prepare(
                'UPDATE institution_onboarding_profiles
                 SET onboarding_stage = :stage, onboarding_remarks = :rem, reviewed_by_user_id = :rev, reviewed_at = UTC_TIMESTAMP()
                 WHERE university_id = :uid'
            )->execute([':stage' => $stage, ':rem' => $remarks, ':rev' => $reviewerId, ':uid' => $universityDbId]);
        } else {
            $pdo->prepare(
                'INSERT INTO institution_onboarding_profiles (public_id, university_id, onboarding_stage, onboarding_remarks, reviewed_by_user_id, reviewed_at)
                 VALUES (:pid, :uid, :stage, :rem, :rev, UTC_TIMESTAMP())'
            )->execute([':pid' => 'onb-' . bin2hex(random_bytes(6)), ':uid' => $universityDbId, ':stage' => $stage, ':rem' => $remarks, ':rev' => $reviewerId]);
        }

        return self::getOnboardingState($pdo, $universityDbId);
    }
}
