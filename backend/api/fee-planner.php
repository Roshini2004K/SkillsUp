<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/CourseModel.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $ctx = resolveAuthSessionContext($pdo, false);
    $authUser = $ctx['user'] ?? null;
    if (($authUser['role'] ?? '') === 'institution_admin') {
        jsonError('Institution administrators cannot access financial fee planners.', 403);
    }

    $courseSlug = strtolower(cleanString($_GET['courseSlug'] ?? '', 140));
    $countryCode = strtoupper(cleanString($_GET['countryCode'] ?? ($authUser['countryCode'] ?? 'IN'), 10));

    if ($courseSlug === '') {
        $allCourses = CourseModel::listPublished($pdo);
        jsonSuccess('Published programmes loaded for fee planning.', ['courses' => $allCourses]);
    }

    $course = CourseModel::findBySlug($pdo, $courseSlug);
    if (!$course) {
        jsonError('Selected programme not found.', 404);
    }

    $pricing = null;
    $missingInfo = [];
    try {
        $pricing = CourseModel::resolveAuthoritativePricing($pdo, $courseSlug, $countryCode);
    } catch (DomainException $e) {
        $missingInfo[] = $e->getMessage();
    }

    $todayUtc = gmdate('Y-m-d');
    $offStmt = $pdo->prepare(
        "SELECT o.public_id, o.offering_code, o.intake_label, o.study_mode, o.currency, o.fee_amount,
                o.application_start_date, o.application_deadline, o.intake_start_date,
                u.public_id AS university_id, u.name AS university_name
         FROM university_programme_offerings o
         INNER JOIN universities u ON u.id = o.university_id
         WHERE o.course_id = :cid AND o.is_active = 1 AND u.is_active = 1
         ORDER BY (o.application_deadline IS NULL OR o.application_deadline >= :today) DESC, o.id ASC"
    );
    $offStmt->execute([':cid' => (int) $course['id'], ':today' => $todayUtc]);
    $offerings = array_map(static function (array $o) use ($todayUtc): array {
        $isOpen = (empty($o['application_start_date']) || $o['application_start_date'] <= $todayUtc)
            && (empty($o['application_deadline']) || $o['application_deadline'] >= $todayUtc);
        return [
            'id' => $o['public_id'],
            'offeringCode' => $o['offering_code'],
            'universityId' => $o['university_id'],
            'universityName' => $o['university_name'],
            'intakeLabel' => $o['intake_label'],
            'studyMode' => $o['study_mode'],
            'currency' => $o['currency'],
            'feeAmount' => (float) $o['fee_amount'],
            'applicationStartDate' => $o['application_start_date'],
            'applicationDeadline' => $o['application_deadline'],
            'intakeStartDate' => $o['intake_start_date'],
            'isOpen' => $isOpen,
        ];
    }, $offStmt->fetchAll());

    if (empty($offerings)) {
        $missingInfo[] = 'No active university offering is currently configured for this programme.';
    } elseif (!array_filter($offerings, static fn(array $o): bool => $o['isOpen'])) {
        $missingInfo[] = 'All configured university intakes for this programme have passed their application deadline. Payment due dates will be confirmed when the next intake opens.';
    }

    // Payment schedule uses verified single-settlement schedule unless installment rules are configured
    $schedule = $pricing ? [
        [
            'step' => 1,
            'label' => 'Full Tuition Settlement (After Admission Approval)',
            'currency' => $pricing['currency'],
            'amount' => $pricing['amountPaid'],
            'dueCondition' => 'Payable only after Admissions Committee approval and prior to enrolment confirmation.',
            'dueDate' => null,
        ],
    ] : [];

    jsonSuccess('Transparent fee plan loaded.', [
        'course' => $course,
        'pricing' => $pricing,
        'offerings' => $offerings,
        'paymentSchedule' => $schedule,
        'missingInfoNotices' => $missingInfo,
    ]);
} catch (Throwable $e) {
    error_log('[fee-planner] ' . $e->getMessage());
    jsonError('Fee planner service is temporarily unavailable.', 503);
}
