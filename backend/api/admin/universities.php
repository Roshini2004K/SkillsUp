<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UniversityModel.php';
require_once $rootDir . '/models/OfferingModel.php';
require_once $rootDir . '/models/InstitutionOnboardingModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH', 'DELETE');

function buildUniversityActivityLog(PDO $pdo, int $univDbId, string $univPublicId, array $docIds, array $adminIds, array $inviteIds, array $courseIds, array $offeringIds, array $appIds): array
{
    $clauses = ["(target_type = 'university' AND target_id = ?)"];
    $params = [$univPublicId];

    $addInClause = static function (string $targetType, array $ids) use (&$clauses, &$params): void {
        $clean = array_values(array_filter(array_unique(array_map('strval', $ids)), static fn(string $v): bool => $v !== ''));
        if (empty($clean)) {
            return;
        }
        $placeholders = implode(',', array_fill(0, count($clean), '?'));
        $clauses[] = "(target_type = ? AND target_id IN ({$placeholders}))";
        $params[] = $targetType;
        foreach ($clean as $id) {
            $params[] = $id;
        }
    };

    $addInClause('institution_document', $docIds);
    $addInClause('institution_admin', $adminIds);
    $addInClause('institution_admin_invitation', $inviteIds);
    $addInClause('course', $courseIds);
    $addInClause('offering', $offeringIds);
    $addInClause('application', $appIds);

    $sql = 'SELECT id, event_type, status, actor_email, actor_role, target_type, target_id, details_json, created_at
            FROM audit_logs
            WHERE ' . implode(' OR ', $clauses) . '
            ORDER BY id DESC
            LIMIT 100';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return array_map(static function (array $row): array {
        $details = null;
        if (!empty($row['details_json'])) {
            $decoded = json_decode((string) $row['details_json'], true);
            if (is_array($decoded)) {
                $details = $decoded;
            }
        }
        return [
            'id' => (int) $row['id'],
            'action' => $row['event_type'],
            'status' => $row['status'],
            'actorEmail' => $row['actor_email'] ?: 'System',
            'actorRole' => $row['actor_role'] ?: 'system',
            'targetType' => $row['target_type'],
            'targetId' => $row['target_id'],
            'details' => $details,
            'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
        ];
    }, $stmt->fetchAll());
}

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        requireRole($pdo, ['admin']);

        $publicId = cleanString($_GET['id'] ?? '', 40);
        if ($publicId !== '') {
            $uni = UniversityModel::findByPublicId($pdo, $publicId);
            if (!$uni) {
                jsonError('University not found.', 404);
            }
            $univDbId = (int) $uni['dbId'];

            $offerings = array_map(
                [OfferingModel::class, 'toApiResponse'],
                OfferingModel::listAll($pdo, $publicId, 'all')
            );

            $progStmt = $pdo->prepare(
                "SELECT c.id, c.slug, c.title, c.field, c.level, c.programme_level, c.duration_months,
                        c.fee_inr, c.status, c.review_remarks, c.is_sample_record,
                        c.submitted_at, c.reviewed_at, c.updated_at,
                        (SELECT COUNT(*) FROM university_programme_offerings o WHERE o.course_id = c.id) AS offering_count
                 FROM courses c
                 WHERE c.university_id = :uid
                 ORDER BY c.updated_at DESC, c.id DESC"
            );
            $progStmt->execute([':uid' => $univDbId]);
            $programmes = array_map(static fn(array $c): array => [
                'id' => (int) $c['id'],
                'slug' => $c['slug'],
                'title' => $c['title'],
                'field' => $c['field'],
                'level' => $c['level'],
                'programmeLevel' => $c['programme_level'] ?? $c['level'],
                'durationMonths' => (int) $c['duration_months'],
                'feeInr' => (float) $c['fee_inr'],
                'status' => $c['status'],
                'reviewRemarks' => $c['review_remarks'] ?? '',
                'isSampleRecord' => !empty($c['is_sample_record']),
                'offeringCount' => (int) ($c['offering_count'] ?? 0),
                'submittedAt' => !empty($c['submitted_at']) ? gmdate('c', strtotime((string) $c['submitted_at']) ?: time()) : null,
                'reviewedAt' => !empty($c['reviewed_at']) ? gmdate('c', strtotime((string) $c['reviewed_at']) ?: time()) : null,
                'updatedAt' => gmdate('c', strtotime((string) $c['updated_at']) ?: time()),
            ], $progStmt->fetchAll());

            $docStmt = $pdo->prepare(
                'SELECT public_id, doc_type, file_name, byte_size, verified_status, reviewer_remarks,
                        version_no, is_current, created_at, reviewed_at
                 FROM institution_documents
                 WHERE university_id = :uid
                 ORDER BY id DESC'
            );
            $docStmt->execute([':uid' => $univDbId]);
            $documents = array_map(static fn(array $d): array => [
                'id' => $d['public_id'],
                'docType' => $d['doc_type'],
                'fileName' => $d['file_name'],
                'byteSize' => (int) ($d['byte_size'] ?? 0),
                'fileSize' => $d['byte_size'] ? round(((int) $d['byte_size']) / 1024, 1) . ' KB' : '',
                'verifiedStatus' => $d['verified_status'],
                'reviewRemarks' => $d['reviewer_remarks'] ?? '',
                'reviewerRemarks' => $d['reviewer_remarks'] ?? '',
                'versionNo' => (int) ($d['version_no'] ?? 1),
                'isCurrent' => !empty($d['is_current']),
                'createdAt' => gmdate('c', strtotime((string) $d['created_at']) ?: time()),
                'reviewedAt' => !empty($d['reviewed_at']) ? gmdate('c', strtotime((string) $d['reviewed_at']) ?: time()) : null,
            ], $docStmt->fetchAll());

            $adminStmt = $pdo->prepare(
                "SELECT iu.public_id AS id, iu.title, iu.is_primary, iu.status AS assignment_status, iu.created_at,
                        u.public_id AS user_id, u.full_name, u.email, u.phone, u.country_code,
                        u.status AS user_status, u.totp_enabled, u.last_login_at,
                        iai.public_id AS invite_id, iai.status AS invite_status,
                        iai.created_at AS invite_created_at, iai.expires_at AS invite_expires_at,
                        iai.accepted_at AS invite_accepted_at
                 FROM institution_users iu
                 INNER JOIN users u ON u.id = iu.user_id
                 LEFT JOIN institution_admin_invitations iai ON iai.id = (
                     SELECT id FROM institution_admin_invitations
                     WHERE user_id = u.id AND university_id = iu.university_id
                     ORDER BY id DESC LIMIT 1
                 )
                 WHERE iu.university_id = :uid
                 ORDER BY iu.is_primary DESC, iu.id DESC"
            );
            $adminStmt->execute([':uid' => $univDbId]);
            $institutionAdmins = array_map(static function (array $a) use ($publicId): array {
                $assignStatus = (string) ($a['assignment_status'] ?? 'active');
                $userStatus = (string) ($a['user_status'] ?? 'active');
                if ($assignStatus === 'suspended' || $userStatus === 'suspended') {
                    $accountStatus = 'suspended';
                } elseif ($userStatus === 'pending_verification') {
                    $accountStatus = 'invitation_pending';
                } else {
                    $accountStatus = 'active';
                }
                $rawInviteStatus = $a['invite_status'] ?? null;
                $inviteExpiresAt = !empty($a['invite_expires_at']) ? (string) $a['invite_expires_at'] : null;
                $effectiveInviteStatus = $rawInviteStatus;
                if ($rawInviteStatus === 'pending' && $inviteExpiresAt !== null && strtotime($inviteExpiresAt . ' UTC') <= time()) {
                    $effectiveInviteStatus = 'expired';
                }

                return [
                    'id' => $a['id'],
                    'userId' => $a['user_id'],
                    'universityId' => $publicId,
                    'fullName' => $a['full_name'],
                    'email' => $a['email'],
                    'phone' => $a['phone'] ?? '',
                    'countryCode' => $a['country_code'] ?? 'IN',
                    'title' => $a['title'] ?? 'Institution Administrator',
                    'isPrimary' => !empty($a['is_primary']),
                    'status' => $assignStatus,
                    'userStatus' => $userStatus,
                    'accountStatus' => $accountStatus,
                    'totpEnabled' => !empty($a['totp_enabled']),
                    'inviteId' => $a['invite_id'] ?? null,
                    'inviteStatus' => $effectiveInviteStatus,
                    'inviteCreatedAt' => !empty($a['invite_created_at']) ? gmdate('c', strtotime((string) $a['invite_created_at']) ?: time()) : null,
                    'inviteExpiresAt' => $inviteExpiresAt !== null ? gmdate('c', strtotime($inviteExpiresAt . ' UTC') ?: time()) : null,
                    'inviteAcceptedAt' => !empty($a['invite_accepted_at']) ? gmdate('c', strtotime((string) $a['invite_accepted_at']) ?: time()) : null,
                    'lastLoginAt' => !empty($a['last_login_at']) ? gmdate('c', strtotime((string) $a['last_login_at']) ?: time()) : null,
                    'createdAt' => gmdate('c', strtotime((string) $a['created_at']) ?: time()),
                ];
            }, $adminStmt->fetchAll());

            $appStmt = $pdo->prepare(
                "SELECT a.public_id, a.reference_id, a.course_id, a.course_slug, a.course_title,
                        COALESCE(o.intake_label, a.intake_label, '') AS intake_label,
                        a.status, a.review_note, a.institution_recommendation,
                        a.institution_recommendation_note, a.institution_recommended_at,
                        a.submitted_at, a.created_at, a.updated_at,
                        u.full_name AS candidate_name, u.email AS candidate_email
                 FROM applications a
                 INNER JOIN users u ON u.id = a.user_id
                 LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
                 LEFT JOIN courses c ON c.id = a.course_id
                 WHERE COALESCE(o.university_id, c.university_id) = :uid
                 ORDER BY a.updated_at DESC, a.id DESC"
            );
            $appStmt->execute([':uid' => $univDbId]);
            $applications = [];
            $applicationStats = [];
            foreach ($appStmt->fetchAll() as $ar) {
                $st = (string) $ar['status'];
                $applicationStats[$st] = ($applicationStats[$st] ?? 0) + 1;
                $applications[] = [
                    'id' => $ar['public_id'],
                    'referenceId' => $ar['reference_id'],
                    'candidateName' => $ar['candidate_name'],
                    'candidateEmail' => $ar['candidate_email'],
                    'courseId' => $ar['course_id'] ? (int) $ar['course_id'] : null,
                    'courseSlug' => $ar['course_slug'],
                    'courseTitle' => $ar['course_title'],
                    'intakeLabel' => $ar['intake_label'],
                    'status' => $st,
                    'reviewNote' => $ar['review_note'] ?? '',
                    'institutionRecommendation' => $ar['institution_recommendation'] ?? 'none',
                    'institutionRecommendationNote' => $ar['institution_recommendation_note'] ?? '',
                    'institutionRecommendedAt' => !empty($ar['institution_recommended_at'])
                        ? gmdate('c', strtotime((string) $ar['institution_recommended_at']) ?: time())
                        : null,
                    'submittedAt' => !empty($ar['submitted_at'])
                        ? gmdate('c', strtotime((string) $ar['submitted_at']) ?: time())
                        : null,
                    'createdAt' => gmdate('c', strtotime((string) $ar['created_at']) ?: time()),
                    'updatedAt' => gmdate('c', strtotime((string) $ar['updated_at']) ?: time()),
                ];
            }

            $enrStmt = $pdo->prepare(
                "SELECT DISTINCT e.id, e.public_id, e.enrollment_number, e.course_slug, e.course_title,
                        e.status, e.enrolled_at, e.created_at,
                        u.full_name AS candidate_name, u.email AS candidate_email,
                        COALESCE(o.intake_label, a.intake_label, '') AS intake_label
                 FROM enrollments e
                 INNER JOIN users u ON u.id = e.user_id
                 LEFT JOIN applications a ON a.id = e.application_id
                 LEFT JOIN university_programme_offerings o ON o.id = COALESCE(e.offering_id, a.offering_id)
                 LEFT JOIN courses c ON c.id = COALESCE(e.course_id, a.course_id)
                 WHERE COALESCE(e.university_id, o.university_id, c.university_id) = :uid
                 ORDER BY e.enrolled_at DESC, e.id DESC"
            );
            $enrStmt->execute([':uid' => $univDbId]);
            $enrolments = array_map(static fn(array $er): array => [
                'id' => $er['public_id'],
                'enrollmentNumber' => $er['enrollment_number'],
                'candidateName' => $er['candidate_name'],
                'candidateEmail' => $er['candidate_email'],
                'courseSlug' => $er['course_slug'],
                'courseTitle' => $er['course_title'],
                'intakeLabel' => $er['intake_label'],
                'status' => $er['status'],
                'enrolledAt' => gmdate('c', strtotime((string) $er['enrolled_at']) ?: time()),
                'createdAt' => gmdate('c', strtotime((string) $er['created_at']) ?: time()),
            ], $enrStmt->fetchAll());

            $onboarding = InstitutionOnboardingModel::getOnboardingState($pdo, $univDbId);

            $activityLog = buildUniversityActivityLog(
                $pdo,
                $univDbId,
                $publicId,
                array_column($documents, 'id'),
                array_column($institutionAdmins, 'id'),
                array_column($institutionAdmins, 'inviteId'),
                array_column($programmes, 'id'),
                array_column($offerings, 'id'),
                array_column($applications, 'id')
            );

            jsonSuccess('University details loaded.', [
                'university' => UniversityModel::toApiResponse($uni),
                'programmes' => $programmes,
                'offerings' => $offerings,
                'documents' => $documents,
                'institutionAdmins' => $institutionAdmins,
                'applications' => $applications,
                'applicationStats' => $applicationStats,
                'enrolments' => $enrolments,
                'onboarding' => $onboarding,
                'activityLog' => $activityLog,
            ]);
        }

        $q = cleanString($_GET['q'] ?? '', 120);
        $status = strtolower(cleanString($_GET['status'] ?? 'all', 20));
        $filters = [
            'country' => cleanString($_GET['country'] ?? 'all', 80),
            'partnershipStatus' => strtolower(cleanString($_GET['partnershipStatus'] ?? 'all', 30)),
            'verificationStatus' => strtolower(cleanString($_GET['verificationStatus'] ?? 'all', 40)),
            'onboardingStatus' => strtolower(cleanString($_GET['onboardingStatus'] ?? 'all', 30)),
            'adminAccountStatus' => strtolower(cleanString($_GET['adminAccountStatus'] ?? 'all', 30)),
            'dataType' => strtolower(cleanString($_GET['dataType'] ?? 'all', 20)),
            'programmeActivity' => strtolower(cleanString($_GET['programmeActivity'] ?? 'all', 30)),
            'sort' => strtolower(cleanString($_GET['sort'] ?? 'name_asc', 30)),
        ];

        $allMatching = array_map(
            [UniversityModel::class, 'toApiResponse'],
            UniversityModel::listAll($pdo, $q, $status, $filters)
        );
        $summaryMeta = UniversityModel::getSummaryAndCountries($pdo);

        $total = count($allMatching);
        $returnAll = !empty($_GET['all']) || (!isset($_GET['page']) && !isset($_GET['limit']));
        $limit = $returnAll ? max(1, $total) : max(1, min(100, (int) ($_GET['limit'] ?? 10)));
        $totalPages = $returnAll ? 1 : max(1, (int) ceil($total / $limit));
        $page = $returnAll ? 1 : max(1, min($totalPages, (int) ($_GET['page'] ?? 1)));
        $list = $returnAll ? $allMatching : array_slice($allMatching, ($page - 1) * $limit, $limit);

        jsonSuccess('Universities loaded successfully.', [
            'universities' => $list,
            'count' => count($list),
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'totalPages' => $totalPages,
            'summary' => $summaryMeta['summary'],
            'countries' => $summaryMeta['countries'],
        ]);
    }

    // Mutations require Super Admin privileges + CSRF
    $superAdmin = requireSuperAdmin($pdo);
    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? ($method === 'POST' ? 'create' : ($method === 'DELETE' ? 'delete' : 'update')), 40));

    $cleanPayload = [];
    if (array_key_exists('name', $input)) {
        $name = cleanString($input['name'], 191);
        if ($name !== '' && mb_strlen($name, 'UTF-8') < 2) {
            jsonError('University name must be at least 2 characters.', 422, ['name' => 'University name must be at least 2 characters.']);
        }
        $cleanPayload['name'] = $name;
    }
    if (array_key_exists('officialEmail', $input)) {
        $email = strtolower(cleanString($input['officialEmail'], 191));
        if ($email !== '' && !isValidEmailAddress($email)) {
            jsonError('Please enter a valid official university email.', 422, ['officialEmail' => 'Invalid email format.']);
        }
        $cleanPayload['officialEmail'] = $email;
    }
    if (array_key_exists('officialPhone', $input)) {
        $cleanPayload['officialPhone'] = cleanString($input['officialPhone'], 40);
    }
    if (array_key_exists('websiteUrl', $input)) {
        $web = cleanString($input['websiteUrl'], 255);
        if ($web !== '' && !preg_match('#^https?://#i', $web)) {
            jsonError('Website URL must start with http:// or https://.', 422, ['websiteUrl' => 'Website URL must start with http:// or https://.']);
        }
        $cleanPayload['websiteUrl'] = $web;
    }
    if (array_key_exists('address', $input)) {
        $cleanPayload['address'] = cleanString($input['address'], 255);
    }
    if (array_key_exists('country', $input)) {
        $cleanPayload['country'] = cleanString($input['country'], 80);
    }
    if (array_key_exists('institutionType', $input)) {
        $cleanPayload['institutionType'] = strtolower(cleanString($input['institutionType'], 40));
    }
    if (array_key_exists('partnershipStatus', $input)) {
        $pStatus = strtolower(cleanString($input['partnershipStatus'], 30));
        if (!in_array($pStatus, ['active', 'provisional', 'paused', 'archived'], true)) {
            jsonError('Invalid partnership status.', 422, ['partnershipStatus' => 'Invalid partnership status.']);
        }
        $cleanPayload['partnershipStatus'] = $pStatus;
    }
    if (array_key_exists('isActive', $input)) {
        $cleanPayload['isActive'] = (bool) $input['isActive'];
    }

    try {
        if ($action === 'create') {
            if (mb_strlen($cleanPayload['name'] ?? '', 'UTF-8') < 2) {
                jsonError('University name must be at least 2 characters.', 422, ['name' => 'University name is required.']);
            }
            $created = UniversityModel::create($pdo, $cleanPayload);
            AuditLogModel::record(
                $pdo,
                'admin.university_created',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'university',
                (string) ($created['id'] ?? ''),
                ['name' => $created['name'] ?? '']
            );
            jsonSuccess('Partner university created successfully.', [
                'university' => UniversityModel::toApiResponse($created),
            ], 201);
        }

        if ($action === 'update' || $action === 'toggle_active') {
            $univId = cleanString($input['universityId'] ?? ($input['id'] ?? ''), 40);
            if ($univId === '') {
                jsonError('University ID is required.', 422);
            }
            if ($action === 'toggle_active' && !array_key_exists('isActive', $cleanPayload)) {
                $existing = UniversityModel::findByPublicId($pdo, $univId);
                if (!$existing) {
                    jsonError('University not found.', 404);
                }
                $cleanPayload['isActive'] = !$existing['isActive'];
            }
            $updated = UniversityModel::update($pdo, $univId, $cleanPayload);
            AuditLogModel::record(
                $pdo,
                $action === 'toggle_active' ? 'admin.university_status_changed' : 'admin.university_updated',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'university',
                $univId,
                [
                    'isActive' => $updated['isActive'] ?? null,
                    'partnershipStatus' => $updated['partnershipStatus'] ?? null,
                    'name' => $updated['name'] ?? null,
                ]
            );
            jsonSuccess('University updated successfully.', [
                'university' => UniversityModel::toApiResponse($updated),
            ]);
        }

        if ($action === 'delete') {
            $univId = cleanString($input['universityId'] ?? ($input['id'] ?? ($_GET['id'] ?? '')), 40);
            if ($univId === '') {
                jsonError('University ID is required.', 422);
            }
            $existing = UniversityModel::findByPublicId($pdo, $univId);
            UniversityModel::delete($pdo, $univId);
            AuditLogModel::record(
                $pdo,
                'admin.university_deleted',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'university',
                $univId,
                ['name' => $existing['name'] ?? '']
            );
            jsonSuccess('Partner university deleted successfully.', ['deletedId' => $univId]);
        }

        if (in_array($action, ['bulk_activate', 'bulk_deactivate', 'bulk_delete'], true)) {
            $rawIds = $input['universityIds'] ?? [];
            if (!is_array($rawIds) || count($rawIds) === 0) {
                jsonError('Select at least one university.', 422);
            }
            $ids = array_values(array_unique(array_filter(array_map(
                static fn($v): string => cleanString((string) $v, 40),
                $rawIds
            ), static fn(string $v): bool => $v !== '')));
            if (count($ids) === 0 || count($ids) > 100) {
                jsonError('Provide between 1 and 100 university IDs.', 422);
            }

            $succeeded = [];
            $failed = [];
            foreach ($ids as $uid) {
                try {
                    if ($action === 'bulk_activate' || $action === 'bulk_deactivate') {
                        $nextActive = $action === 'bulk_activate';
                        $updated = UniversityModel::update($pdo, $uid, ['isActive' => $nextActive]);
                        AuditLogModel::record(
                            $pdo,
                            'admin.university_status_changed',
                            'success',
                            (int) $superAdmin['dbId'],
                            (string) $superAdmin['email'],
                            (string) $superAdmin['role'],
                            'university',
                            $uid,
                            ['isActive' => $nextActive, 'name' => $updated['name'] ?? '', 'bulk' => true]
                        );
                        $succeeded[] = $uid;
                    } else {
                        $existing = UniversityModel::findByPublicId($pdo, $uid);
                        UniversityModel::delete($pdo, $uid);
                        AuditLogModel::record(
                            $pdo,
                            'admin.university_deleted',
                            'success',
                            (int) $superAdmin['dbId'],
                            (string) $superAdmin['email'],
                            (string) $superAdmin['role'],
                            'university',
                            $uid,
                            ['name' => $existing['name'] ?? '', 'bulk' => true]
                        );
                        $succeeded[] = $uid;
                    }
                } catch (Throwable $itemErr) {
                    $failed[] = ['id' => $uid, 'reason' => $itemErr->getMessage()];
                }
            }

            if (count($succeeded) === 0 && count($failed) > 0) {
                jsonError($failed[0]['reason'] ?: 'Bulk action failed for all selected universities.', 409, [
                    'succeeded' => $succeeded,
                    'failed' => $failed,
                ]);
            }

            $verb = match ($action) {
                'bulk_activate' => 'activated',
                'bulk_deactivate' => 'deactivated',
                default => 'deleted',
            };
            $msg = count($succeeded) . ' universit' . (count($succeeded) === 1 ? 'y ' : 'ies ') . $verb . '.';
            if (count($failed) > 0) {
                $msg .= ' ' . count($failed) . ' skipped due to constraints.';
            }

            jsonSuccess($msg, [
                'succeeded' => $succeeded,
                'failed' => $failed,
            ]);
        }

        jsonError('Unsupported university action.', 400);
    } catch (DomainException | RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus);
    }
} catch (Throwable $e) {
    error_log('[admin/universities] ' . $e->getMessage());
    jsonError('University management service is temporarily unavailable.', 503);
}
