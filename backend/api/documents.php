<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/DocumentModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();
    $authUser = requireAuthUser($pdo);
    $userId = (int) $authUser['dbId'];
    $role = (string) ($authUser['role'] ?? 'student');
    $institutionUnivId = ($role === 'institution_admin' && !empty($authUser['assignedInstitution']['universityDbId']))
        ? (int) $authUser['assignedInstitution']['universityDbId']
        : null;

    if ($method === 'GET') {
        $requestedUniv = cleanString($_GET['universityId'] ?? '', 40);
        if (
            $role === 'institution_admin'
            && $requestedUniv !== ''
            && $requestedUniv !== (string) ($authUser['assignedInstitution']['universityId'] ?? '')
        ) {
            jsonError('Cross-institution access is forbidden.', 403);
        }

        $docId = cleanString($_GET['id'] ?? '', 40);
        $download = !empty($_GET['download']);
        if ($docId !== '' && $download) {
            try {
                $file = DocumentModel::getDownloadableFile($pdo, $docId, $userId, $role, $institutionUnivId);
                header('Content-Type: ' . $file['mimeType']);
                header('Content-Length: ' . $file['byteSize']);
                header('Content-Disposition: inline; filename="' . str_replace('"', '', $file['fileName']) . '"');
                header('X-Content-Type-Options: nosniff');
                readfile($file['path']);
                exit;
            } catch (RuntimeException $e) {
                $code = (int) $e->getCode();
                jsonError($e->getMessage(), in_array($code, [403, 404], true) ? $code : 404);
            }
        }

        $appId = cleanString($_GET['applicationId'] ?? '', 40);
        if ($appId === '') {
            jsonSuccess('Document categories loaded.', [
                'categories' => DocumentModel::CATEGORIES,
                'maxBytes' => DocumentModel::MAX_FILE_BYTES,
            ]);
        }

        try {
            $docs = DocumentModel::listForApplication($pdo, $appId, $userId, $role, $institutionUnivId);
            jsonSuccess('Application documents loaded.', [
                'documents' => $docs,
                'categories' => DocumentModel::CATEGORIES,
                'maxBytes' => DocumentModel::MAX_FILE_BYTES,
            ]);
        } catch (RuntimeException $e) {
            $code = (int) $e->getCode();
            jsonError($e->getMessage(), in_array($code, [403, 404], true) ? $code : 404);
        }
    }

    // POST: either multipart upload (candidate) OR JSON review action (admin/advisor/institution_admin)
    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    if (str_contains($contentType, 'multipart/form-data') || !empty($_FILES['file'])) {
        if ($role !== 'student') {
            jsonError('Only candidates can upload application documents.', 403);
        }
        $appId = cleanString($_POST['applicationId'] ?? '', 40);
        $category = cleanString($_POST['category'] ?? 'academic', 60);
        $docType = cleanString($_POST['docType'] ?? '', 120);
        $replacesId = cleanString($_POST['replacesDocumentId'] ?? '', 40);
        if ($appId === '') {
            jsonError('Application ID is required.', 422);
        }
        try {
            $doc = DocumentModel::uploadForApplication(
                $pdo,
                $userId,
                $appId,
                $category,
                $docType,
                $_FILES['file'] ?? [],
                $replacesId !== '' ? $replacesId : null
            );
            jsonSuccess('Document uploaded securely.', ['document' => $doc], 201);
        } catch (RuntimeException $e) {
            $code = (int) $e->getCode();
            jsonError($e->getMessage(), in_array($code, [403, 404, 409, 422], true) ? $code : 422);
        }
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 40));
    if ($action === 'review') {
        if (!in_array($role, ['admin', 'institution_admin'], true)) {
            jsonError('Only SkillsPath Super Admins or assigned Institution Admins can review document statuses.', 403);
        }
        $docId = cleanString($input['docId'] ?? '', 40);
        $status = strtolower(cleanString($input['verifiedStatus'] ?? '', 40));
        $reason = cleanString($input['rejectionReason'] ?? ($input['reason'] ?? ''), 500);
        if ($docId === '' || $status === '') {
            jsonError('Document ID and status are required.', 422);
        }
        try {
            $updated = DocumentModel::reviewDocument($pdo, $docId, $status, $reason, $userId, $role, $institutionUnivId);
            jsonSuccess('Document review status updated.', ['document' => $updated]);
        } catch (RuntimeException $e) {
            $code = (int) $e->getCode();
            jsonError($e->getMessage(), in_array($code, [403, 404, 422], true) ? $code : 422);
        }
    }

    jsonError('Unsupported documents action.', 400);
} catch (Throwable $e) {
    error_log('[documents] ' . $e->getMessage());
    jsonError('Documents service is temporarily unavailable.', 503);
}
