<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/response.php';

class AuditLogModel
{
    public static function record(
        PDO $pdo,
        string $eventType,
        string $status = 'success',
        ?int $actorUserId = null,
        ?string $actorEmail = null,
        ?string $actorRole = null,
        ?string $targetType = null,
        ?string $targetId = null,
        array $details = []
    ): ?int {
        try {
            $ua = isset($_SERVER['HTTP_USER_AGENT'])
                ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255)
                : (PHP_SAPI === 'cli' ? 'CLI' : null);
            $ip = PHP_SAPI === 'cli' ? '127.0.0.1' : getClientIp();

            $stmt = $pdo->prepare(
                'INSERT INTO audit_logs (
                    actor_user_id, actor_email, actor_role, event_type,
                    target_type, target_id, status, ip_address, user_agent, details_json
                 ) VALUES (
                    :actor_user_id, :actor_email, :actor_role, :event_type,
                    :target_type, :target_id, :status, :ip_address, :user_agent, :details_json
                 )'
            );
            $stmt->execute([
                ':actor_user_id' => $actorUserId,
                ':actor_email' => $actorEmail !== null ? substr($actorEmail, 0, 191) : null,
                ':actor_role' => $actorRole !== null ? substr($actorRole, 0, 32) : null,
                ':event_type' => substr($eventType, 0, 80),
                ':target_type' => $targetType !== null ? substr($targetType, 0, 60) : null,
                ':target_id' => $targetId !== null ? substr($targetId, 0, 80) : null,
                ':status' => in_array($status, ['success', 'failure', 'warning'], true) ? $status : 'success',
                ':ip_address' => $ip,
                ':user_agent' => $ua,
                ':details_json' => empty($details) ? null : json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            ]);
            $id = (int) $pdo->lastInsertId();
            return $id > 0 ? $id : null;
        } catch (Throwable $e) {
            error_log('[audit_logs] Failed to persist audit record: ' . $e->getMessage());
            return null;
        }
    }

    public static function formatRow(array $row): array
    {
        $details = [];
        if (!empty($row['details_json'])) {
            $decoded = json_decode((string) $row['details_json'], true);
            if (is_array($decoded)) {
                $details = $decoded;
            }
        }
        return [
            'id' => (int) $row['id'],
            'actorUserId' => $row['actor_user_id'] !== null ? (int) $row['actor_user_id'] : null,
            'actorName' => $row['actor_name'] ?? null,
            'actorEmail' => $row['actor_email'] ?? null,
            'actorRole' => $row['actor_role'] ?? null,
            'eventType' => $row['event_type'],
            'targetType' => $row['target_type'] ?? null,
            'targetId' => $row['target_id'] ?? null,
            'status' => $row['status'],
            'ipAddress' => $row['ip_address'] ?? null,
            'details' => $details,
            'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
        ];
    }

    public static function listRecent(PDO $pdo, int $limit = 40): array
    {
        $safeLimit = max(1, min(200, $limit));
        $stmt = $pdo->query(
            "SELECT l.*, u.full_name AS actor_name
             FROM audit_logs l
             LEFT JOIN users u ON u.id = l.actor_user_id
             ORDER BY l.id DESC
             LIMIT {$safeLimit}"
        );
        return array_map([self::class, 'formatRow'], $stmt->fetchAll());
    }

    public static function listForUser(PDO $pdo, int $userDbId, string $userPublicId, int $limit = 30): array
    {
        $safeLimit = max(1, min(100, $limit));
        $stmt = $pdo->prepare(
            "SELECT l.*, u.full_name AS actor_name
             FROM audit_logs l
             LEFT JOIN users u ON u.id = l.actor_user_id
             WHERE l.actor_user_id = :uid
                OR (l.target_type = 'user' AND l.target_id = :pid)
             ORDER BY l.id DESC
             LIMIT {$safeLimit}"
        );
        $stmt->execute([
            ':uid' => $userDbId,
            ':pid' => $userPublicId,
        ]);
        return array_map([self::class, 'formatRow'], $stmt->fetchAll());
    }
}
