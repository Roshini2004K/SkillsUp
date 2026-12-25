<?php

declare(strict_types=1);

class UserModel
{
    public static function formatPublicUser(array $row): array
    {
        return [
            'id' => $row['public_id'],
            'dbId' => (int) $row['id'],
            'role' => $row['role'],
            'isSuperAdmin' => !empty($row['is_super_admin']) && $row['role'] === 'admin',
            'totpEnabled' => !empty($row['totp_enabled']),
            'totpVerifiedAt' => $row['totp_verified_at'] ?? null,
            'fullName' => $row['full_name'],
            'email' => $row['email'],
            'emailVerified' => !empty($row['email_verified_at']),
            'emailVerifiedAt' => $row['email_verified_at'] ?? null,
            'countryCode' => $row['country_code'],
            'phone' => $row['phone'] ?? '',
            'normalizedPhone' => $row['normalized_phone'] ?? '',
            'mobileVerified' => !empty($row['mobile_verified_at']),
            'mobileVerifiedAt' => $row['mobile_verified_at'] ?? null,
            'googleLinked' => !empty($row['google_sub']),
            'hasPassword' => isset($row['password_hash']) ? ($row['password_hash'] !== '') : !empty($row['has_password']),
            'passwordlessEnabled' => !empty($row['passwordless_enabled']),
            'signupMethod' => $row['signup_method'] ?? 'email',
            'city' => $row['city'] ?? '',
            'highestQualification' => $row['highest_qualification'] ?? '',
            'institution' => $row['institution'] ?? '',
            'graduationYear' => $row['graduation_year'] ?? '',
            'percentageOrGpa' => $row['percentage_or_gpa'] ?? '',
            'workExperienceYears' => $row['work_experience_years'] ?? '',
            'dateOfBirth' => $row['date_of_birth'] ?? '',
            'gender' => $row['gender'] ?? '',
            'addressLine' => $row['address_line'] ?? '',
            'stateRegion' => $row['state_region'] ?? '',
            'postalCode' => $row['postal_code'] ?? '',
            'fieldOfStudy' => $row['field_of_study'] ?? '',
            'employmentStatus' => $row['employment_status'] ?? '',
            'status' => $row['status'],
            'authProvider' => $row['auth_provider'] ?? 'local',
            'termsAcceptedAt' => $row['terms_accepted_at'] ?? null,
            'lastLoginAt' => $row['last_login_at'] ?? null,
            'lockedUntil' => $row['locked_until'] ?? null,
            'createdAt' => $row['created_at'] ?? null,
            'updatedAt' => $row['updated_at'] ?? null,
        ];
    }

    public static function isPrivilegedStaffRole(?string $role): bool
    {
        return in_array((string) $role, ['admin', 'institution_admin'], true);
    }

    public static function getActiveInstitutionAssignment(PDO $pdo, int $userId): ?array
    {
        $stmt = $pdo->prepare(
            "SELECT iu.id AS assignment_id, iu.public_id AS assignment_public_id,
                    iu.university_id, iu.title, iu.is_primary, iu.status AS assignment_status,
                    u.public_id AS university_public_id, u.slug AS university_slug,
                    u.name AS university_name, u.country AS university_country,
                    u.official_email AS university_email, u.official_phone AS university_phone,
                    u.address AS university_address, u.website_url AS university_website,
                    u.partnership_status, u.is_active AS university_is_active
             FROM institution_users iu
             INNER JOIN universities u ON u.id = iu.university_id
             WHERE iu.user_id = :uid
               AND iu.status = 'active'
             ORDER BY iu.is_primary DESC, iu.id ASC
             LIMIT 1"
        );
        $stmt->execute([':uid' => $userId]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        return [
            'assignmentId' => $row['assignment_public_id'],
            'universityDbId' => (int) $row['university_id'],
            'universityId' => $row['university_public_id'],
            'slug' => $row['university_slug'],
            'name' => $row['university_name'],
            'country' => $row['university_country'] ?? 'India',
            'officialEmail' => $row['university_email'] ?? '',
            'officialPhone' => $row['university_phone'] ?? '',
            'address' => $row['university_address'] ?? '',
            'websiteUrl' => $row['university_website'] ?? '',
            'partnershipStatus' => $row['partnership_status'] ?? 'active',
            'title' => $row['title'],
            'isPrimary' => !empty($row['is_primary']),
            'status' => $row['assignment_status'],
            'universityIsActive' => !empty($row['university_is_active']),
        ];
    }

    public static function toApiResponse(array $publicUser): array
    {
        unset($publicUser['dbId']);
        if (isset($publicUser['assignedInstitution']) && is_array($publicUser['assignedInstitution'])) {
            unset($publicUser['assignedInstitution']['universityDbId']);
        }
        unset($publicUser['institutionDbId']);
        return $publicUser;
    }

    public static function computeCompletion(array $publicUser): array
    {
        $institutionText = is_string($publicUser['institution'] ?? null) ? trim($publicUser['institution']) : '';
        // Core candidate profile fields; mobile number, gender, field of study, GPA, and career details remain optional.
        $checks = [
            'Full Name' => trim((string) ($publicUser['fullName'] ?? '')) !== '',
            'Email' => trim((string) ($publicUser['email'] ?? '')) !== '',
            'Date of Birth' => trim((string) ($publicUser['dateOfBirth'] ?? '')) !== '',
            'Address' => trim((string) ($publicUser['addressLine'] ?? '')) !== '',
            'City' => trim((string) ($publicUser['city'] ?? '')) !== '',
            'State / Province' => trim((string) ($publicUser['stateRegion'] ?? '')) !== '',
            'Country' => trim((string) ($publicUser['countryCode'] ?? '')) !== '',
            'Postal Code' => trim((string) ($publicUser['postalCode'] ?? '')) !== '',
            'Highest Qualification' => trim((string) ($publicUser['highestQualification'] ?? '')) !== '',
            'Institution Name' => $institutionText !== '',
            'Graduation Year' => trim((string) ($publicUser['graduationYear'] ?? '')) !== '',
        ];

        $done = 0;
        $missing = [];
        foreach ($checks as $label => $ok) {
            if ($ok) {
                $done++;
            } else {
                $missing[] = $label;
            }
        }

        return [
            'percent' => (int) round(($done / count($checks)) * 100),
            'missing' => $missing,
        ];
    }

    public static function findByEmail(PDO $pdo, string $email): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT id, public_id, role, is_super_admin, full_name, email, email_verified_at, google_sub, password_hash,
                    passwordless_enabled, totp_secret_enc, totp_enabled, totp_verified_at, auth_provider, signup_method,
                    country_code, phone, mobile_verified_at, normalized_phone, verified_phone_key,
                    city, highest_qualification, institution, graduation_year,
                    percentage_or_gpa, work_experience_years, date_of_birth, gender, address_line, state_region, postal_code,
                    field_of_study, employment_status, status, terms_accepted_at,
                    last_login_at, last_login_ip, last_login_user_agent, failed_login_attempts, locked_until, last_failed_login_at,
                    created_at, updated_at
             FROM users
             WHERE email = :email
             LIMIT 1'
        );
        $stmt->execute([':email' => strtolower(trim($email))]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function findById(PDO $pdo, int $dbId): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT id, public_id, role, is_super_admin, full_name, email, email_verified_at, google_sub, password_hash,
                    passwordless_enabled, totp_secret_enc, totp_enabled, totp_verified_at, auth_provider, signup_method,
                    country_code, phone, mobile_verified_at, normalized_phone, verified_phone_key,
                    city, highest_qualification, institution, graduation_year,
                    percentage_or_gpa, work_experience_years, date_of_birth, gender, address_line, state_region, postal_code,
                    field_of_study, employment_status, status, terms_accepted_at,
                    last_login_at, last_login_ip, last_login_user_agent, failed_login_attempts, locked_until, last_failed_login_at,
                    created_at, updated_at
             FROM users
             WHERE id = :id
             LIMIT 1'
        );
        $stmt->execute([':id' => $dbId]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function findByGoogleSubOrEmail(PDO $pdo, string $googleSub, string $email): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT id, public_id, role, is_super_admin, full_name, email, google_sub, password_hash,
                    totp_enabled, totp_verified_at, auth_provider,
                    country_code, phone, city, highest_qualification, institution, graduation_year,
                    percentage_or_gpa, work_experience_years, date_of_birth, gender, address_line, state_region, postal_code,
                    field_of_study, employment_status, status, terms_accepted_at,
                    last_login_at, failed_login_attempts, locked_until, created_at, updated_at
             FROM users
             WHERE google_sub = :google_sub OR email = :email
             ORDER BY (google_sub = :google_sub_ord) DESC
             LIMIT 1'
        );
        $stmt->execute([
            ':google_sub' => $googleSub,
            ':email' => strtolower(trim($email)),
            ':google_sub_ord' => $googleSub,
        ]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function findByGoogleSub(PDO $pdo, string $googleSub): ?array
    {
        if (trim($googleSub) === '') {
            return null;
        }
        $stmt = $pdo->prepare(
            'SELECT id, public_id, role, is_super_admin, full_name, email, email_verified_at, google_sub, password_hash,
                    passwordless_enabled, totp_enabled, totp_verified_at, auth_provider, signup_method,
                    country_code, phone, mobile_verified_at, normalized_phone, verified_phone_key,
                    city, highest_qualification, institution, graduation_year,
                    percentage_or_gpa, work_experience_years, date_of_birth, gender, address_line, state_region, postal_code,
                    field_of_study, employment_status, status, terms_accepted_at,
                    last_login_at, failed_login_attempts, locked_until, created_at, updated_at
             FROM users
             WHERE google_sub = :google_sub
             LIMIT 1'
        );
        $stmt->execute([':google_sub' => trim($googleSub)]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function findByNormalizedPhone(PDO $pdo, string $normalizedPhone): ?array
    {
        if (trim($normalizedPhone) === '') {
            return null;
        }
        $digitsOnly = preg_replace('/\D+/', '', $normalizedPhone) ?? '';
        $stmt = $pdo->prepare(
            "SELECT id, public_id, role, is_super_admin, full_name, email, email_verified_at, google_sub, password_hash,
                    passwordless_enabled, totp_enabled, totp_verified_at, auth_provider, signup_method,
                    country_code, phone, mobile_verified_at, normalized_phone, verified_phone_key,
                    city, highest_qualification, institution, graduation_year,
                    percentage_or_gpa, work_experience_years, date_of_birth, gender, address_line, state_region, postal_code,
                    field_of_study, employment_status, status, terms_accepted_at,
                    last_login_at, failed_login_attempts, locked_until, created_at, updated_at
             FROM users
             WHERE verified_phone_key = :vp
                OR normalized_phone = :np
                OR REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '(', ''), ')', '') = :np_raw
                OR REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '(', ''), ')', '') = :digits
             ORDER BY (verified_phone_key IS NOT NULL) DESC, id ASC
             LIMIT 1"
        );
        $stmt->execute([
            ':vp' => $normalizedPhone,
            ':np' => $normalizedPhone,
            ':np_raw' => $normalizedPhone,
            ':digits' => $digitsOnly,
        ]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function findPublicById(PDO $pdo, int $dbId): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT id, public_id, role, is_super_admin, totp_enabled, totp_verified_at,
                    full_name, email, email_verified_at, google_sub, (password_hash <> \'\') AS has_password,
                    passwordless_enabled, auth_provider, signup_method,
                    country_code, phone, mobile_verified_at, normalized_phone,
                    city, highest_qualification, institution, graduation_year,
                    percentage_or_gpa, work_experience_years, date_of_birth, gender, address_line, state_region, postal_code,
                    field_of_study, employment_status, status, terms_accepted_at,
                    last_login_at, locked_until, created_at, updated_at
             FROM users
             WHERE id = :id
             LIMIT 1'
        );
        $stmt->execute([':id' => $dbId]);
        $row = $stmt->fetch();
        return $row ? self::formatPublicUser($row) : null;
    }

    public static function createStudent(PDO $pdo, array $data): array
    {
        $publicId = 'stu-' . bin2hex(random_bytes(6));
        $passwordHash = password_hash($data['password'], PASSWORD_DEFAULT);

        $stmt = $pdo->prepare(
            'INSERT INTO users (
                public_id, role, is_super_admin, full_name, email, password_hash, auth_provider,
                signup_method, country_code, phone, status, terms_accepted_at, last_login_at
             ) VALUES (
                :public_id, :role, 0, :full_name, :email, :password_hash, :auth_provider,
                :signup_method, :country_code, :phone, :status, UTC_TIMESTAMP(), UTC_TIMESTAMP()
             )'
        );
        $stmt->execute([
            ':public_id' => $publicId,
            ':role' => 'student',
            ':full_name' => $data['full_name'],
            ':email' => $data['email'],
            ':password_hash' => $passwordHash,
            ':auth_provider' => 'local',
            ':signup_method' => 'email',
            ':country_code' => $data['country_code'] ?? 'IN',
            ':phone' => $data['phone'] ?? '',
            ':status' => 'active',
        ]);

        $newId = (int) $pdo->lastInsertId();
        return self::findPublicById($pdo, $newId) ?? [];
    }

    public static function createGoogleStudent(PDO $pdo, array $data): array
    {
        $publicId = 'stu-' . bin2hex(random_bytes(6));
        $stmt = $pdo->prepare(
            'INSERT INTO users (
                public_id, role, is_super_admin, full_name, email, google_sub, password_hash, auth_provider,
                country_code, phone, status, terms_accepted_at
             ) VALUES (
                :public_id, :role, 0, :full_name, :email, :google_sub, :password_hash, :auth_provider,
                :country_code, :phone, :status, UTC_TIMESTAMP()
             )'
        );
        $stmt->execute([
            ':public_id' => $publicId,
            ':role' => 'student',
            ':full_name' => $data['full_name'],
            ':email' => strtolower(trim($data['email'])),
            ':google_sub' => $data['google_sub'],
            ':password_hash' => '',
            ':auth_provider' => 'google',
            ':country_code' => $data['country_code'] ?? 'IN',
            ':phone' => '',
            ':status' => 'active',
        ]);

        $newId = (int) $pdo->lastInsertId();
        return self::findPublicById($pdo, $newId) ?? [];
    }

    public static function linkGoogleSub(PDO $pdo, int $dbId, string $googleSub, string $currentProvider): void
    {
        $nextProvider = $currentProvider === 'local' ? 'both' : ($currentProvider === 'both' ? 'both' : 'google');
        $stmt = $pdo->prepare(
            'UPDATE users SET google_sub = :google_sub, auth_provider = :auth_provider WHERE id = :id'
        );
        $stmt->execute([
            ':google_sub' => $googleSub,
            ':auth_provider' => $nextProvider,
            ':id' => $dbId,
        ]);
    }

    public static function touchLastLogin(PDO $pdo, int $dbId): void
    {
        $stmt = $pdo->prepare(
            'UPDATE users
             SET last_login_at = UTC_TIMESTAMP(),
                 failed_login_attempts = 0,
                 locked_until = NULL
             WHERE id = :id'
        );
        $stmt->execute([':id' => $dbId]);
    }

    public static function recordFailedLogin(
        PDO $pdo,
        int $dbId,
        int $maxAttempts = 5,
        int $lockSeconds = 900
    ): array {
        $stmt = $pdo->prepare(
            'SELECT failed_login_attempts, last_failed_login_at, locked_until FROM users WHERE id = :id LIMIT 1'
        );
        $stmt->execute([':id' => $dbId]);
        $row = $stmt->fetch();
        if (!$row) {
            return ['attempts' => 0, 'locked' => false];
        }

        $now = time();
        $lastFailedTs = !empty($row['last_failed_login_at']) ? strtotime((string) $row['last_failed_login_at'] . ' UTC') : 0;
        $attempts = ($lastFailedTs && ($now - $lastFailedTs) <= $lockSeconds)
            ? ((int) $row['failed_login_attempts'] + 1)
            : 1;

        $lockedUntilSql = null;
        $isLocked = false;
        if ($attempts >= $maxAttempts) {
            $lockedUntilSql = gmdate('Y-m-d H:i:s', $now + $lockSeconds);
            $isLocked = true;
        }

        $upd = $pdo->prepare(
            'UPDATE users
             SET failed_login_attempts = :attempts,
                 locked_until = :locked_until,
                 last_failed_login_at = UTC_TIMESTAMP()
             WHERE id = :id'
        );
        $upd->execute([
            ':attempts' => $attempts,
            ':locked_until' => $lockedUntilSql,
            ':id' => $dbId,
        ]);

        return ['attempts' => $attempts, 'locked' => $isLocked];
    }

    public static function clearFailedLogins(PDO $pdo, int $dbId): void
    {
        $stmt = $pdo->prepare(
            'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = :id'
        );
        $stmt->execute([':id' => $dbId]);
    }

    public static function isAccountLocked(array $userRow): int
    {
        if (empty($userRow['locked_until'])) {
            return 0;
        }
        $lockedTs = strtotime((string) $userRow['locked_until'] . ' UTC');
        if ($lockedTs !== false && $lockedTs > time()) {
            return $lockedTs - time();
        }
        return 0;
    }

    public static function updateProfile(PDO $pdo, int $dbId, array $fields): ?array
    {
        if (empty($fields)) {
            return self::findPublicById($pdo, $dbId);
        }

        $sets = [];
        $params = [':id' => $dbId];
        foreach ($fields as $col => $val) {
            $param = ':set_' . $col;
            $sets[] = "`{$col}` = {$param}";
            $params[$param] = $val;
        }

        $sql = 'UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = :id';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        return self::findPublicById($pdo, $dbId);
    }

    public static function updatePassword(PDO $pdo, int $dbId, string $newPassword): void
    {
        $hash = password_hash($newPassword, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare(
            "UPDATE users
             SET password_hash = :hash,
                 auth_provider = CASE WHEN auth_provider = 'google' THEN 'both' ELSE auth_provider END
             WHERE id = :id"
        );
        $stmt->execute([':hash' => $hash, ':id' => $dbId]);
    }
}
