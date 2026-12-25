<?php

declare(strict_types=1);

class CertificateModel
{
    public static function findByCode(PDO $pdo, string $code): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT cert.id, cert.certificate_code, cert.recipient_name, cert.course_title,
                    cert.issuing_institution, cert.issued_date, cert.status, cert.is_sample_record,
                    c.slug AS course_slug
             FROM certificates cert
             INNER JOIN courses c ON c.id = cert.course_id
             WHERE cert.certificate_code = :code
             LIMIT 1'
        );
        $stmt->execute([':code' => strtoupper(trim($code))]);
        $row = $stmt->fetch();

        if (!$row) {
            return null;
        }

        return [
            'certificateCode' => $row['certificate_code'],
            'recipientName' => $row['recipient_name'],
            'courseTitle' => $row['course_title'],
            'courseSlug' => $row['course_slug'],
            'issuingInstitution' => $row['issuing_institution'],
            'issuedDate' => $row['issued_date'],
            'status' => $row['status'],
            'isSampleRecord' => (bool) $row['is_sample_record'],
        ];
    }

    public static function countTotal(PDO $pdo): int
    {
        $stmt = $pdo->query('SELECT COUNT(*) FROM certificates');
        return (int) $stmt->fetchColumn();
    }

    public static function listAll(PDO $pdo): array
    {
        $stmt = $pdo->query(
            'SELECT cert.id, cert.certificate_code, cert.recipient_name, cert.course_title,
                    cert.issuing_institution, cert.issued_date, cert.status, cert.is_sample_record,
                    c.slug AS course_slug
             FROM certificates cert
             INNER JOIN courses c ON c.id = cert.course_id
             ORDER BY cert.id DESC'
        );
        return array_map(static function (array $row): array {
            return [
                'certificateCode' => $row['certificate_code'],
                'recipientName' => $row['recipient_name'],
                'courseTitle' => $row['course_title'],
                'courseSlug' => $row['course_slug'],
                'issuingInstitution' => $row['issuing_institution'],
                'issuedDate' => $row['issued_date'],
                'status' => $row['status'],
                'isSampleRecord' => (bool) $row['is_sample_record'],
            ];
        }, $stmt->fetchAll());
    }

    public static function issueCertificate(
        PDO $pdo,
        int $courseId,
        ?int $userId,
        string $certificateCode,
        string $recipientName,
        string $courseTitle,
        string $issuingInstitution,
        string $issuedDate
    ): array {
        $stmt = $pdo->prepare(
            'INSERT INTO certificates (
                certificate_code, user_id, course_id, recipient_name,
                course_title, issuing_institution, issued_date, status, is_sample_record
             ) VALUES (
                :code, :user_id, :course_id, :recipient_name,
                :course_title, :issuing_institution, :issued_date, :status, 0
             )'
        );
        $stmt->execute([
            ':code' => strtoupper(trim($certificateCode)),
            ':user_id' => $userId,
            ':course_id' => $courseId,
            ':recipient_name' => $recipientName,
            ':course_title' => $courseTitle,
            ':issuing_institution' => $issuingInstitution,
            ':issued_date' => $issuedDate,
            ':status' => 'valid',
        ]);
        return self::findByCode($pdo, $certificateCode) ?? [];
    }
}
