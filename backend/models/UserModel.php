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
            'fullName' => $row['full_name'],
            'email' => $row['email'],
            'countryCode' => $row['country_code'],
            'phone' => $row['phone'] ?? '',
            'city' => $row['city'] ?? '',
            'highestQualification' => $row['highest_qualification'] ?? '',
            'institution' => $row['institution'] ?? '',
            'graduationYear' => $row['graduation_year'] ?? '',
            'percentageOrGpa' => $row['percentage_or_gpa'] ?? '',
            'workExperienceYears' => $row['work_experience_years'] ?? '',
            'status' => $row['status'],
            'lastLoginAt' => $row['last_login_at'] ?? null,
            'createdAt' => $row['created_at'] ?? null,
            'updatedAt' => $row['updated_at'] ?? null,
        ];
    }

    public static function toApiResponse(array $publicUser): array
    {
        unset($publicUser['dbId']);
        return $publicUser;
    }

    public static function computeCompletion(array $publicUser): array
    {
        $checks = [
            'Full Name' => trim((string) ($publicUser['fullName'] ?? '')) !== '',
            'Country' => trim((string) ($publicUser['countryCode'] ?? '')) !== '',
            'Phone Number' => trim((string) ($publicUser['phone'] ?? '')) !== '',
            'City' => trim((string) ($publicUser['city'] ?? '')) !== '',
            'Highest Qualification' => trim((string) ($publicUser['highestQualification'] ?? '')) !== '',
            'Institution Name' => trim((string) ($publicUser['institution'] ?? '')) !== '',
            'Graduation Year' => trim((string) ($publicUser['graduationYear'] ?? '')) !== '',
            'Score / GPA' => trim((string) ($publicUser['percentageOrGpa'] ?? '')) !== '',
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
            'SELECT id, public_id, role, full_name, email, password_hash, country_code, phone,
                    city, highest_qualification, institution, graduation_year,
                    percentage_or_gpa, work_experience_years, status, last_login_at,
                    created_at, updated_at
             FROM users
             WHERE email = :email
             LIMIT 1'
        );
        $stmt->execute([':email' => strtolower(trim($email))]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function findPublicById(PDO $pdo, int $dbId): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT id, public_id, role, full_name, email, country_code, phone,
                    city, highest_qualification, institution, graduation_year,
                    percentage_or_gpa, work_experience_years, status, last_login_at,
                    created_at, updated_at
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
            'INSERT INTO users (public_id, role, full_name, email, password_hash, country_code, phone, status)
             VALUES (:public_id, :role, :full_name, :email, :password_hash, :country_code, :phone, :status)'
        );
        $stmt->execute([
            ':public_id' => $publicId,
            ':role' => 'student',
            ':full_name' => $data['full_name'],
            ':email' => $data['email'],
            ':password_hash' => $passwordHash,
            ':country_code' => $data['country_code'],
            ':phone' => $data['phone'],
            ':status' => 'active',
        ]);

        $newId = (int) $pdo->lastInsertId();
        return self::findPublicById($pdo, $newId) ?? [];
    }

    public static function touchLastLogin(PDO $pdo, int $dbId): void
    {
        $stmt = $pdo->prepare('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = :id');
        $stmt->execute([':id' => $dbId]);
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
}
