<?php

declare(strict_types=1);

class CampusProgressModel
{
    private static function decodeList(?string $raw): array
    {
        if (!$raw) {
            return [];
        }
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    public static function getForUserCourse(PDO $pdo, int $userId, string $courseSlug): array
    {
        $stmt = $pdo->prepare(
            'SELECT completed_chapters_json, assignments_json, quizzes_json
             FROM campus_progress
             WHERE user_id = :user_id AND course_slug = :course_slug
             LIMIT 1'
        );
        $stmt->execute([':user_id' => $userId, ':course_slug' => $courseSlug]);
        $row = $stmt->fetch();

        if (!$row) {
            return [
                'completedChapterIds' => [],
                'assignmentSubmissions' => [],
                'quizAttempts' => [],
            ];
        }

        return [
            'completedChapterIds' => self::decodeList($row['completed_chapters_json']),
            'assignmentSubmissions' => self::decodeList($row['assignments_json']),
            'quizAttempts' => self::decodeList($row['quizzes_json']),
        ];
    }

    private static function saveForUserCourse(PDO $pdo, int $userId, string $courseSlug, array $progress): void
    {
        $stmt = $pdo->prepare(
            'INSERT INTO campus_progress (user_id, course_slug, completed_chapters_json, assignments_json, quizzes_json)
             VALUES (:user_id, :course_slug, :chapters, :assignments, :quizzes)
             ON DUPLICATE KEY UPDATE
               completed_chapters_json = VALUES(completed_chapters_json),
               assignments_json = VALUES(assignments_json),
               quizzes_json = VALUES(quizzes_json)'
        );
        $stmt->execute([
            ':user_id' => $userId,
            ':course_slug' => $courseSlug,
            ':chapters' => json_encode($progress['completedChapterIds'], JSON_UNESCAPED_UNICODE),
            ':assignments' => json_encode($progress['assignmentSubmissions'], JSON_UNESCAPED_UNICODE),
            ':quizzes' => json_encode($progress['quizAttempts'], JSON_UNESCAPED_UNICODE),
        ]);
    }

    public static function toggleChapter(PDO $pdo, int $userId, string $courseSlug, string $chapterId): array
    {
        $progress = self::getForUserCourse($pdo, $userId, $courseSlug);
        $list = $progress['completedChapterIds'];
        $idx = array_search($chapterId, $list, true);
        if ($idx !== false) {
            array_splice($list, (int) $idx, 1);
        } else {
            $list[] = $chapterId;
        }
        $progress['completedChapterIds'] = array_values($list);
        self::saveForUserCourse($pdo, $userId, $courseSlug, $progress);
        return $progress;
    }

    public static function submitAssignment(
        PDO $pdo,
        int $userId,
        string $studentPublicId,
        string $studentName,
        string $courseSlug,
        string $assignmentId,
        string $responseText,
        string $fileName
    ): array {
        $progress = self::getForUserCourse($pdo, $userId, $courseSlug);
        array_unshift($progress['assignmentSubmissions'], [
            'id' => 'sub-' . bin2hex(random_bytes(5)),
            'assignmentId' => $assignmentId,
            'studentId' => $studentPublicId,
            'studentName' => $studentName,
            'courseSlug' => $courseSlug,
            'submittedAt' => gmdate('c'),
            'responseText' => $responseText,
            'fileName' => $fileName !== '' ? $fileName : 'submission.txt',
            'score' => null,
            'feedback' => '',
            'status' => 'submitted',
        ]);
        self::saveForUserCourse($pdo, $userId, $courseSlug, $progress);
        return $progress;
    }

    public static function submitQuizAttempt(PDO $pdo, int $userId, string $courseSlug, array $attempt): array
    {
        $progress = self::getForUserCourse($pdo, $userId, $courseSlug);
        $record = [
            'id' => 'qatt-' . bin2hex(random_bytes(5)),
            'quizId' => (string) ($attempt['quizId'] ?? ''),
            'quizTitle' => (string) ($attempt['quizTitle'] ?? 'Checkpoint Quiz'),
            'correct' => (int) ($attempt['correct'] ?? 0),
            'total' => max(1, (int) ($attempt['total'] ?? 1)),
            'scorePercent' => (int) ($attempt['scorePercent'] ?? 0),
            'passed' => (bool) ($attempt['passed'] ?? false),
            'submittedAt' => gmdate('c'),
        ];
        array_unshift($progress['quizAttempts'], $record);
        self::saveForUserCourse($pdo, $userId, $courseSlug, $progress);
        return ['progress' => $progress, 'attempt' => $record];
    }
}
