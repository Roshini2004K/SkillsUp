<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/models/CourseModel.php';

applyCorsHeaders();
requireMethod('GET');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

try {
    $pdo = getDbConnection();
    $slug = cleanString($_GET['slug'] ?? '', 140);

    if ($slug !== '') {
        $course = CourseModel::findBySlug($pdo, $slug);
        if (!$course) {
            jsonError('Programme not found.', 404, ['slug' => 'No matching course found for this slug.']);
        }
        jsonSuccess('Course details fetched successfully.', [
            'course' => $course,
        ]);
    }

    $filters = [
        'level' => cleanString($_GET['level'] ?? '', 60),
        'field' => cleanString($_GET['field'] ?? '', 80),
        'programmeLevel' => cleanString($_GET['programmeLevel'] ?? ($_GET['programme_level'] ?? ''), 30),
        'academicStream' => cleanString($_GET['academicStream'] ?? ($_GET['academic_stream'] ?? ($_GET['stream'] ?? '')), 60),
        'programme' => cleanString($_GET['programme'] ?? ($_GET['programme_code'] ?? ''), 40),
        'specialization' => cleanString($_GET['specialization'] ?? '', 120),
        'learningMode' => cleanString($_GET['learningMode'] ?? ($_GET['learning_mode'] ?? ($_GET['mode'] ?? '')), 30),
        'q' => cleanString($_GET['q'] ?? '', 120),
    ];

    $courses = CourseModel::listPublished($pdo, $filters);
    $hasFilters = implode('', $filters) !== '';
    $allPublished = $hasFilters ? CourseModel::listPublished($pdo, []) : $courses;

    jsonSuccess('Courses fetched successfully.', [
        'count' => count($courses),
        'courses' => $courses,
        'taxonomy' => CourseModel::getTaxonomyMetadata($allPublished),
    ]);
} catch (Throwable $e) {
    error_log('[courses] Database error while reading course catalogue.');
    jsonError('Course catalogue service is temporarily unavailable.', 503);
}
