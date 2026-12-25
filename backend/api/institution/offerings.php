<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();
    $instUser = requireInstitutionAdmin($pdo);
    $universityDbId = (int) $instUser['institutionDbId'];

    if ($method === 'POST') {
        $input = readJsonBody();
        $action = strtolower(cleanString($input['action'] ?? '', 60));

        if ($action !== 'update_admission_requirements') {
            jsonError('Unsupported institution offerings action.', 400);
        }

        $offPid = cleanString($input['offeringId'] ?? '', 40);
        if ($offPid === '') {
            jsonError('Offering ID is required.', 422);
        }

        $oStmt = $pdo->prepare(
            'SELECT id, university_id, offering_code FROM university_programme_offerings WHERE public_id = :pid LIMIT 1'
        );
        $oStmt->execute([':pid' => $offPid]);
        $offRow = $oStmt->fetch();
        if (!$offRow) {
            jsonError('Programme offering not found.', 404);
        }
        if ((int) $offRow['university_id'] !== $universityDbId) {
            jsonError('Forbidden. You may only configure admission requirements for your assigned institution.', 403);
        }

        $eligQual = cleanString($input['eligibilityQualification'] ?? '', 255);
        $minMarks = cleanString($input['minMarksRequirement'] ?? '', 120);
        $workExp = cleanString($input['workExperienceRequirement'] ?? '', 120);
        $reqDocsIn = is_array($input['requiredDocuments'] ?? null) ? $input['requiredDocuments'] : null;

        $cleanDocs = null;
        if ($reqDocsIn !== null) {
            $cleanDocs = [];
            foreach (array_slice($reqDocsIn, 0, 12) as $d) {
                if (!is_array($d)) continue;
                $label = cleanString($d['label'] ?? '', 140);
                if ($label === '') continue;
                $cat = strtolower(cleanString($d['category'] ?? 'supporting', 40));
                if (!in_array($cat, ['identity', 'academic', 'experience', 'supporting'], true)) {
                    $cat = 'supporting';
                }
                $cleanDocs[] = [
                    'category' => $cat,
                    'label' => $label,
                    'mandatory' => !empty($d['mandatory']),
                ];
            }
            if (empty($cleanDocs)) {
                $cleanDocs = null;
            }
        }

        $upd = $pdo->prepare(
            'UPDATE university_programme_offerings
             SET eligibility_qualification = :eq,
                 min_marks_requirement = :mm,
                 work_experience_requirement = :we,
                 required_documents_json = :rd
             WHERE id = :id AND university_id = :uid'
        );
        $upd->execute([
            ':eq' => $eligQual !== '' ? $eligQual : null,
            ':mm' => $minMarks !== '' ? $minMarks : null,
            ':we' => $workExp !== '' ? $workExp : null,
            ':rd' => $cleanDocs !== null ? json_encode($cleanDocs, JSON_UNESCAPED_UNICODE) : null,
            ':id' => (int) $offRow['id'],
            ':uid' => $universityDbId,
        ]);

        AuditLogModel::record(
            $pdo,
            'institution.admission_requirements_updated',
            'success',
            (int) $instUser['dbId'],
            (string) $instUser['email'],
            'institution_admin',
            'offering',
            $offPid,
            [
                'offeringCode' => $offRow['offering_code'],
                'universityId' => $instUser['assignedInstitution']['universityId'] ?? '',
                'hasEligibilityQualification' => $eligQual !== '',
                'hasMinMarks' => $minMarks !== '',
                'hasWorkExperience' => $workExp !== '',
                'requiredDocumentsCount' => $cleanDocs !== null ? count($cleanDocs) : 0,
            ]
        );

        jsonSuccess('Admission requirements updated for offering.', [
            'offeringId' => $offPid,
            'eligibilityQualification' => $eligQual !== '' ? $eligQual : null,
            'minMarksRequirement' => $minMarks !== '' ? $minMarks : null,
            'workExperienceRequirement' => $workExp !== '' ? $workExp : null,
            'requiredDocuments' => $cleanDocs,
        ]);
    }

    $requestedUniv = cleanString($_GET['universityId'] ?? '', 40);
    if ($requestedUniv !== '' && $requestedUniv !== ($instUser['assignedInstitution']['universityId'] ?? '')) {
        jsonError('Forbidden. You may only view offerings belonging to your assigned institution.', 403);
    }

    $offeringPublicId = cleanString($_GET['id'] ?? '', 40);
    $params = [
        ':univ_id' => $universityDbId,
        ':univ_id_e' => $universityDbId,
    ];
    $whereExtra = '';
    if ($offeringPublicId !== '') {
        $whereExtra = ' AND o.public_id = :off_pid';
        $params[':off_pid'] = $offeringPublicId;
    }

    // Strictly non-financial projection of offerings scoped to this institution
    $stmt = $pdo->prepare(
        "SELECT o.public_id, o.offering_code, o.intake_label, o.study_mode,
                o.application_start_date, o.application_deadline, o.intake_start_date,
                o.is_active, o.offering_review_status,
                o.eligibility_qualification, o.min_marks_requirement,
                o.work_experience_requirement, o.required_documents_json,
                o.created_at, o.updated_at,
                p.name AS programme_name, p.level_type AS programme_type,
                c.id AS course_id, c.slug AS course_slug, c.title AS course_title,
                c.duration_months, c.level AS course_level,
                un.public_id AS university_public_id, un.name AS university_name,
                COUNT(DISTINCT CASE
                    WHEN e.status = 'active' AND a.status = 'enrolled' AND pay.status = 'succeeded'
                    THEN e.id
                END) AS confirmed_enrolment_count
         FROM university_programme_offerings o
         INNER JOIN universities un ON un.id = o.university_id
         INNER JOIN programmes p ON p.id = o.programme_id
         INNER JOIN courses c ON c.id = o.course_id
         LEFT JOIN enrollments e ON e.offering_id = o.id AND e.university_id = :univ_id_e
         LEFT JOIN applications a ON a.id = e.application_id
         LEFT JOIN payments pay ON pay.id = e.payment_id
         WHERE o.university_id = :univ_id {$whereExtra}
         GROUP BY o.id, o.public_id, o.offering_code, o.intake_label, o.study_mode,
                  o.application_start_date, o.application_deadline, o.intake_start_date,
                  o.is_active, o.created_at, o.updated_at,
                  p.name, p.level_type, c.id, c.slug, c.title, c.duration_months, c.level,
                  un.public_id, un.name
         ORDER BY o.is_active DESC, c.title ASC, o.id ASC"
    );
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    if ($offeringPublicId !== '' && empty($rows)) {
        jsonError('Programme offering not found for your institution.', 404);
    }

    $offerings = array_map(static fn(array $r): array => [
        'id' => $r['public_id'],
        'offeringCode' => $r['offering_code'],
        'universityId' => $r['university_public_id'],
        'universityName' => $r['university_name'],
        'programmeName' => $r['programme_name'],
        'programmeType' => $r['programme_type'],
        'courseId' => (int) $r['course_id'],
        'courseSlug' => $r['course_slug'],
        'courseTitle' => $r['course_title'],
        'courseLevel' => $r['course_level'],
        'durationMonths' => (int) $r['duration_months'],
        'intakeLabel' => $r['intake_label'],
        'studyMode' => $r['study_mode'],
        'applicationStartDate' => $r['application_start_date'] ?? null,
        'applicationDeadline' => $r['application_deadline'] ?? null,
        'intakeStartDate' => $r['intake_start_date'] ?? null,
        'isActive' => !empty($r['is_active']),
        'offeringReviewStatus' => $r['offering_review_status'] ?? 'sample',
        'eligibilityQualification' => $r['eligibility_qualification'] ?? null,
        'minMarksRequirement' => $r['min_marks_requirement'] ?? null,
        'workExperienceRequirement' => $r['work_experience_requirement'] ?? null,
        'requiredDocuments' => !empty($r['required_documents_json'])
            ? (json_decode((string) $r['required_documents_json'], true) ?: null)
            : null,
        'confirmedEnrolmentCount' => (int) $r['confirmed_enrolment_count'],
        'createdAt' => gmdate('c', strtotime((string) $r['created_at']) ?: time()),
        'updatedAt' => gmdate('c', strtotime((string) $r['updated_at']) ?: time()),
    ], $rows);

    if ($offeringPublicId !== '') {
        jsonSuccess('Institution programme offering loaded.', ['offering' => $offerings[0]]);
    }

    jsonSuccess('Institution programme offerings loaded.', [
        'offerings' => $offerings,
        'count' => count($offerings),
    ]);
} catch (Throwable $e) {
    error_log('[institution/offerings] ' . $e->getMessage());
    jsonError('Institution offerings service is temporarily unavailable.', 503);
}
