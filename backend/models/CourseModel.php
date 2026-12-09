<?php

declare(strict_types=1);

class CourseModel
{
    public static function formatCourse(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'programmeId' => (int) $row['programme_id'],
            'programmeName' => $row['programme_name'] ?? '',
            'programmeType' => $row['level_type'] ?? $row['level'],
            'slug' => $row['slug'],
            'title' => $row['title'],
            'university' => $row['university'],
            'level' => $row['level'],
            'degree' => $row['level'] === 'MBA' ? "Master's degree" : 'Postgraduate diploma',
            'field' => $row['field'],
            'months' => (int) $row['duration_months'],
            'hybrid' => (bool) $row['hybrid_available'],
            'feeInr' => (float) $row['fee_inr'],
            'tag' => $row['badge_tag'] ?? '',
            'tagline' => $row['short_description'],
            'isSampleRecord' => (bool) $row['is_sample_record'],
        ];
    }

    public static function listPublished(PDO $pdo, array $filters = []): array
    {
        $sql = 'SELECT c.*, p.name AS programme_name, p.level_type
                FROM courses c
                INNER JOIN programmes p ON p.id = c.programme_id
                WHERE c.status = :status';
        $params = [':status' => 'published'];

        if (!empty($filters['level'])) {
            $sql .= ' AND LOWER(c.level) = :level';
            $params[':level'] = strtolower((string) $filters['level']);
        }
        if (!empty($filters['field'])) {
            $sql .= ' AND LOWER(c.field) = :field';
            $params[':field'] = strtolower((string) $filters['field']);
        }
        if (!empty($filters['q'])) {
            $sql .= ' AND (c.title LIKE :q1 OR c.university LIKE :q2 OR c.field LIKE :q3 OR c.short_description LIKE :q4)';
            $term = '%' . $filters['q'] . '%';
            $params[':q1'] = $term;
            $params[':q2'] = $term;
            $params[':q3'] = $term;
            $params[':q4'] = $term;
        }

        $sql .= ' ORDER BY c.id ASC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return array_map([self::class, 'formatCourse'], $stmt->fetchAll());
    }

    public static function findBySlug(PDO $pdo, string $slug): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT c.*, p.name AS programme_name, p.level_type
             FROM courses c
             INNER JOIN programmes p ON p.id = c.programme_id
             WHERE c.slug = :slug AND c.status = :status
             LIMIT 1'
        );
        $stmt->execute([':slug' => strtolower(trim($slug)), ':status' => 'published']);
        $row = $stmt->fetch();
        return $row ? self::formatCourse($row) : null;
    }

    public static function countPublished(PDO $pdo): int
    {
        $stmt = $pdo->query("SELECT COUNT(*) FROM courses WHERE status = 'published'");
        return (int) $stmt->fetchColumn();
    }
}
