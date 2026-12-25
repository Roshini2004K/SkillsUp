<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $universityPid = cleanString($_GET['universityId'] ?? '', 40);
    $courseSlug = strtolower(cleanString($_GET['courseSlug'] ?? '', 140));
    $todayUtc = gmdate('Y-m-d');

    $univStmt = $pdo->prepare(
        "SELECT u.public_id, u.slug, u.name, u.country, u.partnership_status,
                COUNT(o.id) AS active_offering_count
         FROM universities u
         INNER JOIN university_programme_offerings o
           ON o.university_id = u.id
          AND o.is_active = 1
          AND o.offering_review_status = 'approved'
          AND (o.application_start_date IS NULL OR o.application_start_date <= :today_u_start)
          AND (o.application_deadline IS NULL OR o.application_deadline >= :today_u_end)
         INNER JOIN courses c
           ON c.id = o.course_id AND c.status = 'published'
         WHERE u.is_active = 1
           AND u.partnership_status IN ('active', 'provisional')
         GROUP BY u.id, u.public_id, u.slug, u.name, u.country, u.partnership_status
         HAVING active_offering_count > 0
         ORDER BY u.name ASC"
    );
    $univStmt->execute([
        ':today_u_start' => $todayUtc,
        ':today_u_end' => $todayUtc,
    ]);
    $universities = array_map(static fn(array $r): array => [
        'id' => $r['public_id'],
        'slug' => $r['slug'],
        'name' => $r['name'],
        'country' => $r['country'],
        'partnershipStatus' => $r['partnership_status'],
        'activeOfferingCount' => (int) $r['active_offering_count'],
    ], $univStmt->fetchAll());

    $where = [
        'o.is_active = 1',
        "o.offering_review_status = 'approved'",
        'u.is_active = 1',
        "u.partnership_status IN ('active', 'provisional')",
        "c.status = 'published'",
        '(o.application_start_date IS NULL OR o.application_start_date <= :today_start)',
        '(o.application_deadline IS NULL OR o.application_deadline >= :today_end)',
    ];
    $params = [
        ':today_start' => $todayUtc,
        ':today_end' => $todayUtc,
    ];
    if ($universityPid !== '') {
        $where[] = 'u.public_id = :univ_pid';
        $params[':univ_pid'] = $universityPid;
    }
    if ($courseSlug !== '') {
        $where[] = 'c.slug = :course_slug';
        $params[':course_slug'] = $courseSlug;
    }

    $offStmt = $pdo->prepare(
        'SELECT o.public_id, o.offering_code, o.intake_label, o.study_mode,
                o.application_start_date, o.application_deadline, o.intake_start_date,
                o.is_active,
                o.eligibility_qualification, o.min_marks_requirement,
                o.work_experience_requirement, o.required_documents_json,
                u.public_id AS university_public_id, u.name AS university_name, u.country AS university_country,
                p.id AS programme_id, p.name AS programme_name, p.level_type AS programme_type,
                p.eligibility_overview AS programme_eligibility_overview,
                c.slug AS course_slug, c.title AS course_title, c.duration_months, c.level AS course_level
         FROM university_programme_offerings o
         INNER JOIN universities u ON u.id = o.university_id
         INNER JOIN programmes p ON p.id = o.programme_id
         INNER JOIN courses c ON c.id = o.course_id
         WHERE ' . implode(' AND ', $where) . '
         ORDER BY u.name ASC, c.title ASC, o.id ASC'
    );
    $offStmt->execute($params);

    $offerings = array_map(static function (array $r) use ($todayUtc): array {
        $start = $r['application_start_date'] ?: null;
        $deadline = $r['application_deadline'] ?: null;
        $notStarted = $start !== null && $todayUtc < $start;
        $expired = $deadline !== null && $todayUtc > $deadline;
        $isAccepting = !empty($r['is_active']) && !$notStarted && !$expired;

        $availabilityNote = 'Open for applications';
        if ($notStarted) {
            $availabilityNote = "Opens on {$start}";
        } elseif ($expired) {
            $availabilityNote = "Application deadline passed ({$deadline})";
        }

        return [
            'id' => $r['public_id'],
            'offeringCode' => $r['offering_code'],
            'universityId' => $r['university_public_id'],
            'universityName' => $r['university_name'],
            'universityCountry' => $r['university_country'],
            'programmeId' => (int) $r['programme_id'],
            'programmeName' => $r['programme_name'],
            'programmeType' => $r['programme_type'],
            'courseSlug' => $r['course_slug'],
            'courseTitle' => $r['course_title'],
            'courseLevel' => $r['course_level'],
            'durationMonths' => (int) $r['duration_months'],
            'intakeLabel' => $r['intake_label'],
            'studyMode' => $r['study_mode'],
            'applicationStartDate' => $start,
            'applicationDeadline' => $deadline,
            'intakeStartDate' => $r['intake_start_date'] ?: null,
            'isActive' => !empty($r['is_active']),
            'isAcceptingApplications' => $isAccepting,
            'availabilityNote' => $availabilityNote,
            'eligibilityQualification' => $r['eligibility_qualification'] ?: null,
            'minMarksRequirement' => $r['min_marks_requirement'] ?: null,
            'workExperienceRequirement' => $r['work_experience_requirement'] ?: null,
            'requiredDocuments' => !empty($r['required_documents_json'])
                ? (json_decode((string) $r['required_documents_json'], true) ?: null)
                : null,
            'programmeEligibilityOverview' => $r['programme_eligibility_overview'] ?: null,
        ];
    }, $offStmt->fetchAll());

    jsonSuccess('Active universities and programme offerings loaded.', [
        'universities' => $universities,
        'offerings' => $offerings,
        'todayUtc' => $todayUtc,
    ]);
} catch (Throwable $e) {
    error_log('[offerings] ' . $e->getMessage());
    jsonError('Offerings catalog service is temporarily unavailable.', 503);
}
