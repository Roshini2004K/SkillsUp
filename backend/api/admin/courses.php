<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/CourseModel.php';
require_once $rootDir . '/models/UniversityModel.php';
require_once $rootDir . '/models/AuditLogModel.php';
require_once $rootDir . '/models/NotificationModel.php';

applyCorsHeaders();
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
$method = requireMethod('GET', 'POST', 'PATCH', 'DELETE');

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        requireRole($pdo, ['admin']);

        $identifier = cleanString($_GET['id'] ?? ($_GET['slug'] ?? ''), 140);
        if ($identifier !== '') {
            $course = CourseModel::findByIdentifierForAdmin($pdo, $identifier);
            if (!$course) {
                jsonError('Programme not found.', 404);
            }
            jsonSuccess('Programme details loaded.', ['course' => $course]);
        }

        $filters = [
            'status' => cleanString($_GET['status'] ?? 'all', 20),
            'level' => cleanString($_GET['level'] ?? 'all', 60),
            'field' => cleanString($_GET['field'] ?? 'all', 80),
            'universityId' => cleanString($_GET['universityId'] ?? 'all', 40),
            'q' => cleanString($_GET['q'] ?? '', 120),
            'page' => (int) ($_GET['page'] ?? 1),
            'limit' => (int) ($_GET['limit'] ?? 15),
            'all' => !empty($_GET['all']),
        ];

        $result = CourseModel::listForAdmin($pdo, $filters);
        $universities = array_map(
            [UniversityModel::class, 'toApiResponse'],
            UniversityModel::listAll($pdo, '', 'all')
        );

        jsonSuccess('Programmes loaded successfully.', [
            'courses' => $result['courses'],
            'total' => $result['total'],
            'page' => $result['page'],
            'limit' => $result['limit'],
            'totalPages' => $result['totalPages'],
            'taxonomy' => $result['taxonomy'],
            'statusCounts' => $result['statusCounts'],
            'universities' => $universities,
        ]);
    }

    $superAdmin = requireSuperAdmin($pdo);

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
            CourseModel::deleteCourse($pdo, $courseId);
            AuditLogModel::record(
                $pdo,
                'admin.programme_deleted',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'course',
                (string) $courseId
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
        'universityId' => 40,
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
    if (array_key_exists('programmeId', $input)) {
        $cleanPayload['programmeId'] = (int) $input['programmeId'];
    }

    try {
        if ($action === 'create') {
            $created = CourseModel::createCourse($pdo, $cleanPayload);
            AuditLogModel::record(
                $pdo,
                'admin.programme_created',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'course',
                (string) ($created['id'] ?? ''),
                [
                    'title' => $created['title'] ?? '',
                    'level' => $created['level'] ?? '',
                    'field' => $created['field'] ?? '',
                    'status' => $created['status'] ?? '',
                ]
            );
            jsonSuccess('Programme created successfully.', ['course' => $created], 201);
        }

        $courseId = (int) ($input['id'] ?? ($input['courseId'] ?? 0));
        if ($courseId <= 0) {
            jsonError('Programme ID is required.', 422);
        }

        if ($action === 'update') {
            $updated = CourseModel::updateCourse($pdo, $courseId, $cleanPayload);
            AuditLogModel::record(
                $pdo,
                'admin.programme_updated',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'course',
                (string) $courseId,
                ['title' => $updated['title'] ?? '', 'status' => $updated['status'] ?? '']
            );
            jsonSuccess('Programme updated successfully.', ['course' => $updated]);
        }

        if (in_array($action, ['review', 'under_review', 'approve', 'approve_and_publish', 'reject', 'request_corrections'], true)) {
            $decisionMap = [
                'under_review' => 'under_review',
                'approve' => 'approved',
                'approve_and_publish' => 'published',
                'reject' => 'rejected',
                'request_corrections' => 'rejected',
            ];
            $decision = $action === 'review'
                ? strtolower(cleanString($input['decision'] ?? ($input['status'] ?? ''), 30))
                : ($decisionMap[$action] ?? '');
            $remarks = cleanString($input['remarks'] ?? ($input['reviewRemarks'] ?? ($input['reason'] ?? '')), 1000);
            $updated = CourseModel::reviewCourse($pdo, $courseId, $decision, $remarks, (int) $superAdmin['dbId']);
            AuditLogModel::record(
                $pdo,
                'admin.programme_reviewed',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'course',
                (string) $courseId,
                ['decision' => $updated['status'] ?? $decision, 'title' => $updated['title'] ?? '']
            );
            if (!empty($updated['universityDbId'])) {
                $stLabel = str_replace('_', ' ', (string) ($updated['status'] ?? $decision));
                NotificationModel::notifyInstitutionAdmins(
                    $pdo,
                    (int) $updated['universityDbId'],
                    'Programme Review Update',
                    "Programme \"{$updated['title']}\" was marked as {$stLabel}." . ($remarks !== '' ? " Remarks: {$remarks}" : '')
                );
            }
            jsonSuccess("Programme review saved ({$updated['status']}).", ['course' => $updated]);
        }

        if (in_array($action, ['publish', 'unpublish', 'archive'], true)) {
            $nextStatus = $action === 'publish' ? 'published' : ($action === 'archive' ? 'archived' : 'draft');
            $updated = CourseModel::setCourseStatus($pdo, $courseId, $nextStatus);
            AuditLogModel::record(
                $pdo,
                'admin.programme_status_changed',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'course',
                (string) $courseId,
                ['status' => $nextStatus, 'title' => $updated['title'] ?? '']
            );
            jsonSuccess("Programme status updated to {$nextStatus}.", ['course' => $updated]);
        }

        if ($action === 'delete') {
            CourseModel::deleteCourse($pdo, $courseId);
            AuditLogModel::record(
                $pdo,
                'admin.programme_deleted',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'course',
                (string) $courseId
            );
            jsonSuccess('Programme deleted successfully.', ['deletedId' => $courseId]);
        }

        jsonError('Unsupported programme action.', 400);
    } catch (DomainException | RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus);
    }
} catch (Throwable $e) {
    error_log('[admin/courses] ' . $e->getMessage());
    jsonError('Programme management service is temporarily unavailable.', 503);
}
