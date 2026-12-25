<?php

declare(strict_types=1);

class NotificationModel
{
    public static function create(PDO $pdo, int $userId, string $title, string $message): array
    {
        $publicId = 'notif-' . bin2hex(random_bytes(6));
        $stmt = $pdo->prepare(
            'INSERT INTO notifications (public_id, user_id, title, message, is_read)
             VALUES (:public_id, :user_id, :title, :message, 0)'
        );
        $stmt->execute([
            ':public_id' => $publicId,
            ':user_id' => $userId,
            ':title' => $title,
            ':message' => $message,
        ]);

        return [
            'id' => $publicId,
            'title' => $title,
            'message' => $message,
            'read' => false,
            'createdAt' => gmdate('c'),
        ];
    }

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            'SELECT public_id, title, message, is_read, created_at
             FROM notifications
             WHERE user_id = :user_id
             ORDER BY id DESC
             LIMIT 50'
        );
        $stmt->execute([':user_id' => $userId]);
        return array_map(static function (array $row): array {
            return [
                'id' => $row['public_id'],
                'title' => $row['title'],
                'message' => $row['message'],
                'read' => (bool) $row['is_read'],
                'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
            ];
        }, $stmt->fetchAll());
    }

    public static function markRead(PDO $pdo, int $userId, string $publicId): bool
    {
        $stmt = $pdo->prepare(
            'UPDATE notifications SET is_read = 1 WHERE public_id = :public_id AND user_id = :user_id'
        );
        $stmt->execute([':public_id' => $publicId, ':user_id' => $userId]);
        return $stmt->rowCount() > 0;
    }

    public static function notifySuperAdmins(PDO $pdo, string $title, string $message): void
    {
        try {
            $stmt = $pdo->query("SELECT id FROM users WHERE role = 'admin' AND is_super_admin = 1 AND status = 'active'");
            foreach ($stmt->fetchAll() as $row) {
                self::create($pdo, (int) $row['id'], $title, $message);
            }
        } catch (Throwable $e) {
            error_log('[notifications] notifySuperAdmins failed: ' . $e->getMessage());
        }
    }

    public static function notifyInstitutionAdmins(PDO $pdo, int $universityDbId, string $title, string $message): void
    {
        if ($universityDbId <= 0) {
            return;
        }
        try {
            $stmt = $pdo->prepare(
                "SELECT DISTINCT u.id
                 FROM institution_users iu
                 INNER JOIN users u ON u.id = iu.user_id
                 WHERE iu.university_id = :uid AND iu.status = 'active' AND u.status = 'active'"
            );
            $stmt->execute([':uid' => $universityDbId]);
            foreach ($stmt->fetchAll() as $row) {
                self::create($pdo, (int) $row['id'], $title, $message);
            }
        } catch (Throwable $e) {
            error_log('[notifications] notifyInstitutionAdmins failed: ' . $e->getMessage());
        }
    }
}
