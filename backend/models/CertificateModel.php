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
}
