<?php

declare(strict_types=1);

require_once __DIR__ . '/ApplicationModel.php';
require_once __DIR__ . '/PaymentModel.php';
require_once __DIR__ . '/EnrollmentModel.php';
require_once __DIR__ . '/AuditLogModel.php';

class AdminUserModel
{
    public static function listUsers(
        PDO $pdo,
        string $q = '',
        string $roleFilter = 'all',
        string $statusFilter = 'all',
        bool $includeFinancials = true
    ): array {
        $paymentCountSelect = $includeFinancials
            ? '(SELECT COUNT(*) FROM payments p WHERE p.user_id = u.id) AS payment_count,'
            : '';

        $sql = "SELECT u.id, u.public_id, u.role, u.is_super_admin, u.totp_enabled, u.full_name, u.email,
                       u.auth_provider, u.country_code, u.phone, u.city, u.status, u.last_login_at, u.created_at,
                       (SELECT COUNT(*) FROM applications a WHERE a.user_id = u.id) AS application_count,
                       {$paymentCountSelect}
                       (SELECT COUNT(*) FROM enrollments e
                        INNER JOIN applications ea ON ea.id = e.application_id
                        INNER JOIN payments ep ON ep.id = e.payment_id
                        WHERE e.user_id = u.id AND ea.status = 'enrolled' AND ep.status = 'succeeded') AS enrolment_count,
                       (SELECT COUNT(*) FROM saved_courses sc WHERE sc.user_id = u.id) AS saved_count,
                       (SELECT COUNT(*) FROM leads l WHERE l.user_id = u.id OR LOWER(l.email) = LOWER(u.email)) AS lead_count,
                       (SELECT COUNT(*) FROM contact_messages cm WHERE cm.user_id = u.id OR LOWER(cm.email) = LOWER(u.email)) AS message_count
                FROM users u";

        $where = [];
        $params = [];
        if ($q !== '') {
            $where[] = '(u.full_name LIKE :q1 OR u.email LIKE :q2 OR u.public_id LIKE :q3 OR u.city LIKE :q4)';
            $term = '%' . $q . '%';
            $params[':q1'] = $term;
            $params[':q2'] = $term;
            $params[':q3'] = $term;
            $params[':q4'] = $term;
        }
        if (in_array($roleFilter, ['student', 'admin', 'institution_admin'], true)) {
            $where[] = 'u.role = :role';
            $params[':role'] = $roleFilter;
        }
        if (in_array($statusFilter, ['active', 'pending_verification', 'suspended'], true)) {
            $where[] = 'u.status = :status';
            $params[':status'] = $statusFilter;
        }
        if (!empty($where)) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY u.created_at DESC, u.id DESC LIMIT 250';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        return array_map(static function (array $r) use ($includeFinancials): array {
            $appCount = (int) $r['application_count'];
            $enrCount = (int) $r['enrolment_count'];
            $classification = 'Registered User';
            if ($r['role'] === 'admin') {
                $classification = !empty($r['is_super_admin']) ? 'Super Admin' : 'Administrator';
            } elseif ($r['role'] === 'institution_admin') {
                $classification = 'Institution Administrator';
            } elseif ($enrCount > 0) {
                $classification = 'Confirmed Enrolled Student';
            } elseif ($appCount > 0) {
                $classification = 'Applicant';
            }

            $item = [
                'id' => $r['public_id'],
                'role' => $r['role'],
                'isSuperAdmin' => !empty($r['is_super_admin']) && $r['role'] === 'admin',
                'totpEnabled' => !empty($r['totp_enabled']),
                'classification' => $classification,
                'fullName' => $r['full_name'],
                'email' => $r['email'],
                'authProvider' => $r['auth_provider'] ?? 'local',
                'countryCode' => $r['country_code'],
                'phone' => $r['phone'] ?? '',
                'city' => $r['city'] ?? '',
                'status' => $r['status'],
                'applicationCount' => $appCount,
                'enrolmentCount' => $enrCount,
                'savedCount' => (int) $r['saved_count'],
                'enquiryCount' => (int) $r['lead_count'] + (int) $r['message_count'],
                'lastLoginAt' => !empty($r['last_login_at'])
                    ? gmdate('c', strtotime((string) $r['last_login_at']) ?: time())
                    : null,
                'createdAt' => gmdate('c', strtotime((string) $r['created_at']) ?: time()),
            ];
            if ($includeFinancials) {
                $item['paymentCount'] = (int) ($r['payment_count'] ?? 0);
            }
            return $item;
        }, $rows);
    }

    public static function getUserDetail(PDO $pdo, string $publicId, bool $includeFinancials = true): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT id, public_id, role, is_super_admin, totp_enabled, totp_verified_at,
                    full_name, email, auth_provider, country_code, phone, city,
                    highest_qualification, institution, graduation_year, percentage_or_gpa,
                    work_experience_years, status, terms_accepted_at, last_login_at,
                    locked_until, created_at, updated_at
             FROM users
             WHERE public_id = :pid
             LIMIT 1'
        );
        $stmt->execute([':pid' => $publicId]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }

        $userDbId = (int) $row['id'];
        $userEmail = (string) $row['email'];

        $applications = ApplicationModel::listForUser($pdo, $userDbId);
        $payments = $includeFinancials ? PaymentModel::listForUser($pdo, $userDbId) : [];
        $enrolments = EnrollmentModel::listForUser($pdo, $userDbId);
        if (!$includeFinancials) {
            $enrolments = array_map(static function (array $e): array {
                unset($e['paymentId'], $e['transactionRef'], $e['currency'], $e['amountPaid'], $e['verifiedAt']);
                return $e;
            }, $enrolments);
        }

        $savedStmt = $pdo->prepare(
            'SELECT sc.created_at AS saved_at, c.slug, c.title, c.level, c.field, c.duration_months,
                    COALESCE(un.name, c.university) AS university_name,
                    un.public_id AS university_id
             FROM saved_courses sc
             INNER JOIN courses c ON c.id = sc.course_id
             LEFT JOIN universities un ON un.id = c.university_id
             WHERE sc.user_id = :uid
             ORDER BY sc.created_at DESC'
        );
        $savedStmt->execute([':uid' => $userDbId]);
        $savedProgrammes = array_map(static fn(array $s): array => [
            'slug' => $s['slug'],
            'title' => $s['title'],
            'level' => $s['level'],
            'field' => $s['field'],
            'durationMonths' => (int) $s['duration_months'],
            'universityId' => $s['university_id'] ?? '',
            'universityName' => $s['university_name'],
            'savedAt' => gmdate('c', strtotime((string) $s['saved_at']) ?: time()),
        ], $savedStmt->fetchAll());

        $leadStmt = $pdo->prepare(
            'SELECT reference_id, programme_label, study_mode, source, status, created_at
             FROM leads
             WHERE user_id = :uid OR LOWER(email) = LOWER(:email)
             ORDER BY id DESC'
        );
        $leadStmt->execute([':uid' => $userDbId, ':email' => $userEmail]);
        $leads = array_map(static fn(array $l): array => [
            'kind' => 'Programme Lead',
            'referenceId' => $l['reference_id'],
            'subject' => $l['programme_label'],
            'detail' => $l['study_mode'] . ' · ' . $l['source'],
            'status' => $l['status'],
            'createdAt' => gmdate('c', strtotime((string) $l['created_at']) ?: time()),
        ], $leadStmt->fetchAll());

        $msgStmt = $pdo->prepare(
            'SELECT reference_id, subject, message, status, created_at
             FROM contact_messages
             WHERE user_id = :uid OR LOWER(email) = LOWER(:email)
             ORDER BY id DESC'
        );
        $msgStmt->execute([':uid' => $userDbId, ':email' => $userEmail]);
        $messages = array_map(static fn(array $m): array => [
            'kind' => 'Contact Enquiry',
            'referenceId' => $m['reference_id'],
            'subject' => $m['subject'],
            'detail' => $m['message'],
            'status' => $m['status'],
            'createdAt' => gmdate('c', strtotime((string) $m['created_at']) ?: time()),
        ], $msgStmt->fetchAll());

        $enquiries = array_merge($leads, $messages);
        usort($enquiries, static fn(array $a, array $b): int => strcmp($b['createdAt'], $a['createdAt']));

        // Collect unique associated universities & programmes across applications & enrolments
        $associations = [];
        foreach ($applications as $app) {
            $key = ($app['universityName'] ?? '') . '::' . ($app['courseSlug'] ?? '');
            if (!isset($associations[$key])) {
                $associations[$key] = [
                    'universityId' => $app['universityId'] ?? '',
                    'universityName' => $app['universityName'] ?? '',
                    'courseSlug' => $app['courseSlug'],
                    'courseTitle' => $app['courseTitle'],
                    'intakeLabel' => $app['intakeLabel'] ?? '',
                    'applicationStatus' => $app['status'],
                ];
            }
        }

        $confirmedEnrolments = array_values(array_filter(
            $enrolments,
            static fn(array $e): bool => !empty($e['unlocked']) && ($e['status'] ?? '') === 'active'
        ));

        $activity = $includeFinancials
            ? AuditLogModel::listForUser($pdo, $userDbId, (string) $row['public_id'], 30)
            : [];

        $classification = 'Registered User';
        if ($row['role'] === 'admin') {
            $classification = !empty($row['is_super_admin']) ? 'Super Admin' : 'Administrator';
        } elseif ($row['role'] === 'institution_admin') {
            $classification = 'Institution Administrator';
        } elseif (count($confirmedEnrolments) > 0) {
            $classification = 'Confirmed Enrolled Student';
        } elseif (count($applications) > 0) {
            $classification = 'Applicant';
        }

        return [
            'profile' => [
                'id' => $row['public_id'],
                'role' => $row['role'],
                'isSuperAdmin' => !empty($row['is_super_admin']) && $row['role'] === 'admin',
                'totpEnabled' => !empty($row['totp_enabled']),
                'classification' => $classification,
                'fullName' => $row['full_name'],
                'email' => $row['email'],
                'authProvider' => $row['auth_provider'] ?? 'local',
                'countryCode' => $row['country_code'],
                'phone' => $row['phone'] ?? '',
                'city' => $row['city'] ?? '',
                'highestQualification' => $row['highest_qualification'] ?? '',
                'institution' => $row['institution'] ?? '',
                'graduationYear' => $row['graduation_year'] ?? '',
                'percentageOrGpa' => $row['percentage_or_gpa'] ?? '',
                'workExperienceYears' => $row['work_experience_years'] ?? '',
                'status' => $row['status'],
                'lastLoginAt' => !empty($row['last_login_at'])
                    ? gmdate('c', strtotime((string) $row['last_login_at']) ?: time())
                    : null,
                'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
            ],
            'savedProgrammes' => $savedProgrammes,
            'enquiries' => $enquiries,
            'applications' => $applications,
            'associations' => array_values($associations),
            'payments' => $payments,
            'enrolments' => $confirmedEnrolments,
            'allEnrolments' => $enrolments,
            'activity' => $activity,
        ];
    }

    public static function updateStatus(
        PDO $pdo,
        string $targetPublicId,
        string $newStatus,
        int $actorDbId
    ): array {
        if (!in_array($newStatus, ['active', 'suspended'], true)) {
            throw new DomainException('Status must be active or suspended.', 422);
        }

        $stmt = $pdo->prepare(
            'SELECT id, public_id, role, is_super_admin, status, email FROM users WHERE public_id = :pid LIMIT 1'
        );
        $stmt->execute([':pid' => $targetPublicId]);
        $target = $stmt->fetch();
        if (!$target) {
            throw new RuntimeException('User not found.', 404);
        }

        if ((int) $target['id'] === $actorDbId) {
            throw new DomainException('You cannot change your own account status.', 422);
        }
        if (!empty($target['is_super_admin']) || ($target['role'] ?? '') === 'admin') {
            throw new DomainException('Super Admin / Administrator accounts cannot be suspended via the web console.', 403);
        }

        $pdo->beginTransaction();
        try {
            $upd = $pdo->prepare('UPDATE users SET status = :status WHERE id = :id');
            $upd->execute([':status' => $newStatus, ':id' => (int) $target['id']]);

            if ($newStatus === 'suspended') {
                $rev = $pdo->prepare(
                    'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE user_id = :uid AND revoked_at IS NULL'
                );
                $rev->execute([':uid' => (int) $target['id']]);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        return self::getUserDetail($pdo, $targetPublicId) ?? [];
    }
}
