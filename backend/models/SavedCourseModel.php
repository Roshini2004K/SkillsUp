<?php

declare(strict_types=1);

require_once __DIR__ . '/CourseModel.php';

class SavedCourseModel
{
    public const SHORTLIST_STAGES = ['interested', 'comparing', 'ready_to_apply'];

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            "SELECT c.*, p.name AS programme_name, p.level_type, sc.shortlist_stage, sc.created_at AS saved_at
             FROM saved_courses sc
             INNER JOIN courses c ON c.id = sc.course_id
             INNER JOIN programmes p ON p.id = c.programme_id
             WHERE sc.user_id = :user_id AND c.status = 'published'
             ORDER BY sc.created_at DESC, sc.id DESC"
        );
        $stmt->execute([':user_id' => $userId]);
        $rows = $stmt->fetchAll();

        return array_map(static function (array $row): array {
            $formatted = CourseModel::formatCourse($row);
            $formatted['shortlistStage'] = in_array($row['shortlist_stage'] ?? '', self::SHORTLIST_STAGES, true)
                ? $row['shortlist_stage']
                : 'interested';
            $formatted['savedAt'] = gmdate('c', strtotime((string) ($row['saved_at'] ?? '')) ?: time());
            return $formatted;
        }, $rows);
    }

    public static function isSaved(PDO $pdo, int $userId, int $courseId): bool
    {
        $stmt = $pdo->prepare(
            'SELECT 1 FROM saved_courses WHERE user_id = :user_id AND course_id = :course_id LIMIT 1'
        );
        $stmt->execute([':user_id' => $userId, ':course_id' => $courseId]);
        return (bool) $stmt->fetchColumn();
    }

    public static function saveCourse(PDO $pdo, int $userId, int $courseId, string $stage = 'interested'): void
    {
        $cleanStage = in_array($stage, self::SHORTLIST_STAGES, true) ? $stage : 'interested';
        $stmt = $pdo->prepare(
            'INSERT INTO saved_courses (user_id, course_id, shortlist_stage)
             VALUES (:user_id, :course_id, :stage)
             ON DUPLICATE KEY UPDATE shortlist_stage = VALUES(shortlist_stage)'
        );
        $stmt->execute([':user_id' => $userId, ':course_id' => $courseId, ':stage' => $cleanStage]);
    }

    public static function updateStage(PDO $pdo, int $userId, int $courseId, string $stage): string
    {
        if (!in_array($stage, self::SHORTLIST_STAGES, true)) {
            throw new RuntimeException('Invalid shortlist stage.', 422);
        }
        self::saveCourse($pdo, $userId, $courseId, $stage);
        return $stage;
    }

    public static function removeCourse(PDO $pdo, int $userId, int $courseId): void
    {
        $stmt = $pdo->prepare(
            'DELETE FROM saved_courses WHERE user_id = :user_id AND course_id = :course_id'
        );
        $stmt->execute([':user_id' => $userId, ':course_id' => $courseId]);
    }
}
