<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/response.php';

class LeadModel
{
    public static function findRecentDuplicate(PDO $pdo, string $email, string $programmeLabel, string $studyMode): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT reference_id, created_at
             FROM leads
             WHERE email = :email
               AND programme_label = :programme_label
               AND study_mode = :study_mode
               AND created_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 10 MINUTE)
             ORDER BY id DESC
             LIMIT 1'
        );
        $stmt->execute([
            ':email' => $email,
            ':programme_label' => $programmeLabel,
            ':study_mode' => $studyMode,
        ]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function createLead(PDO $pdo, array $data, ?int $userId, string $ipAddress): array
    {
        $courseId = null;
        if (!empty($data['programme_slug'])) {
            $cStmt = $pdo->prepare('SELECT id FROM courses WHERE slug = :slug LIMIT 1');
            $cStmt->execute([':slug' => $data['programme_slug']]);
            $foundId = $cStmt->fetchColumn();
            if ($foundId !== false) {
                $courseId = (int) $foundId;
            }
        }

        $referenceId = generateReferenceId('ENQ');
        $stmt = $pdo->prepare(
            'INSERT INTO leads (
                reference_id, user_id, course_id, programme_slug, programme_label,
                full_name, email, country_code, phone, qualification, study_mode, best_time,
                message, source, consent_given, ip_address, status
             ) VALUES (
                :reference_id, :user_id, :course_id, :programme_slug, :programme_label,
                :full_name, :email, :country_code, :phone, :qualification, :study_mode, :best_time,
                :message, :source, :consent_given, :ip_address, :status
             )'
        );
        $stmt->execute([
            ':reference_id' => $referenceId,
            ':user_id' => $userId,
            ':course_id' => $courseId,
            ':programme_slug' => $data['programme_slug'],
            ':programme_label' => $data['programme_label'],
            ':full_name' => $data['full_name'],
            ':email' => $data['email'],
            ':country_code' => $data['country_code'],
            ':phone' => $data['phone'],
            ':qualification' => $data['qualification'] ?? null,
            ':study_mode' => $data['study_mode'],
            ':best_time' => $data['best_time'],
            ':message' => $data['message'] ?? null,
            ':source' => $data['source'],
            ':consent_given' => $data['consent_given'],
            ':ip_address' => $ipAddress,
            ':status' => 'new',
        ]);

        return [
            'id' => (int) $pdo->lastInsertId(),
            'referenceId' => $referenceId,
            'programme' => $data['programme_label'],
            'programmeSlug' => $data['programme_slug'],
            'qualification' => $data['qualification'] ?? null,
            'message' => $data['message'] ?? null,
            'studyMode' => $data['study_mode'],
            'status' => 'new',
            'savedAt' => gmdate('c'),
        ];
    }
}
