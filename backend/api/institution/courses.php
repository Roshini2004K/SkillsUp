<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/CourseModel.php';
require_once $rootDir . '/models/AuditLogModel.php';
require_once $rootDir . '/models/NotificationModel.php';

applyCorsHeaders();
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
$method = requireMethod('GET', 'POST', 'PATCH', 'DELETE');

try {
    $pdo = getDbConnection();
    $instUser = requireInstitutionAdmin($pdo);
    $institutionDbId = (int) $instUser['institutionDbId'];

    if ($method === 'GET') {
        $identifier = cleanString($_GET['id'] ?? ($_GET['slug'] ?? ''), 140);
        if ($identifier !== '') {
            try {
                $course = CourseModel::findByIdentifierForAdmin($pdo, $identifier, $institutionDbId);
            } catch (DomainException $de) {
                jsonError($de->getMessage(), 403);
            }
            if (!$course) {
                jsonError('Programme not found.', 404);
            }
            jsonSuccess('Institution programme details loaded.', ['course' => $course]);
        }

        $filters = [
            'status' => cleanString($_GET['status'] ?? 'all', 20),
            'level' => cleanString($_GET['level'] ?? 'all', 60),
            'field' => cleanString($_GET['field'] ?? 'all', 80),
            'q' => cleanString($_GET['q'] ?? '', 120),
            'page' => (int) ($_GET['page'] ?? 1),
            'limit' => (int) ($_GET['limit'] ?? 15),
            'all' => !empty($_GET['all']),
        ];

        $result = CourseModel::listForAdmin($pdo, $filters, $institutionDbId);
        jsonSuccess('Institution programmes loaded successfully.', [
            'courses' => $result['courses'],
            'total' => $result['total'],
            'page' => $result['page'],
            'limit' => $result['limit'],
            'totalPages' => $result['totalPages'],
            'taxonomy' => $result['taxonomy'],
            'statusCounts' => $result['statusCounts'],
            'institution' => $instUser['assignedInstitution'],
        ]);
    }

    // CSRF is already verified by requireInstitutionAdmin($pdo) -> resolveAuthSessionContext($pdo, true)

    if ($method === 'DELETE') {
        $courseId = (int) ($_GET['id'] ?? 0);
        if ($courseId <= 0) {
            $body = readJsonBody();
            $courseId = (int) ($body['id'] ?? ($body['courseId'] ?? 0));
        }
        if ($courseId <= 0) {
            jsonError('Programme ID is required.', 422);
        }
        try {
            CourseModel::deleteCourse($pdo, $courseId, $institutionDbId);
            AuditLogModel::record(
                $pdo,
                'institution.programme_deleted',
                'success',
                (int) $instUser['dbId'],
                (string) $instUser['email'],
                'institution_admin',
                'course',
                (string) $courseId,
                ['universityId' => $instUser['assignedInstitution']['universityId'] ?? '']
            );
            jsonSuccess('Programme deleted successfully.', ['deletedId' => $courseId]);
        } catch (DomainException | RuntimeException $e) {
            $code = (int) $e->getCode();
            $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
            jsonError($e->getMessage(), $httpStatus);
        }
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? ($method === 'POST' ? 'create' : 'update'), 40));

    $cleanPayload = [];
    $stringFields = [
        'title' => 191,
        'slug' => 140,
        'level' => 60,
        'field' => 80,
        'programmeLevel' => 30,
        'academicStream' => 60,
        'programme' => 40,
        'programmeCode' => 40,
        'specialization' => 120,
        'tag' => 60,
        'badgeTag' => 60,
        'shortDescription' => 2000,
        'tagline' => 2000,
        'status' => 20,
    ];
    foreach ($stringFields as $key => $maxLen) {
        if (array_key_exists($key, $input)) {
            $cleanPayload[$key] = cleanString($input[$key], $maxLen);
        }
    }
    if (array_key_exists('durationMonths', $input)) {
        $cleanPayload['durationMonths'] = (int) $input['durationMonths'];
    } elseif (array_key_exists('months', $input)) {
        $cleanPayload['months'] = (int) $input['months'];
    }
    if (array_key_exists('feeInr', $input)) {
        $cleanPayload['feeInr'] = (float) $input['feeInr'];
    } elseif (array_key_exists('fee', $input)) {
        $cleanPayload['fee'] = (float) $input['fee'];
    }
    if (array_key_exists('hybrid', $input)) {
        $cleanPayload['hybrid'] = (bool) $input['hybrid'];
    }
    if (array_key_exists('hybridAvailable', $input)) {
        $cleanPayload['hybridAvailable'] = (bool) $input['hybridAvailable'];
    }

    try {
        if ($action === 'create') {
            if (strtolower($cleanPayload['status'] ?? '') === 'published') {
                jsonError('Forbidden. Institution administrators cannot publish programmes directly. Super Admin approval is required.', 403);
            }
            $cleanPayload['status'] = 'draft';
            $created = CourseModel::createCourse($pdo, $cleanPayload, $institutionDbId);
            AuditLogModel::record(
                $pdo,
                'institution.programme_created',
                'success',
                (int) $instUser['dbId'],
                (string) $instUser['email'],
                'institution_admin',
                'course',
                (string) ($created['id'] ?? ''),
                [
                    'title' => $created['title'] ?? '',
                    'universityId' => $instUser['assignedInstitution']['universityId'] ?? '',
                ]
            );
            jsonSuccess('Programme created successfully.', ['course' => $created], 201);
        }

        $courseId = (int) ($input['id'] ?? ($input['courseId'] ?? 0));
        if ($courseId <= 0) {
            jsonError('Programme ID is required.', 422);
        }

        if ($action === 'update') {
            if (strtolower($cleanPayload['status'] ?? '') === 'published') {
                jsonError('Forbidden. Institution administrators cannot publish programmes directly. Super Admin approval is required.', 403);
            }
            $updated = CourseModel::updateCourse($pdo, $courseId, $cleanPayload, $institutionDbId);
            AuditLogModel::record(
                $pdo,
                'institution.programme_updated',
                'success',
                (int) $instUser['dbId'],
                (string) $instUser['email'],
                'institution_admin',
                'course',
                (string) $courseId,
                ['title' => $updated['title'] ?? '']
            );
            jsonSuccess('Programme updated successfully.', ['course' => $updated]);
        }

        if (in_array($action, ['publish', 'approve', 'reject', 'review', 'under_review'], true)) {
            jsonError('Forbidden. Institution administrators cannot approve or publish programmes directly. Super Admin approval is required.', 403);
        }

        if (in_array($action, ['submit_for_review', 'resubmit'], true)) {
            $updated = CourseModel::submitForReview($pdo, $courseId, $institutionDbId);
            AuditLogModel::record(
                $pdo,
                'institution.programme_submitted',
                'success',
                (int) $instUser['dbId'],
                (string) $instUser['email'],
                'institution_admin',
                'course',
                (string) $courseId,
                ['status' => $updated['status'] ?? '', 'title' => $updated['title'] ?? '']
            );
            $univName = $instUser['assignedInstitution']['name'] ?? 'Partner University';
            NotificationModel::notifySuperAdmins(
                $pdo,
                'Programme Submitted for Review',
                "{$univName} submitted \"{$updated['title']}\" for Super Admin review."
            );
            jsonSuccess('Programme submitted for Super Admin review.', ['course' => $updated]);
        }

        if (in_array($action, ['unpublish', 'archive'], true)) {
            $nextStatus = $action === 'archive' ? 'archived' : 'draft';
            $updated = CourseModel::setCourseStatus($pdo, $courseId, $nextStatus, $institutionDbId);
            AuditLogModel::record(
                $pdo,
                'institution.programme_status_changed',
                'success',
                (int) $instUser['dbId'],
                (string) $instUser['email'],
                'institution_admin',
                'course',
                (string) $courseId,
                ['status' => $nextStatus]
            );
            jsonSuccess("Programme status updated to {$nextStatus}.", ['course' => $updated]);
        }

        if ($action === 'delete') {
            CourseModel::deleteCourse($pdo, $courseId, $institutionDbId);
            AuditLogModel::record(
                $pdo,
                'institution.programme_deleted',
                'success',
                (int) $instUser['dbId'],
                (string) $instUser['email'],
                'institution_admin',
                'course',
                (string) $courseId
            );
            jsonSuccess('Programme deleted successfully.', ['deletedId' => $courseId]);
        }

        jsonError('Unsupported institution programme action.', 400);
    } catch (DomainException | RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus);
    }
} catch (Throwable $e) {
    error_log('[institution/courses] ' . $e->getMessage());
    jsonError('Institution programme service is temporarily unavailable.', 503);
}
