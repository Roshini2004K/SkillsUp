<?php

declare(strict_types=1);

require_once __DIR__ . '/CourseModel.php';
require_once __DIR__ . '/SavedCourseModel.php';

class DiscoveryModel
{
    public static function getPreferences(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare('SELECT * FROM candidate_discovery_preferences WHERE user_id = :uid LIMIT 1');
        $stmt->execute([':uid' => $userId]);
        $row = $stmt->fetch();
        if (!$row) {
            return [
                'preferredLevels' => [],
                'preferredFields' => [],
                'preferredStudyMode' => 'any',
                'maxDurationMonths' => null,
                'highestQualification' => '',
                'experienceYears' => null,
                'careerGoal' => '',
                'hasSavedPreferences' => false,
            ];
        }

        $levels = json_decode((string) ($row['preferred_levels_json'] ?? '[]'), true);
        $fields = json_decode((string) ($row['preferred_fields_json'] ?? '[]'), true);

        return [
            'preferredLevels' => is_array($levels) ? $levels : [],
            'preferredFields' => is_array($fields) ? $fields : [],
            'preferredStudyMode' => (string) ($row['preferred_study_mode'] ?: 'any'),
            'maxDurationMonths' => $row['max_duration_months'] !== null ? (int) $row['max_duration_months'] : null,
            'highestQualification' => (string) ($row['highest_qualification'] ?? ''),
            'experienceYears' => $row['experience_years'] !== null ? (int) $row['experience_years'] : null,
            'careerGoal' => (string) ($row['career_goal'] ?? ''),
            'hasSavedPreferences' => true,
        ];
    }

    public static function savePreferences(PDO $pdo, int $userId, array $input): array
    {
        $allowedLevels = [
            'UG', 'PG', 'Diploma', 'Certificate', 'Doctoral', 'Integrated',
            'MBA', "Bachelor's Degree", "Master's Degree", 'PG Diploma',
            'Professional Certificate', 'Short Course',
        ];
        $levels = array_values(array_intersect(
            $allowedLevels,
            array_map(static fn($v): string => trim((string) $v), (array) ($input['preferredLevels'] ?? []))
        ));
        $fields = array_values(array_filter(array_map(
            static fn($v): string => mb_substr(trim((string) $v), 0, 80, 'UTF-8'),
            (array) ($input['preferredFields'] ?? [])
        )));
        $mode = strtolower(trim((string) ($input['preferredStudyMode'] ?? 'any')));
        if (!in_array($mode, ['any', 'online', 'regular', 'distance', 'hybrid'], true)) {
            $mode = 'any';
        }
        $maxDur = isset($input['maxDurationMonths']) && $input['maxDurationMonths'] !== '' && $input['maxDurationMonths'] !== null
            ? max(3, min(48, (int) $input['maxDurationMonths']))
            : null;
        $qual = mb_substr(trim((string) ($input['highestQualification'] ?? '')), 0, 80, 'UTF-8');
        $exp = isset($input['experienceYears']) && $input['experienceYears'] !== '' && $input['experienceYears'] !== null
            ? max(0, min(60, (int) $input['experienceYears']))
            : null;
        $goal = mb_substr(trim((string) ($input['careerGoal'] ?? '')), 0, 240, 'UTF-8');

        $stmt = $pdo->prepare(
            'INSERT INTO candidate_discovery_preferences (
                user_id, preferred_levels_json, preferred_fields_json, preferred_study_mode,
                max_duration_months, highest_qualification, experience_years, career_goal
             ) VALUES (
                :uid, :levels, :fields, :mode, :dur, :qual, :exp, :goal
             )
             ON DUPLICATE KEY UPDATE
                preferred_levels_json = VALUES(preferred_levels_json),
                preferred_fields_json = VALUES(preferred_fields_json),
                preferred_study_mode = VALUES(preferred_study_mode),
                max_duration_months = VALUES(max_duration_months),
                highest_qualification = VALUES(highest_qualification),
                experience_years = VALUES(experience_years),
                career_goal = VALUES(career_goal)'
        );
        $stmt->execute([
            ':uid' => $userId,
            ':levels' => json_encode($levels, JSON_UNESCAPED_SLASHES),
            ':fields' => json_encode($fields, JSON_UNESCAPED_SLASHES),
            ':mode' => $mode,
            ':dur' => $maxDur,
            ':qual' => $qual !== '' ? $qual : null,
            ':exp' => $exp,
            ':goal' => $goal !== '' ? $goal : null,
        ]);

        return self::getPreferences($pdo, $userId);
    }

    public static function recommend(PDO $pdo, ?int $userId, array $prefs): array
    {
        $courses = CourseModel::listPublished($pdo);
        $savedMap = [];
        if ($userId !== null && $userId > 0) {
            foreach (SavedCourseModel::listForUser($pdo, $userId) as $sc) {
                $savedMap[$sc['slug']] = $sc['shortlistStage'] ?? 'interested';
            }
        }

        $todayUtc = gmdate('Y-m-d');
        $progStmt = $pdo->query('SELECT id, eligibility_overview FROM programmes');
        $eligByProg = [];
        foreach ($progStmt->fetchAll() as $p) {
            $eligByProg[(int) $p['id']] = (string) ($p['eligibility_overview'] ?? '');
        }

        $prefLevels = $prefs['preferredLevels'] ?? [];
        $prefFields = array_map('strtolower', $prefs['preferredFields'] ?? []);
        $prefMode = strtolower((string) ($prefs['preferredStudyMode'] ?? 'any'));
        $maxDur = $prefs['maxDurationMonths'] ?? null;
        $qual = strtolower((string) ($prefs['highestQualification'] ?? ''));

        $ranked = [];
        foreach ($courses as $c) {
            $score = 0;
            $reasons = [];
            $matchingPrefs = [];

            if (!empty($prefLevels)) {
                $matchesLevel = in_array($c['level'], $prefLevels, true)
                    || (!empty($c['programmeLevel']) && in_array($c['programmeLevel'], $prefLevels, true))
                    || (!empty($c['programme']) && in_array($c['programme'], $prefLevels, true));
                if ($matchesLevel) {
                    $score += 35;
                    $matchedLabel = $c['programmeLevel'] ?: $c['level'];
                    $matchingPrefs[] = "Programme Level: {$matchedLabel}";
                    $reasons[] = "Matches your preferred {$matchedLabel} qualification level.";
                }
            }
            if (!empty($prefFields)) {
                $courseStream = strtolower((string) ($c['academicStream'] ?? ''));
                $courseSpec = strtolower((string) ($c['specialization'] ?? ''));
                if (
                    in_array(strtolower($c['field']), $prefFields, true)
                    || ($courseStream !== '' && in_array($courseStream, $prefFields, true))
                    || ($courseSpec !== '' && in_array($courseSpec, $prefFields, true))
                ) {
                    $score += 40;
                    $matchingPrefs[] = "Subject Area: {$c['field']}";
                    $reasons[] = "Aligned with your interest in {$c['field']}.";
                }
            }
            $courseModesLower = array_map('strtolower', (array) ($c['learningModes'] ?? []));
            if ($prefMode !== 'any' && ($c['hybrid'] && $prefMode === 'hybrid' || in_array($prefMode, $courseModesLower, true))) {
                $score += $prefMode === 'hybrid' ? 15 : 10;
                $modeLabel = ucfirst($prefMode);
                $matchingPrefs[] = "Delivery Mode: {$modeLabel}";
                if ($prefMode === 'hybrid') {
                    $reasons[] = 'Supports flexible Online & Hybrid delivery.';
                }
            }
            if ($maxDur !== null && $c['months'] <= $maxDur) {
                $score += 15;
                $matchingPrefs[] = "Duration: {$c['months']} months (within {$maxDur}m)";
                $reasons[] = "Completes in {$c['months']} months, fitting your timeline.";
            }

            $openStmt = $pdo->prepare(
                "SELECT COUNT(*) FROM university_programme_offerings o
                 INNER JOIN universities u ON u.id = o.university_id
                 WHERE o.course_id = :cid AND o.is_active = 1 AND u.is_active = 1
                   AND (o.application_deadline IS NULL OR o.application_deadline >= :today)"
            );
            $openStmt->execute([':cid' => $c['id'], ':today' => $todayUtc]);
            $openCount = (int) $openStmt->fetchColumn();

            $eligNote = $eligByProg[$c['programmeId']] ?? 'Subject to institutional confirmation.';
            $considerations = [$eligNote];
            if ($c['level'] === 'MBA' && $qual === 'diploma_equiv') {
                $considerations[] = "Requires bachelor's degree verification for MBA admission.";
            }
            if ($openCount === 0) {
                $considerations[] = 'No active offering currently has an open application deadline.';
            } else {
                $score += 10;
                $considerations[] = "{$openCount} open intake offering(s) available.";
            }

            if (empty($reasons)) {
                $reasons[] = "Published {$c['programmeName']} programme in {$c['field']} ({$c['months']} months).";
            }

            $ranked[] = [
                'course' => $c,
                'matchScore' => $score,
                'reasons' => $reasons,
                'matchingPreferences' => $matchingPrefs,
                'eligibilityConsiderations' => $considerations,
                'openOfferingsCount' => $openCount,
                'shortlistStage' => $savedMap[$c['slug']] ?? null,
            ];
        }

        usort($ranked, static fn(array $a, array $b): int => $b['matchScore'] <=> $a['matchScore']);
        return $ranked;
    }
}
