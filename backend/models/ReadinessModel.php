<?php

declare(strict_types=1);

require_once __DIR__ . '/DocumentModel.php';
require_once __DIR__ . '/AuditLogModel.php';

class ReadinessModel
{
    public const VALID_QUALIFICATIONS = [
        'bachelors' => "Recognised Bachelor's Degree",
        'masters' => "Master's Degree or Higher",
        'diploma_equiv' => 'Undergraduate Diploma / Equivalent Pathway',
        'high_school' => 'Secondary / High School Only',
        'other' => 'Other / Not Listed',
    ];

    public static function assess(PDO $pdo, ?int $userId, array $input): array
    {
        $courseSlug = strtolower(trim((string) ($input['courseSlug'] ?? '')));
        $qual = strtolower(trim((string) ($input['qualificationLevel'] ?? '')));
        $hasTranscripts = !empty($input['hasTranscripts']);
        $hasPhotoId = !empty($input['hasPhotoId']);
        $expYears = isset($input['experienceYears']) && $input['experienceYears'] !== ''
            ? max(0, min(60, (int) $input['experienceYears']))
            : null;

        if ($courseSlug === '') {
            throw new RuntimeException('Please select a programme to check admission readiness.', 422);
        }
        if (!array_key_exists($qual, self::VALID_QUALIFICATIONS)) {
            throw new RuntimeException('Please select your highest educational qualification.', 422);
        }

        $stmt = $pdo->prepare(
            "SELECT c.*, p.name AS programme_name, p.level_type, p.eligibility_overview
             FROM courses c
             INNER JOIN programmes p ON p.id = c.programme_id
             WHERE c.slug = :slug AND c.status = 'published'
             LIMIT 1"
        );
        $stmt->execute([':slug' => $courseSlug]);
        $course = $stmt->fetch();
        if (!$course) {
            throw new RuntimeException('Selected programme was not found.', 404);
        }

        $todayUtc = gmdate('Y-m-d');
        $offStmt = $pdo->prepare(
            "SELECT o.public_id, o.offering_code, o.intake_label, o.application_start_date, o.application_deadline,
                    u.name AS university_name
             FROM university_programme_offerings o
             INNER JOIN universities u ON u.id = o.university_id
             WHERE o.course_id = :cid AND o.is_active = 1 AND u.is_active = 1
               AND u.partnership_status IN ('active', 'provisional')"
        );
        $offStmt->execute([':cid' => (int) $course['id']]);
        $offerings = $offStmt->fetchAll();
        $openOfferings = array_values(array_filter(
            $offerings,
            static fn(array $o): bool => (empty($o['application_start_date']) || $o['application_start_date'] <= $todayUtc)
                && (empty($o['application_deadline']) || $o['application_deadline'] >= $todayUtc)
        ));

        $satisfied = [];
        $notSatisfied = [];
        $missing = [];
        $explanations = [];

        $levelType = (string) ($course['level_type'] ?? $course['level']);
        $eligOverview = (string) ($course['eligibility_overview'] ?? '');

        if ($levelType === 'MBA') {
            if (in_array($qual, ['bachelors', 'masters'], true)) {
                $satisfied[] = "Academic qualification meets baseline MBA requirement ({$eligOverview}).";
            } elseif ($qual === 'diploma_equiv') {
                $notSatisfied[] = "MBA programmes require a recognised bachelor's degree; a diploma pathway requires institutional review.";
            } else {
                $notSatisfied[] = "MBA programmes require a recognised bachelor's degree.";
            }
        } else {
            if (in_array($qual, ['bachelors', 'masters', 'diploma_equiv'], true)) {
                $satisfied[] = "Academic qualification aligns with Postgraduate Diploma baseline ({$eligOverview}).";
            } else {
                $notSatisfied[] = "Postgraduate Diploma programmes require a recognised undergraduate qualification or equivalent diploma pathway.";
            }
        }

        if ($hasPhotoId) {
            $satisfied[] = 'Government Photo ID (Passport / National ID) confirmed available.';
        } else {
            $missing[] = 'Government Photo ID is required to submit a complete application.';
        }

        if ($hasTranscripts) {
            $satisfied[] = 'Degree Certificate & Academic Transcripts confirmed available.';
        } else {
            $missing[] = 'Degree Certificate & Academic Transcripts are required for Admissions verification.';
        }

        if ($expYears === null) {
            $missing[] = 'Years of work experience not provided (recommended for MBA & Executive applications).';
        } else {
            $satisfied[] = "Work experience recorded ({$expYears} year(s)).";
        }

        if (!empty($openOfferings)) {
            $satisfied[] = count($openOfferings) . ' active intake offering(s) currently open for applications.';
        } else {
            $missing[] = 'No active offering for this programme currently has an open application deadline.';
        }

        $docsRequired = [
            ['category' => 'identity', 'label' => DocumentModel::CATEGORIES['identity']['label'], 'required' => true, 'ready' => $hasPhotoId],
            ['category' => 'academic', 'label' => DocumentModel::CATEGORIES['academic']['label'], 'required' => true, 'ready' => $hasTranscripts],
            ['category' => 'experience', 'label' => DocumentModel::CATEGORIES['experience']['label'], 'required' => false, 'ready' => $expYears !== null],
        ];

        if (!empty($notSatisfied)) {
            $readinessStatus = 'incomplete';
            $recommendedNextAction = 'Review the unmet academic criteria or explore Postgraduate Diploma pathways.';
        } elseif (!empty($missing)) {
            $readinessStatus = 'conditional';
            $recommendedNextAction = !empty($openOfferings)
                ? 'Prepare the missing documents listed above before submitting your application.'
                : 'Save this programme to your shortlist and wait for the next open intake offering.';
        } else {
            $readinessStatus = 'ready';
            $recommendedNextAction = 'Proceed to /apply to select your university offering and submit your application.';
        }

        $explanations[] = $eligOverview !== ''
            ? "Verified Programme Rule: {$eligOverview}"
            : 'Verified Programme Rule: Subject to institutional review.';
        $explanations[] = 'This readiness assessment uses verified programme criteria and does not guarantee admission; final admission decisions rest with the Admissions Committee.';

        $payload = [
            'courseSlug' => (string) $course['slug'],
            'courseTitle' => (string) $course['title'],
            'programmeName' => (string) $course['programme_name'],
            'qualificationLevel' => $qual,
            'qualificationLabel' => self::VALID_QUALIFICATIONS[$qual],
            'readinessStatus' => $readinessStatus,
            'requirementsSatisfied' => $satisfied,
            'requirementsNotSatisfied' => $notSatisfied,
            'missingInformation' => $missing,
            'documentsRequired' => $docsRequired,
            'explanations' => $explanations,
            'recommendedNextAction' => $recommendedNextAction,
            'openOfferingsCount' => count($openOfferings),
            'assessedAt' => gmdate('c'),
        ];

        if ($userId !== null && $userId > 0) {
            $publicId = 'rdy-' . bin2hex(random_bytes(6));
            $up = $pdo->prepare(
                'INSERT INTO readiness_assessments (
                    public_id, user_id, course_id, qualification_level,
                    has_transcripts, has_photo_id, experience_years, readiness_status, result_json
                 ) VALUES (
                    :pid, :uid, :cid, :qual, :tr, :id_ok, :exp, :status, :res_json
                 )
                 ON DUPLICATE KEY UPDATE
                    qualification_level = VALUES(qualification_level),
                    has_transcripts = VALUES(has_transcripts),
                    has_photo_id = VALUES(has_photo_id),
                    experience_years = VALUES(experience_years),
                    readiness_status = VALUES(readiness_status),
                    result_json = VALUES(result_json)'
            );
            $up->execute([
                ':pid' => $publicId,
                ':uid' => $userId,
                ':cid' => (int) $course['id'],
                ':qual' => $qual,
                ':tr' => $hasTranscripts ? 1 : 0,
                ':id_ok' => $hasPhotoId ? 1 : 0,
                ':exp' => $expYears,
                ':status' => $readinessStatus,
                ':res_json' => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            ]);

            AuditLogModel::record(
                $pdo,
                'candidate.readiness_assessed',
                'success',
                $userId,
                null,
                'student',
                'readiness_assessment',
                $courseSlug,
                ['readinessStatus' => $readinessStatus]
            );
        }

        return $payload;
    }

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            'SELECT result_json FROM readiness_assessments WHERE user_id = :uid ORDER BY updated_at DESC, id DESC'
        );
        $stmt->execute([':uid' => $userId]);
        $out = [];
        foreach ($stmt->fetchAll() as $row) {
            $decoded = json_decode((string) $row['result_json'], true);
            if (is_array($decoded)) {
                $out[] = $decoded;
            }
        }
        return $out;
    }
}
