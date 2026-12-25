<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/OfferingModel.php';
require_once $rootDir . '/models/UniversityModel.php';
require_once $rootDir . '/models/CourseModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH');

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        requireRole($pdo, ['admin']);

        $univFilter = cleanString($_GET['universityId'] ?? 'all', 40);
        $statusFilter = strtolower(cleanString($_GET['status'] ?? 'all', 20));
        $offerings = array_map(
            [OfferingModel::class, 'toApiResponse'],
            OfferingModel::listAll($pdo, $univFilter, $statusFilter)
        );
        $universities = array_map(
            [UniversityModel::class, 'toApiResponse'],
            UniversityModel::listAll($pdo, '', 'all')
        );
        $adminCourses = CourseModel::listForAdmin($pdo, ['all' => true]);
        $courses = array_values(array_filter(
            $adminCourses['courses'] ?? [],
            static fn(array $c): bool => ($c['status'] ?? 'published') !== 'archived'
        ));

        jsonSuccess('Programme offerings loaded successfully.', [
            'offerings' => $offerings,
            'universities' => $universities,
            'courses' => $courses,
            'taxonomy' => $adminCourses['taxonomy'] ?? [],
            'count' => count($offerings),
        ]);
    }

    // Mutations require Super Admin privileges + CSRF
    $superAdmin = requireSuperAdmin($pdo);
    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? ($method === 'POST' ? 'create' : 'update'), 40));

    $cleanPayload = [];
    if (array_key_exists('universityId', $input)) {
        $cleanPayload['universityId'] = cleanString($input['universityId'], 40);
    }
    if (array_key_exists('courseSlug', $input)) {
        $cleanPayload['courseSlug'] = strtolower(cleanString($input['courseSlug'], 140));
    }
    if (array_key_exists('offeringCode', $input)) {
        $cleanPayload['offeringCode'] = cleanString($input['offeringCode'], 60);
    }
    if (array_key_exists('intakeLabel', $input)) {
        $cleanPayload['intakeLabel'] = cleanString($input['intakeLabel'], 80);
    }
    if (array_key_exists('studyMode', $input)) {
        $cleanPayload['studyMode'] = cleanString($input['studyMode'], 30);
    }
    if (array_key_exists('currency', $input)) {
        $cleanPayload['currency'] = strtoupper(cleanString($input['currency'], 10));
    }
    if (array_key_exists('feeAmount', $input)) {
        $cleanPayload['feeAmount'] = (float) $input['feeAmount'];
    }
    if (array_key_exists('applicationStartDate', $input)) {
        $cleanPayload['applicationStartDate'] = cleanString($input['applicationStartDate'], 20);
    }
    if (array_key_exists('applicationDeadline', $input)) {
        $cleanPayload['applicationDeadline'] = cleanString($input['applicationDeadline'], 20);
    }
    if (array_key_exists('intakeStartDate', $input)) {
        $cleanPayload['intakeStartDate'] = cleanString($input['intakeStartDate'], 20);
    }
    if (array_key_exists('isActive', $input)) {
        $cleanPayload['isActive'] = (bool) $input['isActive'];
    }

    try {
        if ($action === 'create') {
            $created = OfferingModel::create($pdo, $cleanPayload);
            AuditLogModel::record(
                $pdo,
                'admin.offering_created',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'offering',
                (string) ($created['id'] ?? ''),
                [
                    'universityName' => $created['universityName'] ?? '',
                    'courseTitle' => $created['courseTitle'] ?? '',
                    'intakeLabel' => $created['intakeLabel'] ?? '',
                ]
            );
            jsonSuccess('Programme offering created successfully.', [
                'offering' => OfferingModel::toApiResponse($created),
            ], 201);
        }

        if ($action === 'update' || $action === 'toggle_active') {
            $offeringId = cleanString($input['offeringId'] ?? ($input['id'] ?? ''), 40);
            if ($offeringId === '') {
                jsonError('Offering ID is required.', 422);
            }
            if ($action === 'toggle_active' && !array_key_exists('isActive', $cleanPayload)) {
                $existing = OfferingModel::findByPublicId($pdo, $offeringId);
                if (!$existing) {
                    jsonError('Programme offering not found.', 404);
                }
                $cleanPayload['isActive'] = !$existing['isActive'];
            }
            $updated = OfferingModel::update($pdo, $offeringId, $cleanPayload);
            AuditLogModel::record(
                $pdo,
                $action === 'toggle_active' ? 'admin.offering_status_changed' : 'admin.offering_updated',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'offering',
                $offeringId,
                ['isActive' => $updated['isActive'] ?? null, 'intakeLabel' => $updated['intakeLabel'] ?? null]
            );
            jsonSuccess('Programme offering updated successfully.', [
                'offering' => OfferingModel::toApiResponse($updated),
            ]);
        }

        jsonError('Unsupported offering action.', 400);
    } catch (DomainException | RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus);
    }
} catch (Throwable $e) {
    error_log('[admin/offerings] ' . $e->getMessage());
    jsonError('Programme offerings service is temporarily unavailable.', 503);
}
