<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/response.php';

class ContactModel
{
    public static function findRecentDuplicate(PDO $pdo, string $email, string $subject, string $message): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT reference_id, created_at
             FROM contact_messages
             WHERE email = :email
               AND subject = :subject
               AND message = :message
               AND created_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 10 MINUTE)
             ORDER BY id DESC
             LIMIT 1'
        );
        $stmt->execute([
            ':email' => $email,
            ':subject' => $subject,
            ':message' => $message,
        ]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function createMessage(PDO $pdo, array $data, ?int $userId, string $ipAddress): array
    {
        $referenceId = generateReferenceId('MSG');
        $stmt = $pdo->prepare(
            'INSERT INTO contact_messages (
                reference_id, user_id, full_name, email, subject, message, ip_address, status
             ) VALUES (
                :reference_id, :user_id, :full_name, :email, :subject, :message, :ip_address, :status
             )'
        );
        $stmt->execute([
            ':reference_id' => $referenceId,
            ':user_id' => $userId,
            ':full_name' => $data['full_name'],
            ':email' => $data['email'],
            ':subject' => $data['subject'],
            ':message' => $data['message'],
            ':ip_address' => $ipAddress,
            ':status' => 'new',
        ]);

        return [
            'id' => (int) $pdo->lastInsertId(),
            'referenceId' => $referenceId,
            'subject' => $data['subject'],
            'status' => 'new',
            'savedAt' => gmdate('c'),
        ];
    }

    public static function listForUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            'SELECT reference_id, full_name, email, subject, message, status, created_at
             FROM contact_messages
             WHERE user_id = :user_id
             ORDER BY id DESC
             LIMIT 25'
        );
        $stmt->execute([':user_id' => $userId]);
        return array_map(static function (array $row): array {
            return [
                'referenceId' => $row['reference_id'],
                'fullName' => $row['full_name'],
                'email' => $row['email'],
                'subject' => $row['subject'],
                'message' => $row['message'],
                'status' => $row['status'],
                'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
            ];
        }, $stmt->fetchAll());
    }
}
