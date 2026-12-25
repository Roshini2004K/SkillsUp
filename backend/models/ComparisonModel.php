<?php

declare(strict_types=1);

require_once __DIR__ . '/CourseModel.php';
require_once __DIR__ . '/AuditLogModel.php';

class ComparisonModel
{
    public static function buildMatrixForSlugs(PDO $pdo, array $slugs, string $countryCode = 'IN'): array
    {
        $cleanSlugs = array_values(array_unique(array_filter(array_map(
            static fn($s): string => strtolower(trim((string) $s)),
            $slugs
        ))));
        if (empty($cleanSlugs)) {
            return [];
        }
        $cleanSlugs = array_slice($cleanSlugs, 0, 3);
        $ph = implode(',', array_fill(0, count($cleanSlugs), '?'));

        $stmt = $pdo->prepare(
            "SELECT c.*, p.name AS programme_name, p.level_type, p.eligibility_overview,
                    u.public_id AS university_public_id, COALESCE(u.name, c.university) AS university_name
             FROM courses c
             INNER JOIN programmes p ON p.id = c.programme_id
             LEFT JOIN universities u ON u.id = c.university_id
             WHERE c.slug IN ({$ph}) AND c.status = 'published'"
        );
        $stmt->execute($cleanSlugs);
        $rowsBySlug = [];
        foreach ($stmt->fetchAll() as $row) {
            $rowsBySlug[(string) $row['slug']] = $row;
        }

        $todayUtc = gmdate('Y-m-d');
        $items = [];
        foreach ($cleanSlugs as $slug) {
            if (!isset($rowsBySlug[$slug])) {
                continue;
            }
            $row = $rowsBySlug[$slug];
            $courseId = (int) $row['id'];

            $pricing = null;
            try {
                $pricing = CourseModel::resolveAuthoritativePricing($pdo, $slug, $countryCode);
            } catch (Throwable $e) {
                $pricing = null;
            }

            $offStmt = $pdo->prepare(
                "SELECT o.public_id, o.offering_code, o.intake_label, o.study_mode, o.currency, o.fee_amount,
                        o.application_deadline, o.intake_start_date, o.is_active,
                        un.name AS university_name
                 FROM university_programme_offerings o
                 INNER JOIN universities un ON un.id = o.university_id
                 WHERE o.course_id = :cid AND o.is_active = 1 AND un.is_active = 1
                 ORDER BY (o.application_deadline IS NULL OR o.application_deadline >= :today) DESC, o.id ASC"
            );
            $offStmt->execute([':cid' => $courseId, ':today' => $todayUtc]);
            $offerings = $offStmt->fetchAll();

            $openOfferings = array_values(array_filter(
                $offerings,
                static fn(array $o): bool => empty($o['application_deadline']) || $o['application_deadline'] >= $todayUtc
            ));
            $leadOffering = $openOfferings[0] ?? ($offerings[0] ?? null);

            $items[] = [
                'slug' => $slug,
                'title' => (string) $row['title'],
                'programmeName' => (string) $row['programme_name'],
                'level' => (string) $row['level'],
                'field' => (string) $row['field'],
                'university' => $leadOffering ? (string) $leadOffering['university_name'] : (string) $row['university_name'],
                'durationMonths' => (int) $row['duration_months'],
                'studyMode' => $leadOffering ? (string) $leadOffering['study_mode'] : ((bool) $row['hybrid_available'] ? 'Online & Hybrid' : 'Online'),
                'intakeLabel' => $leadOffering ? (string) $leadOffering['intake_label'] : 'No active intake configured',
                'applicationDeadline' => $leadOffering['application_deadline'] ?? null,
                'hasOpenIntake' => !empty($openOfferings),
                'eligibility' => (string) ($row['eligibility_overview'] ?: 'Subject to institutional confirmation.'),
                'verifiedFee' => $pricing ? [
                    'currency' => $pricing['currency'],
                    'baseFee' => $pricing['baseFee'],
                    'discount' => $pricing['discount'],
                    'additionalCharges' => $pricing['additionalCharges'],
                    'totalPayable' => $pricing['amountPaid'],
                ] : null,
                'offeringFee' => $leadOffering ? [
                    'currency' => (string) $leadOffering['currency'],
                    'amount' => (float) $leadOffering['fee_amount'],
                    'offeringCode' => (string) $leadOffering['offering_code'],
                ] : null,
            ];
        }

        return $items;
    }

    public static function listForUser(PDO $pdo, int $userId, string $countryCode = 'IN'): array
    {
        $stmt = $pdo->prepare(
            'SELECT * FROM programme_comparisons WHERE user_id = :uid ORDER BY updated_at DESC, id DESC'
        );
        $stmt->execute([':uid' => $userId]);
        $rows = $stmt->fetchAll();

        return array_map(static function (array $row) use ($pdo, $countryCode): array {
            $slugs = json_decode((string) $row['course_slugs_json'], true);
            $slugList = is_array($slugs) ? $slugs : [];
            return [
                'id' => $row['public_id'],
                'title' => $row['title'],
                'courseSlugs' => $slugList,
                'items' => self::buildMatrixForSlugs($pdo, $slugList, $countryCode),
                'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
                'updatedAt' => gmdate('c', strtotime((string) $row['updated_at']) ?: time()),
            ];
        }, $rows);
    }

    public static function saveForUser(PDO $pdo, int $userId, array $slugs, string $title = '', string $countryCode = 'IN'): array
    {
        $cleanSlugs = array_values(array_unique(array_filter(array_map(
            static fn($s): string => strtolower(trim((string) $s)),
            $slugs
        ))));
        if (count($cleanSlugs) < 2 || count($cleanSlugs) > 3) {
            throw new RuntimeException('Please select 2 or 3 published programmes to save a comparison.', 422);
        }

        $matrix = self::buildMatrixForSlugs($pdo, $cleanSlugs, $countryCode);
        if (count($matrix) !== count($cleanSlugs)) {
            throw new RuntimeException('One or more selected programmes could not be found.', 404);
        }

        $sorted = $cleanSlugs;
        sort($sorted);
        $signature = hash('sha256', implode('|', $sorted));

        $dupStmt = $pdo->prepare(
            'SELECT public_id FROM programme_comparisons WHERE user_id = :uid AND signature = :sig LIMIT 1'
        );
        $dupStmt->execute([':uid' => $userId, ':sig' => $signature]);
        if ($dupStmt->fetch()) {
            throw new RuntimeException('This exact programme comparison is already saved.', 409);
        }

        $cleanTitle = trim($title);
        if ($cleanTitle === '') {
            $cleanTitle = implode(' vs ', array_map(static fn(array $m): string => $m['title'], $matrix));
        }
        $cleanTitle = mb_substr($cleanTitle, 0, 160, 'UTF-8');
        $publicId = 'cmp-' . bin2hex(random_bytes(6));

        $ins = $pdo->prepare(
            'INSERT INTO programme_comparisons (public_id, user_id, title, course_slugs_json, signature)
             VALUES (:pid, :uid, :title, :slugs, :sig)'
        );
        $ins->execute([
            ':pid' => $publicId,
            ':uid' => $userId,
            ':title' => $cleanTitle,
            ':slugs' => json_encode($cleanSlugs, JSON_UNESCAPED_SLASHES),
            ':sig' => $signature,
        ]);

        AuditLogModel::record(
            $pdo,
            'candidate.comparison_saved',
            'success',
            $userId,
            null,
            'student',
            'programme_comparison',
            $publicId,
            ['courseSlugs' => $cleanSlugs]
        );

        $all = self::listForUser($pdo, $userId, $countryCode);
        foreach ($all as $item) {
            if ($item['id'] === $publicId) {
                return $item;
            }
        }
        return [];
    }

    public static function deleteForUser(PDO $pdo, int $userId, string $publicId): void
    {
        $del = $pdo->prepare('DELETE FROM programme_comparisons WHERE public_id = :pid AND user_id = :uid');
        $del->execute([':pid' => $publicId, ':uid' => $userId]);
        if ($del->rowCount() === 0) {
            throw new RuntimeException('Saved comparison not found.', 404);
        }
    }
}
