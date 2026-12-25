<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/config/env.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/ApplicationModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();
    $authUser = requireRole($pdo, ['student']);
    $userId = (int) $authUser['dbId'];

    if ($method === 'GET') {
        $appId = cleanString($_GET['id'] ?? '', 40);
        if ($appId !== '') {
            $app = ApplicationModel::findByPublicId($pdo, $appId, $userId);
            if (!$app) {
                jsonError('Application not found.', 404);
            }
            jsonSuccess('Application fetched successfully.', ['application' => $app]);
        }

        $applications = ApplicationModel::listForUser($pdo, $userId);
        jsonSuccess('Applications loaded successfully.', ['applications' => $applications]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? 'submit', 40));

    $privilegedActions = ['demo_approve', 'review_application', 'review', 'approve', 'reject', 'update_status', 'set_status'];
    if (in_array($action, $privilegedActions, true)) {
        if (!in_array($authUser['role'] ?? '', ['admin'], true)) {
            jsonError('Only administrators can review or change application status.', 403);
        }
        if ($action === 'demo_approve') {
            jsonError('Student self-approval (demo_approve) is disabled. Use the official admissions review endpoint.', 400);
        }
        jsonError('Use the admissions admin endpoint (/api/admin.php) to review applications.', 400);
    }

    if (array_key_exists('status', $input)) {
        $requestedStatus = strtolower(cleanString((string) ($input['status'] ?? ''), 40));
        $allowedClientStatus = $action === 'save_draft' ? 'draft' : ($action === 'submit' ? 'submitted' : '');
        if ($requestedStatus !== '' && $requestedStatus !== $allowedClientStatus) {
            jsonError('You are not authorized to set privileged application statuses.', 403);
        }
    }

    if ($action === 'save_draft') {
        [$valid, $clean, $errors] = validateApplicationPayload($input, true);
        if (!$valid) {
            jsonError('Please review the highlighted draft fields.', 422, $errors);
        }
        $draftId = cleanString($input['draftId'] ?? '', 40);
        try {
            $saved = ApplicationModel::saveDraft($pdo, $userId, $clean, $draftId !== '' ? $draftId : null);
            jsonSuccess('Draft saved successfully.', ['application' => $saved]);
        } catch (DomainException | RuntimeException $e) {
            $code = (int) $e->getCode();
            $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
            jsonError($e->getMessage(), $httpStatus, ['application' => $e->getMessage()]);
        }
    }

    if ($action === 'submit') {
        [$valid, $clean, $errors] = validateApplicationPayload($input, false);
        if (!$valid) {
            jsonError('Please complete all required application fields before submitting.', 422, $errors);
        }
        $draftId = cleanString($input['draftId'] ?? '', 40);
        try {
            $submitted = ApplicationModel::submitApplication($pdo, $userId, $clean, $draftId !== '' ? $draftId : null);
            jsonSuccess('Admission application submitted successfully.', ['application' => $submitted], 201);
        } catch (DomainException | RuntimeException $e) {
            $code = (int) $e->getCode();
            $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 409;
            jsonError($e->getMessage(), $httpStatus, ['application' => $e->getMessage()]);
        }
    }

    if ($action === 'resubmit_documents') {
        $appId = cleanString($input['applicationId'] ?? '', 40);
        if ($appId === '') {
            jsonError('Application ID is required.', 422, ['applicationId' => 'Missing application ID.']);
        }
        $docsIn = is_array($input['documents'] ?? null) ? $input['documents'] : [];
        $docs = [];
        foreach (array_slice($docsIn, 0, 10) as $d) {
            if (!is_array($d) || trim((string) ($d['fileName'] ?? '')) === '') {
                continue;
            }
            $docs[] = [
                'publicId' => cleanString($d['id'] ?? '', 40),
                'type' => cleanString($d['type'] ?? 'Supporting Document', 120),
                'fileName' => cleanString($d['fileName'] ?? '', 255),
                'fileSize' => cleanString($d['fileSize'] ?? '240 KB', 40),
                'verifiedStatus' => 'pending',
                'previewText' => cleanString($d['previewText'] ?? '', 500),
            ];
        }
        if (empty($docs)) {
            jsonError('Please attach at least one updated document.', 422, ['documents' => 'At least one document is required.']);
        }
        $note = cleanString($input['note'] ?? '', 300);
        try {
            $updated = ApplicationModel::resubmitDocuments($pdo, $userId, $appId, $docs, $note);
            jsonSuccess('Updated documents uploaded successfully.', ['application' => $updated]);
        } catch (DomainException $de) {
            jsonError($de->getMessage(), 422);
        } catch (RuntimeException $re) {
            jsonError($re->getMessage(), 404);
        }
    }

    jsonError('Unsupported application action.', 400);
} catch (Throwable $e) {
    error_log('[applications] ' . $e->getMessage());
    jsonError('Applications service is temporarily unavailable.', 503);
}
