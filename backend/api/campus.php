<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/CampusProgressModel.php';
require_once $rootDir . '/models/EnrollmentModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();
    $authUser = requireRole($pdo, ['student']);
    $userId = (int) $authUser['dbId'];

    if ($method === 'GET') {
        $courseSlug = strtolower(cleanString($_GET['courseSlug'] ?? '', 140));
        if ($courseSlug === '') {
            jsonError('Course slug is required.', 422, ['courseSlug' => 'Missing course slug.']);
        }
        $unlocked = EnrollmentModel::isCourseUnlocked($pdo, $userId, $courseSlug);
        $progress = $unlocked
            ? CampusProgressModel::getForUserCourse($pdo, $userId, $courseSlug)
            : ['completedChapterIds' => [], 'assignmentSubmissions' => [], 'quizAttempts' => []];

        jsonSuccess('Smart Campus workspace loaded.', [
            'courseSlug' => $courseSlug,
            'unlocked' => $unlocked,
            'progress' => $progress,
        ]);
    }

    $input = readJsonBody();
    $courseSlug = strtolower(cleanString($input['courseSlug'] ?? '', 140));
    $action = strtolower(cleanString($input['action'] ?? '', 40));

    if ($courseSlug === '') {
        jsonError('Course slug is required.', 422, ['courseSlug' => 'Missing course slug.']);
    }

    if (!EnrollmentModel::isCourseUnlocked($pdo, $userId, $courseSlug)) {
        jsonError('Classroom access locked. Active enrollment and confirmed payment required.', 403);
    }

    if ($action === 'toggle_chapter') {
        $chapterId = cleanString($input['chapterId'] ?? '', 180);
        if ($chapterId === '') {
            jsonError('Chapter ID is required.', 422);
        }
        $progress = CampusProgressModel::toggleChapter($pdo, $userId, $courseSlug, $chapterId);
        jsonSuccess('Chapter completion updated.', ['progress' => $progress]);
    }

    if ($action === 'submit_assignment') {
        $assignmentId = cleanString($input['assignmentId'] ?? '', 180);
        $responseText = cleanString($input['responseText'] ?? '', 5000);
        $fileName = cleanString($input['fileName'] ?? '', 255);
        if ($assignmentId === '' || $responseText === '') {
            jsonError('Assignment ID and response text are required.', 422);
        }
        $progress = CampusProgressModel::submitAssignment(
            $pdo,
            $userId,
            (string) $authUser['id'],
            (string) $authUser['fullName'],
            $courseSlug,
            $assignmentId,
            $responseText,
            $fileName
        );
        jsonSuccess('Assignment submitted successfully.', ['progress' => $progress], 201);
    }

    if ($action === 'submit_quiz') {
        $attempt = is_array($input['attempt'] ?? null) ? $input['attempt'] : [];
        if (empty($attempt['quizId'])) {
            jsonError('Quiz payload is required.', 422);
        }
        $saved = CampusProgressModel::submitQuizAttempt($pdo, $userId, $courseSlug, $attempt);
        jsonSuccess('Quiz attempt recorded.', $saved, 201);
    }

    jsonError('Unsupported Smart Campus action.', 400);
} catch (Throwable $e) {
    error_log('[campus] ' . $e->getMessage());
    jsonError('Smart Campus service is temporarily unavailable.', 503);
}
