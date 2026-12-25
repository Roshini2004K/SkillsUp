<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/CourseModel.php';
require_once $rootDir . '/models/SavedCourseModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'DELETE');

try {
    $pdo = getDbConnection();
    $authUser = requireAuthUser($pdo);
    $userId = (int) $authUser['dbId'];

    if ($method === 'GET') {
        $courses = SavedCourseModel::listForUser($pdo, $userId);
        jsonSuccess('Saved programmes loaded successfully.', [
            'savedCourses' => $courses,
            'count' => count($courses),
        ]);
    }

    $input = $method === 'DELETE' ? [] : readJsonBody();
    $courseSlug = strtolower(cleanString(
        $input['courseSlug'] ?? ($input['slug'] ?? ($_GET['courseSlug'] ?? ($_GET['slug'] ?? ''))),
        140
    ));
    $courseId = (int) ($input['courseId'] ?? ($_GET['courseId'] ?? 0));

    $course = null;
    if ($courseSlug !== '') {
        $course = CourseModel::findBySlug($pdo, $courseSlug);
    } elseif ($courseId > 0) {
        $stmt = $pdo->prepare(
            "SELECT c.*, p.name AS programme_name, p.level_type
             FROM courses c
             INNER JOIN programmes p ON p.id = c.programme_id
             WHERE c.id = :id AND c.status = 'published'
             LIMIT 1"
        );
        $stmt->execute([':id' => $courseId]);
        $row = $stmt->fetch();
        $course = $row ? CourseModel::formatCourse($row) : null;
    } else {
        jsonError('Course slug or ID is required.', 422, ['courseSlug' => 'Missing course identifier.']);
    }

    if (!$course) {
        jsonError('Programme not found.', 404);
    }

    $dbCourseId = (int) $course['id'];
    $action = strtolower(cleanString($input['action'] ?? ($method === 'DELETE' ? 'remove' : 'toggle'), 20));
    $stage = strtolower(cleanString($input['shortlistStage'] ?? 'interested', 30));

    if (!in_array($action, ['save', 'remove', 'unsave', 'toggle', 'set_stage'], true)) {
        jsonError('Unsupported saved-programmes action.', 400);
    }

    $saved = false;
    if ($action === 'set_stage') {
        if (!in_array($stage, SavedCourseModel::SHORTLIST_STAGES, true)) {
            jsonError('Invalid shortlist stage. Choose interested, comparing, or ready_to_apply.', 422);
        }
        SavedCourseModel::updateStage($pdo, $userId, $dbCourseId, $stage);
        $saved = true;
    } elseif ($action === 'save') {
        SavedCourseModel::saveCourse($pdo, $userId, $dbCourseId, $stage);
        $saved = true;
    } elseif ($action === 'remove' || $action === 'unsave') {
        SavedCourseModel::removeCourse($pdo, $userId, $dbCourseId);
        $saved = false;
    } else {
        if (SavedCourseModel::isSaved($pdo, $userId, $dbCourseId)) {
            SavedCourseModel::removeCourse($pdo, $userId, $dbCourseId);
            $saved = false;
        } else {
            SavedCourseModel::saveCourse($pdo, $userId, $dbCourseId);
            $saved = true;
        }
    }

    $courses = SavedCourseModel::listForUser($pdo, $userId);
    jsonSuccess(
        $saved ? 'Programme saved to your account.' : 'Programme removed from saved programmes.',
        [
            'saved' => $saved,
            'course' => $course,
            'savedCourses' => $courses,
            'count' => count($courses),
        ]
    );
} catch (Throwable $e) {
    error_log('[saved-courses] ' . $e->getMessage());
    jsonError('Saved programmes service is temporarily unavailable.', 503);
}
