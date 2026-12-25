<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/CourseModel.php';
require_once __DIR__ . '/NotificationModel.php';
require_once __DIR__ . '/AuditLogModel.php';

class ApplicationModel
{
    private static function decodeJson(?string $raw): array
    {
        if (!$raw) {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    public static function hydrateApplications(PDO $pdo, array $rows, bool $includePaymentJourney = true, bool $includeAdminStatuses = false): array
    {
        if (empty($rows)) {
            return [];
        }

        $ids = array_map(static fn(array $r): int => (int) $r['id'], $rows);
        $placeholders = implode(',', array_fill(0, count($ids), '?'));

        $docStmt = $pdo->prepare(
            "SELECT d.application_id, d.public_id, d.doc_type, d.doc_category, d.file_name, d.file_size,
                    d.verified_status, d.rejection_reason, d.reviewed_at, d.preview_text,
                    d.storage_key, d.mime_type, d.byte_size, d.version_no, d.is_current,
                    rep.public_id AS replaces_public_id, d.created_at
             FROM application_documents d
             LEFT JOIN application_documents rep ON rep.id = d.replaces_document_id
             WHERE d.application_id IN ($placeholders)
             ORDER BY d.is_current DESC, d.version_no DESC, d.id ASC"
        );
        $docStmt->execute($ids);
        $docsByApp = [];
        foreach ($docStmt->fetchAll() as $d) {
            $docsByApp[(int) $d['application_id']][] = [
                'id' => $d['public_id'],
                'category' => $d['doc_category'] ?? 'academic',
                'type' => $d['doc_type'],
                'fileName' => $d['file_name'],
                'fileSize' => $d['file_size'],
                'verifiedStatus' => $d['verified_status'],
                'rejectionReason' => $d['rejection_reason'] ?? null,
                'reviewedAt' => !empty($d['reviewed_at'])
                    ? gmdate('c', strtotime((string) $d['reviewed_at']) ?: time())
                    : null,
                'previewText' => $d['preview_text'] ?? '',
                'hasStoredFile' => !empty($d['storage_key']),
                'mimeType' => $d['mime_type'] ?? null,
                'byteSize' => $d['byte_size'] !== null ? (int) $d['byte_size'] : null,
                'versionNo' => (int) ($d['version_no'] ?? 1),
                'isCurrent' => array_key_exists('is_current', $d) ? (bool) $d['is_current'] : true,
                'replacesDocumentId' => $d['replaces_public_id'] ?? null,
                'createdAt' => gmdate('c', strtotime((string) $d['created_at']) ?: time()),
            ];
        }

        // Load linked payment, receipt, enrolment, and offering deadline per application for Journey Timeline
        $paysByApp = [];
        $rcptsByApp = [];
        if ($includePaymentJourney || $includeAdminStatuses) {
            $payStmt = $pdo->prepare(
                "SELECT id, public_id, application_id, status, amount_paid, currency, created_at, verified_at
                 FROM payments
                 WHERE application_id IN ($placeholders)
                 ORDER BY id DESC"
            );
            $payStmt->execute($ids);
            foreach ($payStmt->fetchAll() as $p) {
                $aid = (int) $p['application_id'];
                if (!isset($paysByApp[$aid])) {
                    $paysByApp[$aid] = $p;
                }
            }
        }
        if ($includePaymentJourney) {
            $rcptStmt = $pdo->prepare(
                "SELECT application_id, public_id, receipt_number, receipt_status, payment_verified_at, created_at
                 FROM payment_receipts
                 WHERE application_id IN ($placeholders)
                 ORDER BY id DESC"
            );
            $rcptStmt->execute($ids);
            foreach ($rcptStmt->fetchAll() as $r) {
                $aid = (int) $r['application_id'];
                if (!isset($rcptsByApp[$aid])) {
                    $rcptsByApp[$aid] = $r;
                }
            }
        }

        $enrStmt = $pdo->prepare(
            "SELECT application_id, public_id, enrollment_number, status, enrolled_at, created_at
             FROM enrollments
             WHERE application_id IN ($placeholders)
             ORDER BY id DESC"
        );
        $enrStmt->execute($ids);
        $enrsByApp = [];
        foreach ($enrStmt->fetchAll() as $e) {
            $aid = (int) $e['application_id'];
            if (!isset($enrsByApp[$aid])) {
                $enrsByApp[$aid] = $e;
            }
        }

        $revStmt = $pdo->prepare(
            "SELECT application_id, status, label, note, actor, created_at
             FROM application_reviews
             WHERE application_id IN ($placeholders)
             ORDER BY id ASC"
        );
        $revStmt->execute($ids);
        $revsByApp = [];
        foreach ($revStmt->fetchAll() as $rv) {
            $revsByApp[(int) $rv['application_id']][] = [
                'status' => $rv['status'],
                'label' => $rv['label'],
                'note' => $rv['note'],
                'actor' => $rv['actor'],
                'timestamp' => gmdate('c', strtotime((string) $rv['created_at']) ?: time()),
            ];
        }

        return array_map(static function (array $row) use ($docsByApp, $revsByApp, $paysByApp, $rcptsByApp, $enrsByApp, $includePaymentJourney, $includeAdminStatuses): array {
            $appId = (int) $row['id'];
            $docs = $docsByApp[$appId] ?? [];
            $revs = $revsByApp[$appId] ?? [];
            $pay = $paysByApp[$appId] ?? null;
            $rcpt = $rcptsByApp[$appId] ?? null;
            $enr = $enrsByApp[$appId] ?? null;
            $item = [
                'id' => $row['public_id'],
                'dbId' => $appId,
                'referenceId' => $row['reference_id'],
                'studentId' => $row['student_public_id'] ?? '',
                'studentDbId' => (int) $row['user_id'],
                'studentName' => $row['student_name'] ?? '',
                'studentEmail' => $row['student_email'] ?? '',
                'courseSlug' => $row['course_slug'],
                'courseTitle' => $row['course_title'],
                'courseLevel' => $row['course_level'] ?? '',
                'courseField' => $row['course_field'] ?? '',
                'durationMonths' => isset($row['course_duration_months']) && $row['course_duration_months'] !== null
                    ? (int) $row['course_duration_months']
                    : null,
                'programmeName' => $row['programme_name'] ?? '',
                'universityId' => $row['university_public_id'] ?? '',
                'universityName' => $row['university_name'] ?? '',
                'universityCountry' => $row['university_country'] ?? '',
                'universityWebsite' => $row['university_website'] ?? '',
                'offeringId' => $row['offering_public_id'] ?? '',
                'offeringCode' => $row['offering_code'] ?? '',
                'studyMode' => $row['offering_study_mode'] ?? '',
                'applicationDeadline' => $row['offering_deadline'] ?? null,
                'intakeStartDate' => $row['offering_intake_start'] ?? null,
                'intakeLabel' => $row['resolved_intake_label'] ?? ($row['intake_label'] ?? ''),
                'status' => $row['status'],
                'currentStep' => (int) $row['current_step'],
                'declarationAccepted' => (bool) $row['declaration_accepted'],
                'reviewNote' => $row['review_note'] ?? '',
                'institutionRecommendation' => $row['institution_recommendation'] ?? 'none',
                'institutionRecommendationNote' => $row['institution_recommendation_note'] ?? '',
                'institutionRecommendedAt' => !empty($row['institution_recommended_at'])
                    ? gmdate('c', strtotime((string) $row['institution_recommended_at']) ?: time())
                    : null,
                'submittedAt' => gmdate('c', strtotime((string) ($row['submitted_at'] ?: $row['created_at'])) ?: time()),
                'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
                'updatedAt' => gmdate('c', strtotime((string) $row['updated_at']) ?: time()),
                'personal' => self::decodeJson($row['personal_json']),
                'academic' => self::decodeJson($row['academic_json']),
                'contact' => self::decodeJson($row['contact_json']),
                'documents' => $docs,
                'reviewHistory' => $revs,
                'enrolmentStatus' => $enr ? (string) ($enr['status'] ?? 'active') : 'not_enrolled',
                'enrollmentNumber' => $enr ? ($enr['enrollment_number'] ?? null) : null,
            ];
            if ($includeAdminStatuses) {
                $item['paymentStatus'] = $pay ? (string) ($pay['status'] ?? 'pending') : 'not_initiated';
            }
            if ($includePaymentJourney) {
                $item['journey'] = self::buildJourneyTimeline($item, $pay, $rcpt, $enr);
            }
            return $item;
        }, $rows);
    }

    public static function buildJourneyTimeline(array $app, ?array $pay, ?array $rcpt, ?array $enr): array
    {
        $status = (string) ($app['status'] ?? 'draft');
        $docs = array_values(array_filter($app['documents'] ?? [], static fn(array $d): bool => ($d['isCurrent'] ?? true) === true));
        $revs = $app['reviewHistory'] ?? [];
        $findRevTs = static function (array $targets) use ($revs): ?string {
            foreach ($revs as $rv) {
                if (in_array($rv['status'] ?? '', $targets, true)) {
                    return $rv['timestamp'] ?? null;
                }
            }
            return null;
        };
        $fmtTs = static fn(?string $raw): ?string => $raw ? gmdate('c', strtotime($raw) ?: time()) : null;

        $anyDocNeedsAction = false;
        $allDocsVerified = !empty($docs);
        foreach ($docs as $d) {
            $vs = (string) ($d['verifiedStatus'] ?? 'pending');
            if (in_array($vs, ['rejected', 'reupload_requested'], true)) {
                $anyDocNeedsAction = true;
            }
            if (!in_array($vs, ['verified', 'accepted'], true)) {
                $allDocsVerified = false;
            }
        }

        $stages = [];
        $stages[] = [
            'key' => 'started',
            'label' => 'Application Started',
            'state' => 'completed',
            'timestamp' => $app['createdAt'] ?? $app['submittedAt'],
            'team' => 'Candidate',
            'description' => 'Draft initialized with your selected programme.',
        ];

        $isDraft = ($status === 'draft');
        $stages[] = [
            'key' => 'submitted',
            'label' => 'Application Submitted',
            'state' => $isDraft ? 'current' : 'completed',
            'timestamp' => $isDraft ? null : ($findRevTs(['submitted']) ?: ($app['submittedAt'] ?? null)),
            'team' => 'Candidate',
            'description' => $isDraft
                ? 'Complete your profile, select an open offering, and submit for review.'
                : 'Application packet received by Admissions.',
        ];

        $docState = 'pending';
        if ($isDraft) {
            $docState = 'pending';
        } elseif ($anyDocNeedsAction) {
            $docState = 'blocked';
        } elseif ($allDocsVerified) {
            $docState = 'completed';
        } elseif (in_array($status, ['submitted', 'under_review', 'more_info_required'], true)) {
            $docState = 'current';
        } else {
            $docState = 'completed';
        }
        $stages[] = [
            'key' => 'documents',
            'label' => 'Document Verification',
            'state' => $docState,
            'timestamp' => $allDocsVerified ? ($docs[0]['reviewedAt'] ?? null) : null,
            'team' => 'Admissions Committee',
            'description' => $anyDocNeedsAction
                ? 'One or more documents need replacement before review can complete.'
                : ($allDocsVerified ? 'Submitted documents verified.' : 'Pending document verification.'),
        ];

        $revState = 'pending';
        if (in_array($status, ['approved', 'payment_pending', 'enrolled', 'rejected', 'withdrawn'], true)) {
            $revState = 'completed';
        } elseif ($status === 'under_review') {
            $revState = 'current';
        } elseif ($status === 'submitted') {
            $revState = 'current';
        }
        $stages[] = [
            'key' => 'review',
            'label' => 'Admission Review',
            'state' => $revState,
            'timestamp' => $findRevTs(['under_review']),
            'team' => 'Admissions Committee',
            'description' => 'Academic eligibility and offering alignment review.',
        ];

        $moreInfoTs = $findRevTs(['more_info_required']);
        if ($status === 'more_info_required' || $moreInfoTs !== null) {
            $stages[] = [
                'key' => 'more_info',
                'label' => 'Additional Information Requested',
                'state' => $status === 'more_info_required' ? 'blocked' : 'completed',
                'timestamp' => $moreInfoTs,
                'team' => 'Candidate',
                'description' => $app['reviewNote'] ?: 'Please update the requested documents or details.',
            ];
        }

        $decState = 'pending';
        $decLabel = 'Admission Decision';
        if (in_array($status, ['approved', 'payment_pending', 'enrolled'], true)) {
            $decState = 'completed';
            $decLabel = 'Admission Approved';
        } elseif ($status === 'rejected') {
            $decState = 'rejected';
            $decLabel = 'Application Not Approved';
        } elseif ($status === 'withdrawn') {
            $decState = 'rejected';
            $decLabel = 'Application Withdrawn';
        }
        $stages[] = [
            'key' => 'decision',
            'label' => $decLabel,
            'state' => $decState,
            'timestamp' => $findRevTs(['approved', 'rejected', 'withdrawn']),
            'team' => 'Admissions Committee',
            'description' => $app['reviewNote'] ?: ($decState === 'completed' ? 'Admission offer approved.' : 'Awaiting committee decision.'),
        ];

        if (!in_array($status, ['rejected', 'withdrawn'], true)) {
            $payStatus = $pay['status'] ?? null;
            $payReqDone = in_array($status, ['payment_pending', 'enrolled'], true) || $pay !== null;
            $stages[] = [
                'key' => 'payment_required',
                'label' => 'Payment Required',
                'state' => $status === 'approved' && $pay === null ? 'current' : ($payReqDone ? 'completed' : 'pending'),
                'timestamp' => $pay ? $fmtTs((string) $pay['created_at']) : null,
                'team' => 'Candidate',
                'description' => 'Settle tuition fee to proceed to official verification.',
            ];

            if ($payStatus === 'pending' || $payStatus === 'succeeded' || $status === 'enrolled') {
                $stages[] = [
                    'key' => 'payment_pending',
                    'label' => 'Payment Pending Verification',
                    'state' => $payStatus === 'pending' ? 'current' : 'completed',
                    'timestamp' => $pay ? $fmtTs((string) $pay['created_at']) : null,
                    'team' => 'SkillsPath Finance',
                    'description' => $payStatus === 'pending'
                        ? 'Payment recorded; awaiting Super Admin settlement verification.'
                        : 'Settlement verified by SkillsPath Finance.',
                ];
            }

            $stages[] = [
                'key' => 'payment_verified',
                'label' => 'Payment Verified',
                'state' => $payStatus === 'succeeded' ? 'completed' : ($payStatus === 'failed' ? 'blocked' : 'pending'),
                'timestamp' => ($payStatus === 'succeeded' && !empty($pay['verified_at'])) ? $fmtTs((string) $pay['verified_at']) : null,
                'team' => 'SkillsPath Finance',
                'description' => $payStatus === 'failed'
                    ? 'Previous payment attempt was rejected. Please re-initiate payment.'
                    : 'Official payment settlement confirmed.',
            ];

            $stages[] = [
                'key' => 'receipt_issued',
                'label' => 'Official Receipt Issued',
                'state' => $rcpt ? 'completed' : 'pending',
                'timestamp' => $rcpt ? $fmtTs((string) ($rcpt['payment_verified_at'] ?: $rcpt['created_at'])) : null,
                'team' => 'SkillsPath Finance',
                'description' => $rcpt ? "Receipt {$rcpt['receipt_number']} issued." : 'Issued immediately after payment verification.',
            ];

            $stages[] = [
                'key' => 'enrolled',
                'label' => 'Enrolment Confirmed',
                'state' => ($enr && ($enr['status'] ?? '') === 'active' && $status === 'enrolled') ? 'completed' : 'pending',
                'timestamp' => $enr ? $fmtTs((string) ($enr['enrolled_at'] ?: $enr['created_at'])) : null,
                'team' => 'Partner University',
                'description' => $enr ? "Enrolment {$enr['enrollment_number']} confirmed." : 'Confirmed once payment and receipt are verified.',
            ];
        }

        $friendlyMap = [
            'draft' => ['Draft in progress', 'Continue Application', "/apply?draft={$app['id']}"],
            'submitted' => ['Submitted and queued for initial document check', 'Upload / Manage Documents', '/student/applications'],
            'under_review' => ['Under academic review by the Admissions Committee', 'Track Status', '/student/applications'],
            'more_info_required' => ['Additional details or replacement documents requested', 'Upload Replacement Document', '/student/applications'],
            'approved' => ['Admission approved — proceed with tuition fee settlement', 'Proceed to Payment', "/student/payment/{$app['id']}"],
            'payment_pending' => ['Payment submitted — awaiting Super Admin verification', 'View Payment Status', '/student/payments'],
            'enrolled' => ['Enrolment confirmed and official receipt issued', 'View Official Receipt', '/student/receipts'],
            'rejected' => ['Application was not approved for this intake', 'Browse Programmes', '/courses'],
            'withdrawn' => ['Application withdrawn by candidate', 'Browse Programmes', '/courses'],
        ];
        [$friendlySummary, $nextLabel, $nextHref] = $friendlyMap[$status] ?? ['In progress', 'View Details', '/student/applications'];

        $completedCount = count(array_filter($stages, static fn(array $s): bool => $s['state'] === 'completed'));

        return [
            'stages' => $stages,
            'completedCount' => $completedCount,
            'totalCount' => count($stages),
            'friendlySummary' => $friendlySummary,
            'nextActionLabel' => $nextLabel,
            'nextActionHref' => $nextHref,
        ];
    }

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            'SELECT a.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                    c.level AS course_level, c.field AS course_field, c.duration_months AS course_duration_months,
                    o.public_id AS offering_public_id, o.offering_code,
                    o.study_mode AS offering_study_mode, o.application_deadline AS offering_deadline,
                    o.intake_start_date AS offering_intake_start,
                    COALESCE(o.intake_label, a.intake_label) AS resolved_intake_label,
                    pr.name AS programme_name,
                    un.public_id AS university_public_id,
                    COALESCE(un.name, c.university) AS university_name,
                    un.country AS university_country, un.website_url AS university_website
             FROM applications a
             INNER JOIN users u ON u.id = a.user_id
             LEFT JOIN courses c ON c.id = a.course_id
             LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
             LEFT JOIN programmes pr ON pr.id = COALESCE(o.programme_id, c.programme_id)
             LEFT JOIN universities un ON un.id = COALESCE(o.university_id, c.university_id)
             WHERE a.user_id = :user_id
             ORDER BY COALESCE(a.submitted_at, a.created_at) DESC, a.id DESC'
        );
        $stmt->execute([':user_id' => $userId]);
        return self::hydrateApplications($pdo, $stmt->fetchAll(), false);
    }

    public static function listAllForAdmin(PDO $pdo, ?string $statusFilter = null, bool $includePaymentStatus = false): array
    {
        $sql = 'SELECT a.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                       c.level AS course_level, c.field AS course_field, c.duration_months AS course_duration_months,
                       o.public_id AS offering_public_id, o.offering_code,
                       COALESCE(o.intake_label, a.intake_label) AS resolved_intake_label,
                       pr.name AS programme_name,
                       un.public_id AS university_public_id,
                       COALESCE(un.name, c.university) AS university_name
                FROM applications a
                INNER JOIN users u ON u.id = a.user_id
                LEFT JOIN courses c ON c.id = a.course_id
                LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
                LEFT JOIN programmes pr ON pr.id = COALESCE(o.programme_id, c.programme_id)
                LEFT JOIN universities un ON un.id = COALESCE(o.university_id, c.university_id)';
        $params = [];
        if ($statusFilter !== null && $statusFilter !== '' && $statusFilter !== 'all') {
            $sql .= ' WHERE a.status = :status';
            $params[':status'] = $statusFilter;
        }
        $sql .= ' ORDER BY a.updated_at DESC, a.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return self::hydrateApplications($pdo, $stmt->fetchAll(), false, $includePaymentStatus);
    }

    public static function findByPublicId(PDO $pdo, string $publicId, ?int $userId = null): ?array
    {
        $sql = 'SELECT a.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                       c.level AS course_level, c.field AS course_field, c.duration_months AS course_duration_months,
                       o.public_id AS offering_public_id, o.offering_code,
                       o.study_mode AS offering_study_mode, o.application_deadline AS offering_deadline,
                       o.intake_start_date AS offering_intake_start,
                       COALESCE(o.intake_label, a.intake_label) AS resolved_intake_label,
                       pr.name AS programme_name,
                       un.public_id AS university_public_id,
                       COALESCE(un.name, c.university) AS university_name,
                       un.country AS university_country, un.website_url AS university_website
                FROM applications a
                INNER JOIN users u ON u.id = a.user_id
                LEFT JOIN courses c ON c.id = a.course_id
                LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
                LEFT JOIN programmes pr ON pr.id = COALESCE(o.programme_id, c.programme_id)
                LEFT JOIN universities un ON un.id = COALESCE(o.university_id, c.university_id)
                WHERE a.public_id = :public_id';
        $params = [':public_id' => $publicId];
        if ($userId !== null) {
            $sql .= ' AND a.user_id = :user_id';
            $params[':user_id'] = $userId;
        }
        $sql .= ' LIMIT 1';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }
        $hydrated = self::hydrateApplications($pdo, [$row]);
        return $hydrated[0] ?? null;
    }

    private static function replaceDocuments(PDO $pdo, int $appDbId, array $documents): void
    {
        // Preserve any real uploaded binary documents (storage_key IS NOT NULL); only refresh unsaved metadata placeholders
        $del = $pdo->prepare('DELETE FROM application_documents WHERE application_id = :app_id AND storage_key IS NULL');
        $del->execute([':app_id' => $appDbId]);

        // Collect public_ids of real stored documents so we never duplicate or collide with them
        $storedStmt = $pdo->prepare(
            'SELECT public_id FROM application_documents WHERE application_id = :app_id AND storage_key IS NOT NULL'
        );
        $storedStmt->execute([':app_id' => $appDbId]);
        $storedPublicIds = array_flip($storedStmt->fetchAll(PDO::FETCH_COLUMN));

        $ins = $pdo->prepare(
            'INSERT INTO application_documents (
                public_id, application_id, doc_type, file_name, file_size, verified_status, preview_text
             ) VALUES (
                :public_id, :app_id, :doc_type, :file_name, :file_size, :verified_status, :preview_text
             )'
        );

        foreach ($documents as $doc) {
            $incomingPid = (string) ($doc['publicId'] ?? '');
            if ($incomingPid !== '' && isset($storedPublicIds[$incomingPid])) {
                continue;
            }
            $docPublicId = $incomingPid !== ''
                ? $incomingPid
                : ('doc-' . bin2hex(random_bytes(6)));
            $ins->execute([
                ':public_id' => $docPublicId,
                ':app_id' => $appDbId,
                ':doc_type' => $doc['type'],
                ':file_name' => $doc['fileName'],
                ':file_size' => $doc['fileSize'],
                ':verified_status' => $doc['verifiedStatus'],
                ':preview_text' => $doc['previewText'],
            ]);
        }
    }

    private static function addReviewHistory(
        PDO $pdo,
        int $appDbId,
        string $status,
        string $label,
        string $note,
        string $actor,
        ?int $reviewerUserId = null
    ): void {
        $stmt = $pdo->prepare(
            'INSERT INTO application_reviews (application_id, status, label, note, actor, reviewer_user_id)
             VALUES (:app_id, :status, :label, :note, :actor, :reviewer_user_id)'
        );
        $stmt->execute([
            ':app_id' => $appDbId,
            ':status' => $status,
            ':label' => $label,
            ':note' => $note,
            ':actor' => $actor,
            ':reviewer_user_id' => $reviewerUserId,
        ]);
    }

    /**
     * Authoritatively validates an explicitly chosen university programme offering.
     * Never silently falls back to the first available offering.
     */
    public static function validateSelectedOffering(
        PDO $pdo,
        string $offeringPublicId,
        ?string $universityPublicId = null,
        ?string $courseSlug = null,
        ?string $intakeLabel = null,
        bool $requireOpenWindow = true
    ): array {
        $cleanOfferingPid = trim($offeringPublicId);
        if ($cleanOfferingPid === '') {
            throw new DomainException('Please explicitly select a university programme offering.', 422);
        }

        $stmt = $pdo->prepare(
            'SELECT o.*, u.id AS univ_db_id, u.public_id AS univ_public_id, u.name AS univ_name,
                    u.is_active AS univ_active, u.partnership_status,
                    c.id AS course_db_id, c.slug AS course_slug, c.title AS course_title, c.status AS course_status,
                    p.name AS programme_name
             FROM university_programme_offerings o
             INNER JOIN universities u ON u.id = o.university_id
             INNER JOIN courses c ON c.id = o.course_id
             INNER JOIN programmes p ON p.id = o.programme_id
             WHERE o.public_id = :pid
             LIMIT 1'
        );
        $stmt->execute([':pid' => $cleanOfferingPid]);
        $row = $stmt->fetch();

        if (!$row) {
            throw new DomainException('Selected programme offering does not exist.', 422);
        }
        if ($universityPublicId !== null && trim($universityPublicId) !== '' && $row['univ_public_id'] !== trim($universityPublicId)) {
            throw new DomainException('Selected programme offering does not belong to the chosen university.', 422);
        }
        if ($courseSlug !== null && trim($courseSlug) !== '' && strtolower((string) $row['course_slug']) !== strtolower(trim($courseSlug))) {
            throw new DomainException('Selected course does not match the chosen programme offering.', 422);
        }
        if ($intakeLabel !== null && trim($intakeLabel) !== '' && (string) $row['intake_label'] !== trim($intakeLabel)) {
            throw new DomainException('Selected intake does not match the chosen programme offering.', 422);
        }
        if (empty($row['univ_active']) || !in_array($row['partnership_status'], ['active', 'provisional'], true)) {
            throw new DomainException('The selected institution is currently inactive or unavailable for admission.', 422);
        }
        if (empty($row['is_active']) || ($row['course_status'] ?? '') !== 'published') {
            throw new DomainException('The selected programme offering is currently inactive.', 422);
        }

        if ($requireOpenWindow) {
            $todayUtc = gmdate('Y-m-d');
            if (!empty($row['application_start_date']) && $todayUtc < (string) $row['application_start_date']) {
                throw new DomainException(
                    "Applications for {$row['offering_code']} ({$row['intake_label']}) open on {$row['application_start_date']}.",
                    422
                );
            }
            if (!empty($row['application_deadline']) && $todayUtc > (string) $row['application_deadline']) {
                throw new DomainException(
                    "The application deadline ({$row['application_deadline']}) has passed for {$row['offering_code']} ({$row['intake_label']}).",
                    422
                );
            }
        }

        return [
            'id' => (int) $row['id'],
            'publicId' => (string) $row['public_id'],
            'offeringCode' => (string) $row['offering_code'],
            'universityId' => (int) $row['univ_db_id'],
            'universityPublicId' => (string) $row['univ_public_id'],
            'universityName' => (string) $row['univ_name'],
            'courseId' => (int) $row['course_db_id'],
            'courseSlug' => (string) $row['course_slug'],
            'courseTitle' => (string) $row['course_title'],
            'programmeName' => (string) $row['programme_name'],
            'intakeLabel' => (string) $row['intake_label'],
        ];
    }

    public static function saveDraft(PDO $pdo, int $userId, array $data, ?string $draftPublicId = null): array
    {
        $existing = $draftPublicId ? self::findByPublicId($pdo, $draftPublicId, $userId) : null;
        if ($draftPublicId && !$existing) {
            throw new RuntimeException('Draft application not found.', 404);
        }
        if ($existing && $existing['status'] !== 'draft') {
            throw new DomainException('Submitted or finalized applications cannot be edited as drafts.', 409);
        }

        $offeringIdIn = trim((string) ($data['offering_id'] ?? ''));
        $universityIdIn = trim((string) ($data['university_id'] ?? ''));
        $intakeIn = trim((string) ($data['intake_label'] ?? ''));
        $courseSlugIn = trim((string) ($data['course_slug'] ?? ''));

        $resolvedCourseId = null;
        $resolvedCourseSlug = $courseSlugIn;
        $resolvedCourseTitle = '';
        $resolvedOfferingId = null;
        $resolvedIntake = null;

        if ($offeringIdIn !== '') {
            $offering = self::validateSelectedOffering(
                $pdo,
                $offeringIdIn,
                $universityIdIn !== '' ? $universityIdIn : null,
                $courseSlugIn !== '' ? $courseSlugIn : null,
                $intakeIn !== '' ? $intakeIn : null,
                true
            );
            $resolvedOfferingId = $offering['id'];
            $resolvedIntake = $offering['intakeLabel'];
            $resolvedCourseId = $offering['courseId'];
            $resolvedCourseSlug = $offering['courseSlug'];
            $resolvedCourseTitle = $offering['courseTitle'];
        } elseif ($existing && empty($existing['offeringId'])) {
            // Preserve legitimate legacy draft without silently assigning a default offering
            if ($universityIdIn !== '') {
                throw new DomainException('Please select a specific programme offering for the chosen university.', 422);
            }
            $lookupSlug = $courseSlugIn !== '' ? $courseSlugIn : (string) ($existing['courseSlug'] ?? '');
            $course = $lookupSlug !== '' ? CourseModel::findBySlug($pdo, $lookupSlug) : null;
            if (!$course) {
                throw new DomainException('Please select a valid university and programme offering.', 422);
            }
            $resolvedCourseId = (int) $course['id'];
            $resolvedCourseSlug = (string) $course['slug'];
            $resolvedCourseTitle = (string) $course['title'];
            $resolvedIntake = $existing['intakeLabel'] ?: null;
        } else {
            throw new DomainException('Please explicitly select an active university and programme offering.', 422);
        }

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_save_draft');
        }
        try {
            $note = sprintf('Draft saved at Step %d. Resume to finish submission.', $data['current_step']);

            if ($existing && $existing['status'] === 'draft') {
                $stmt = $pdo->prepare(
                    'UPDATE applications
                     SET course_id = :course_id, offering_id = :offering_id, intake_label = :intake_label,
                         course_slug = :course_slug, course_title = :course_title,
                         current_step = :current_step, declaration_accepted = :declaration_accepted,
                         review_note = :review_note, personal_json = :personal_json,
                         academic_json = :academic_json, contact_json = :contact_json
                     WHERE id = :id AND user_id = :user_id'
                );
                $stmt->execute([
                    ':course_id' => $resolvedCourseId,
                    ':offering_id' => $resolvedOfferingId,
                    ':intake_label' => $resolvedIntake,
                    ':course_slug' => $resolvedCourseSlug,
                    ':course_title' => $resolvedCourseTitle,
                    ':current_step' => $data['current_step'],
                    ':declaration_accepted' => $data['declaration_accepted'],
                    ':review_note' => $note,
                    ':personal_json' => json_encode($data['personal'], JSON_UNESCAPED_UNICODE),
                    ':academic_json' => json_encode($data['academic'], JSON_UNESCAPED_UNICODE),
                    ':contact_json' => json_encode($data['contact'], JSON_UNESCAPED_UNICODE),
                    ':id' => $existing['dbId'],
                    ':user_id' => $userId,
                ]);
                $appDbId = (int) $existing['dbId'];
                $publicId = $existing['id'];
            } else {
                $publicId = 'app-' . bin2hex(random_bytes(6));
                $refId = generateReferenceId('APP');
                $stmt = $pdo->prepare(
                    'INSERT INTO applications (
                        public_id, reference_id, user_id, course_id, offering_id, intake_label,
                        course_slug, course_title, status, current_step, declaration_accepted, review_note,
                        personal_json, academic_json, contact_json, submitted_at
                     ) VALUES (
                        :public_id, :reference_id, :user_id, :course_id, :offering_id, :intake_label,
                        :course_slug, :course_title, :status, :current_step, :declaration_accepted, :review_note,
                        :personal_json, :academic_json, :contact_json, UTC_TIMESTAMP()
                     )'
                );
                $stmt->execute([
                    ':public_id' => $publicId,
                    ':reference_id' => $refId,
                    ':user_id' => $userId,
                    ':course_id' => $resolvedCourseId,
                    ':offering_id' => $resolvedOfferingId,
                    ':intake_label' => $resolvedIntake,
                    ':course_slug' => $resolvedCourseSlug,
                    ':course_title' => $resolvedCourseTitle,
                    ':status' => 'draft',
                    ':current_step' => $data['current_step'],
                    ':declaration_accepted' => $data['declaration_accepted'],
                    ':review_note' => $note,
                    ':personal_json' => json_encode($data['personal'], JSON_UNESCAPED_UNICODE),
                    ':academic_json' => json_encode($data['academic'], JSON_UNESCAPED_UNICODE),
                    ':contact_json' => json_encode($data['contact'], JSON_UNESCAPED_UNICODE),
                ]);
                $appDbId = (int) $pdo->lastInsertId();
                self::addReviewHistory(
                    $pdo,
                    $appDbId,
                    'draft',
                    'Draft Saved',
                    sprintf('Saved application progress at Step %d.', $data['current_step']),
                    'Applicant'
                );
            }

            self::replaceDocuments($pdo, $appDbId, $data['documents']);
            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_save_draft');
            }
            return self::findByPublicId($pdo, $publicId, $userId) ?? [];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_save_draft');
            }
            throw $e;
        }
    }

    public static function submitApplication(PDO $pdo, int $userId, array $data, ?string $draftPublicId = null): array
    {
        $existing = $draftPublicId ? self::findByPublicId($pdo, $draftPublicId, $userId) : null;
        if ($draftPublicId && !$existing) {
            throw new RuntimeException('Draft application not found.', 404);
        }
        if ($existing && $existing['status'] !== 'draft') {
            throw new DomainException('This application has already been submitted.', 409);
        }

        // Strict offering validation: universityId & offeringId are mandatory and checked against open deadline
        $universityIdIn = trim((string) ($data['university_id'] ?? ''));
        $offeringIdIn = trim((string) ($data['offering_id'] ?? ''));
        if ($universityIdIn === '' || $offeringIdIn === '') {
            throw new DomainException('Please select both a university and a valid programme offering before submitting.', 422);
        }

        $offering = self::validateSelectedOffering(
            $pdo,
            $offeringIdIn,
            $universityIdIn,
            trim((string) ($data['course_slug'] ?? '')) ?: null,
            trim((string) ($data['intake_label'] ?? '')) ?: null,
            true
        );

        $dupSql = "SELECT reference_id FROM applications
                   WHERE user_id = :user_id AND course_slug = :course_slug
                     AND status IN ('submitted','under_review','approved','payment_pending','more_info_required','enrolled')";
        $dupParams = [':user_id' => $userId, ':course_slug' => $offering['courseSlug']];
        if ($draftPublicId) {
            $dupSql .= ' AND public_id != :draft_public_id';
            $dupParams[':draft_public_id'] = $draftPublicId;
        }
        $dupSql .= ' LIMIT 1';
        $dupStmt = $pdo->prepare($dupSql);
        $dupStmt->execute($dupParams);
        $dupRef = $dupStmt->fetchColumn();
        if ($dupRef !== false) {
            throw new DomainException("You already have an active application ({$dupRef}) for this programme.", 409);
        }

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_submit_app');
        }
        try {
            $note = 'Application received. Pending admissions committee document review.';

            if ($existing && $existing['status'] === 'draft') {
                $stmt = $pdo->prepare(
                    'UPDATE applications
                     SET course_id = :course_id, offering_id = :offering_id, intake_label = :intake_label,
                         course_slug = :course_slug, course_title = :course_title,
                         status = :status, current_step = 6, declaration_accepted = 1,
                         review_note = :review_note, personal_json = :personal_json,
                         academic_json = :academic_json, contact_json = :contact_json,
                         submitted_at = UTC_TIMESTAMP()
                     WHERE id = :id AND user_id = :user_id'
                );
                $stmt->execute([
                    ':course_id' => $offering['courseId'],
                    ':offering_id' => $offering['id'],
                    ':intake_label' => $offering['intakeLabel'],
                    ':course_slug' => $offering['courseSlug'],
                    ':course_title' => $offering['courseTitle'],
                    ':status' => 'submitted',
                    ':review_note' => $note,
                    ':personal_json' => json_encode($data['personal'], JSON_UNESCAPED_UNICODE),
                    ':academic_json' => json_encode($data['academic'], JSON_UNESCAPED_UNICODE),
                    ':contact_json' => json_encode($data['contact'], JSON_UNESCAPED_UNICODE),
                    ':id' => $existing['dbId'],
                    ':user_id' => $userId,
                ]);
                $appDbId = (int) $existing['dbId'];
                $publicId = $existing['id'];
                $refId = $existing['referenceId'];
            } else {
                $publicId = 'app-' . bin2hex(random_bytes(6));
                $refId = generateReferenceId('APP');
                $stmt = $pdo->prepare(
                    'INSERT INTO applications (
                        public_id, reference_id, user_id, course_id, offering_id, intake_label,
                        course_slug, course_title, status, current_step, declaration_accepted, review_note,
                        personal_json, academic_json, contact_json, submitted_at
                     ) VALUES (
                        :public_id, :reference_id, :user_id, :course_id, :offering_id, :intake_label,
                        :course_slug, :course_title, :status, 6, 1, :review_note,
                        :personal_json, :academic_json, :contact_json, UTC_TIMESTAMP()
                     )'
                );
                $stmt->execute([
                    ':public_id' => $publicId,
                    ':reference_id' => $refId,
                    ':user_id' => $userId,
                    ':course_id' => $offering['courseId'],
                    ':offering_id' => $offering['id'],
                    ':intake_label' => $offering['intakeLabel'],
                    ':course_slug' => $offering['courseSlug'],
                    ':course_title' => $offering['courseTitle'],
                    ':status' => 'submitted',
                    ':review_note' => $note,
                    ':personal_json' => json_encode($data['personal'], JSON_UNESCAPED_UNICODE),
                    ':academic_json' => json_encode($data['academic'], JSON_UNESCAPED_UNICODE),
                    ':contact_json' => json_encode($data['contact'], JSON_UNESCAPED_UNICODE),
                ]);
                $appDbId = (int) $pdo->lastInsertId();
            }

            self::replaceDocuments($pdo, $appDbId, $data['documents']);
            self::addReviewHistory(
                $pdo,
                $appDbId,
                'submitted',
                'Submitted',
                "Application submitted for {$offering['universityName']} · {$offering['courseTitle']} ({$offering['intakeLabel']}).",
                'Applicant'
            );

            // Sync helpful profile fields on the student user record
            $uStmt = $pdo->prepare(
                'UPDATE users
                 SET country_code = COALESCE(NULLIF(:country_code, ""), country_code),
                     phone = COALESCE(NULLIF(:phone, ""), phone),
                     city = COALESCE(NULLIF(:city, ""), city),
                     highest_qualification = COALESCE(NULLIF(:qual, ""), highest_qualification),
                     institution = COALESCE(NULLIF(:inst, ""), institution),
                     graduation_year = COALESCE(NULLIF(:gyear, ""), graduation_year),
                     percentage_or_gpa = COALESCE(NULLIF(:score, ""), percentage_or_gpa)
                 WHERE id = :id'
            );
            $uStmt->execute([
                ':country_code' => $data['contact']['countryCode'] ?? '',
                ':phone' => $data['contact']['phone'] ?? '',
                ':city' => $data['contact']['city'] ?? '',
                ':qual' => $data['academic']['highestQualification'] ?? '',
                ':inst' => $data['academic']['institution'] ?? '',
                ':gyear' => $data['academic']['graduationYear'] ?? '',
                ':score' => $data['academic']['score'] ?? '',
                ':id' => $userId,
            ]);

            NotificationModel::create(
                $pdo,
                $userId,
                'Application Submitted: ' . $offering['courseTitle'],
                "Reference {$refId} ({$offering['universityName']} · {$offering['intakeLabel']}) is now in the admissions review queue."
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_submit_app');
            }
            return self::findByPublicId($pdo, $publicId, $userId) ?? [];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_submit_app');
            }
            throw $e;
        }
    }

    /**
     * Authorised Super Admin manual correction for legacy submitted records with missing/inconsistent offering_id.
     */
    public static function correctOfferingRelationship(
        PDO $pdo,
        string $appPublicId,
        string $offeringPublicId,
        int $adminUserId,
        string $adminEmail,
        string $reason
    ): array {
        $cleanReason = trim($reason);
        if (mb_strlen($cleanReason, 'UTF-8') < 5) {
            throw new DomainException('A correction reason of at least 5 characters is required.', 422);
        }

        $offering = self::validateSelectedOffering($pdo, $offeringPublicId, null, null, null, false);

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_correct_offering');
        }
        try {
            $stmt = $pdo->prepare('SELECT * FROM applications WHERE public_id = :pid LIMIT 1 FOR UPDATE');
            $stmt->execute([':pid' => $appPublicId]);
            $app = $stmt->fetch();
            if (!$app) {
                throw new RuntimeException('Application not found.', 404);
            }
            if ($app['status'] === 'enrolled') {
                throw new DomainException('Enrolled applications cannot have their offering reassigned.', 409);
            }
            if (!empty($app['course_id']) && (int) $app['course_id'] !== $offering['courseId']) {
                throw new DomainException('Corrected offering must match the application programme course.', 422);
            }

            $upd = $pdo->prepare(
                'UPDATE applications
                 SET offering_id = :offering_id,
                     course_id = :course_id,
                     intake_label = :intake_label
                 WHERE id = :id'
            );
            $upd->execute([
                ':offering_id' => $offering['id'],
                ':course_id' => $offering['courseId'],
                ':intake_label' => $offering['intakeLabel'],
                ':id' => (int) $app['id'],
            ]);

            self::addReviewHistory(
                $pdo,
                (int) $app['id'],
                (string) $app['status'],
                'Offering Relationship Corrected',
                $cleanReason,
                'SkillsPath Super Admin',
                $adminUserId
            );

            AuditLogModel::record(
                $pdo,
                'admin.application_offering_corrected',
                'warning',
                $adminUserId,
                $adminEmail,
                'admin',
                'application',
                $appPublicId,
                [
                    'previousOfferingId' => $app['offering_id'],
                    'newOfferingId' => $offering['id'],
                    'offeringCode' => $offering['offeringCode'],
                    'reason' => $cleanReason,
                ]
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_correct_offering');
            }
            return self::findByPublicId($pdo, $appPublicId) ?? [];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_correct_offering');
            }
            throw $e;
        }
    }

    public static function resubmitDocuments(PDO $pdo, int $userId, string $appPublicId, array $documents, string $note = ''): array
    {
        $existing = self::findByPublicId($pdo, $appPublicId, $userId);
        if (!$existing) {
            throw new RuntimeException('Application not found.');
        }
        if (!in_array($existing['status'], ['more_info_required', 'submitted', 'under_review'], true)) {
            throw new DomainException('Documents can only be updated while the application is open for review.');
        }

        $pdo->beginTransaction();
        try {
            $appDbId = (int) $existing['dbId'];
            $reviewNote = $note !== ''
                ? "Updated documents uploaded ({$note}). Back under review."
                : 'Updated documents uploaded by applicant. Back under review.';

            $stmt = $pdo->prepare(
                'UPDATE applications SET status = :status, review_note = :note WHERE id = :id AND user_id = :user_id'
            );
            $stmt->execute([
                ':status' => 'under_review',
                ':note' => $reviewNote,
                ':id' => $appDbId,
                ':user_id' => $userId,
            ]);

            self::replaceDocuments($pdo, $appDbId, $documents);
            self::addReviewHistory($pdo, $appDbId, 'under_review', 'Under Review', $reviewNote, 'Applicant');

            $pdo->commit();
            return self::findByPublicId($pdo, $appPublicId, $userId) ?? [];
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    public static function reviewApplication(
        PDO $pdo,
        string $appPublicId,
        string $newStatus,
        string $reviewNote,
        string $actorName = 'Admissions Committee',
        ?int $reviewerUserId = null
    ): array {
        $allowedTargets = ['under_review', 'more_info_required', 'approved', 'rejected', 'withdrawn'];
        if (!in_array($newStatus, $allowedTargets, true)) {
            throw new DomainException('Invalid application review status target.');
        }

        $existing = self::findByPublicId($pdo, $appPublicId, null);
        if (!$existing) {
            throw new RuntimeException('Application not found.');
        }

        $currentStatus = (string) ($existing['status'] ?? '');
        $allowedTransitions = [
            'submitted' => ['under_review', 'more_info_required', 'approved', 'rejected', 'withdrawn'],
            'under_review' => ['under_review', 'more_info_required', 'approved', 'rejected', 'withdrawn'],
            'more_info_required' => ['under_review', 'approved', 'rejected', 'withdrawn'],
            'approved' => ['rejected', 'withdrawn'],
            'payment_pending' => ['rejected', 'withdrawn'],
        ];

        $validNext = $allowedTransitions[$currentStatus] ?? [];
        if (!in_array($newStatus, $validNext, true)) {
            throw new DomainException(
                sprintf("Cannot transition application from '%s' to '%s'.", $currentStatus, $newStatus)
            );
        }

        $defaultNotes = [
            'approved' => 'Approved — proceed to tuition payment to unlock Smart Campus.',
            'rejected' => 'Application not approved in this review cycle.',
            'withdrawn' => 'Application marked as withdrawn.',
            'more_info_required' => 'More information / clearer documents required.',
            'under_review' => 'Application moved to Under Review.',
        ];
        $finalNote = trim($reviewNote) !== '' ? trim($reviewNote) : ($defaultNotes[$newStatus] ?? 'Status updated.');
        $label = ucwords(str_replace('_', ' ', $newStatus));

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_review_app');
        }
        try {
            $appDbId = (int) $existing['dbId'];
            $stmt = $pdo->prepare('UPDATE applications SET status = :status, review_note = :note WHERE id = :id');
            $stmt->execute([
                ':status' => $newStatus,
                ':note' => $finalNote,
                ':id' => $appDbId,
            ]);

            self::addReviewHistory($pdo, $appDbId, $newStatus, $label, $finalNote, $actorName, $reviewerUserId);
            NotificationModel::create(
                $pdo,
                (int) $existing['studentDbId'],
                $existing['courseTitle'] . ': ' . strtoupper(str_replace('_', ' ', $newStatus)),
                $finalNote
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_review_app');
            }
            return self::findByPublicId($pdo, $appPublicId, null) ?? [];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_review_app');
            }
            throw $e;
        }
    }

    public static function listForInstitution(PDO $pdo, int $universityDbId, ?string $statusFilter = null): array
    {
        $sql = "SELECT a.*, u.public_id AS student_public_id, u.full_name AS student_name, u.email AS student_email,
                       o.public_id AS offering_public_id, o.offering_code,
                       COALESCE(o.intake_label, a.intake_label) AS resolved_intake_label,
                       un.public_id AS university_public_id,
                       COALESCE(un.name, c.university) AS university_name,
                       p.name AS programme_name
                FROM applications a
                INNER JOIN users u ON u.id = a.user_id
                LEFT JOIN courses c ON c.id = a.course_id
                LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
                LEFT JOIN universities un ON un.id = COALESCE(o.university_id, c.university_id)
                LEFT JOIN programmes p ON p.id = COALESCE(o.programme_id, c.programme_id)
                WHERE COALESCE(o.university_id, c.university_id) = :univ_id
                  AND a.status <> 'draft'";
        $params = [':univ_id' => $universityDbId];
        if ($statusFilter !== null && $statusFilter !== '' && $statusFilter !== 'all') {
            $sql .= ' AND a.status = :status';
            $params[':status'] = $statusFilter;
        }
        $sql .= ' ORDER BY a.updated_at DESC, a.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return self::hydrateApplications($pdo, $stmt->fetchAll(), false);
    }

    public static function submitInstitutionRecommendation(
        PDO $pdo,
        string $appPublicId,
        int $universityDbId,
        string $recommendation,
        string $note,
        string $actorName,
        int $reviewerUserId
    ): array {
        $allowedRecs = ['recommend_approve', 'recommend_more_info', 'recommend_reject'];
        if (!in_array($recommendation, $allowedRecs, true)) {
            throw new DomainException('Invalid institution recommendation value.', 422);
        }

        $stmt = $pdo->prepare(
            'SELECT a.id, a.public_id, a.status, a.user_id, a.course_title,
                    COALESCE(o.university_id, c.university_id) AS resolved_university_id
             FROM applications a
             LEFT JOIN courses c ON c.id = a.course_id
             LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
             WHERE a.public_id = :pid
             LIMIT 1'
        );
        $stmt->execute([':pid' => $appPublicId]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('Application not found.', 404);
        }
        if ((int) ($row['resolved_university_id'] ?? 0) !== $universityDbId) {
            throw new DomainException('You may only review applications belonging to your assigned institution.', 403);
        }

        $currentStatus = (string) ($row['status'] ?? '');
        if (!in_array($currentStatus, ['submitted', 'under_review', 'more_info_required'], true)) {
            throw new DomainException("Recommendations cannot be modified when application status is '{$currentStatus}'.", 409);
        }

        $recLabels = [
            'recommend_approve' => 'Recommended for Approval',
            'recommend_more_info' => 'Recommend Additional Information',
            'recommend_reject' => 'Recommended for Rejection',
        ];
        $label = $recLabels[$recommendation];
        $cleanNote = trim($note) !== '' ? trim($note) : $label;
        $nextStatus = $currentStatus === 'submitted' ? 'under_review' : $currentStatus;

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        }
        try {
            $appDbId = (int) $row['id'];
            $upd = $pdo->prepare(
                'UPDATE applications
                 SET status = :status,
                     institution_recommendation = :rec,
                     institution_recommendation_note = :note,
                     institution_recommended_by = :by_user,
                     institution_recommended_at = UTC_TIMESTAMP()
                 WHERE id = :id'
            );
            $upd->execute([
                ':status' => $nextStatus,
                ':rec' => $recommendation,
                ':note' => $cleanNote,
                ':by_user' => $reviewerUserId,
                ':id' => $appDbId,
            ]);

            self::addReviewHistory(
                $pdo,
                $appDbId,
                $recommendation,
                $label,
                $cleanNote,
                $actorName . ' (Institution Admin)',
                $reviewerUserId
            );

            if ($startedTx) {
                $pdo->commit();
            }
            return self::findByPublicId($pdo, $appPublicId, null) ?? [];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
