<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/AuditLogModel.php';
require_once $rootDir . '/models/NotificationModel.php';

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if ($method === 'GET' && !empty($_GET['download'])) {
    // Download handles its own Content-Type headers
} else {
    applyCorsHeaders();
}
requireMethod('GET', 'POST');

$storageDir = $rootDir . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'institution_documents';
if (!is_dir($storageDir)) {
    @mkdir($storageDir, 0750, true);
}

try {
    $pdo = getDbConnection();
    $authUser = requireRole($pdo, ['admin', 'institution_admin']);
    $role = (string) ($authUser['role'] ?? '');
    $actorId = (int) $authUser['dbId'];

    if ($method === 'GET') {
        $docPid = cleanString($_GET['id'] ?? '', 40);
        if ($docPid === '') {
            jsonError('Document ID is required.', 422);
        }
        $stmt = $pdo->prepare('SELECT * FROM institution_documents WHERE public_id = :pid LIMIT 1');
        $stmt->execute([':pid' => $docPid]);
        $doc = $stmt->fetch();
        if (!$doc) {
            jsonError('Institution document not found.', 404);
        }
        if ($role === 'institution_admin') {
            $instUser = requireInstitutionAdmin($pdo);
            if ((int) $doc['university_id'] !== (int) $instUser['institutionDbId']) {
                jsonError('Forbidden. You may only access documents belonging to your own institution.', 403);
            }
        }
        $fullPath = $storageDir . DIRECTORY_SEPARATOR . basename((string) $doc['storage_key']);
        if (!is_file($fullPath)) {
            jsonError('Stored document file not found.', 404);
        }
        header('X-Content-Type-Options: nosniff');
        header('Content-Type: ' . ($doc['mime_type'] ?: 'application/octet-stream'));
        header('Content-Disposition: attachment; filename="' . basename((string) $doc['file_name']) . '"');
        header('Content-Length: ' . filesize($fullPath));
        readfile($fullPath);
        exit;
    }

    // CSRF is enforced by requireRole($pdo, ...) / requireInstitutionAdmin($pdo) / requireSuperAdmin($pdo)
    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));

    // Multipart upload (Institution Admin for own university, or Super Admin)
    if (str_contains($contentType, 'multipart/form-data') || !empty($_FILES['file'])) {
        if ($role === 'institution_admin') {
            $instUser = requireInstitutionAdmin($pdo);
            $univDbId = (int) $instUser['institutionDbId'];
        } else {
            $superAdmin = requireSuperAdmin($pdo);
            $actorId = (int) $superAdmin['dbId'];
            $univPid = cleanString($_POST['universityId'] ?? '', 40);
            $uStmt = $pdo->prepare('SELECT id FROM universities WHERE public_id = :pid LIMIT 1');
            $uStmt->execute([':pid' => $univPid]);
            $univDbId = (int) $uStmt->fetchColumn();
            if ($univDbId <= 0) {
                jsonError('Valid universityId is required.', 422);
            }
        }

        $docType = cleanString($_POST['docType'] ?? 'incorporation_registration', 120);
        $replacesPid = cleanString($_POST['replacesDocumentId'] ?? '', 40);
        $file = $_FILES['file'] ?? [];
        if (empty($file['tmp_name']) || !is_uploaded_file((string) $file['tmp_name'])) {
            jsonError('Please attach a valid file (PDF, PNG, or JPG).', 422);
        }
        $size = (int) ($file['size'] ?? 0);
        if ($size <= 0 || $size > 10 * 1024 * 1024) {
            jsonError('Document size must be between 1 byte and 10 MB.', 422);
        }
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = (string) $finfo->file((string) $file['tmp_name']);
        $allowedMimes = ['application/pdf' => 'pdf', 'image/png' => 'png', 'image/jpeg' => 'jpg'];
        if (!isset($allowedMimes[$mime])) {
            jsonError('Unsupported file format. Allowed: PDF, PNG, JPG.', 422);
        }

        $versionNo = 1;
        $replacesDbId = null;
        if ($replacesPid !== '') {
            $rStmt = $pdo->prepare('SELECT id, version_no FROM institution_documents WHERE public_id = :pid AND university_id = :uid LIMIT 1');
            $rStmt->execute([':pid' => $replacesPid, ':uid' => $univDbId]);
            $prev = $rStmt->fetch();
            if ($prev) {
                $replacesDbId = (int) $prev['id'];
                $versionNo = (int) $prev['version_no'] + 1;
                $pdo->prepare('UPDATE institution_documents SET is_current = 0 WHERE id = :id')->execute([':id' => $replacesDbId]);
            }
        }

        $docPid = 'idoc-' . bin2hex(random_bytes(6));
        $storageKey = $docPid . '_v' . $versionNo . '.' . $allowedMimes[$mime];
        $destPath = $storageDir . DIRECTORY_SEPARATOR . $storageKey;
        if (!move_uploaded_file((string) $file['tmp_name'], $destPath)) {
            jsonError('Failed to store uploaded document.', 500);
        }

        $pdo->prepare(
            "INSERT INTO institution_documents (
                public_id, university_id, doc_type, file_name, storage_key, mime_type, byte_size,
                version_no, is_current, replaces_document_id, verified_status
             ) VALUES (
                :pid, :uid, :dtype, :fname, :skey, :mime, :bsize,
                :ver, 1, :rep_id, 'pending'
             )"
        )->execute([
            ':pid' => $docPid,
            ':uid' => $univDbId,
            ':dtype' => $docType,
            ':fname' => cleanString(basename((string) ($file['name'] ?? $storageKey)), 255),
            ':skey' => $storageKey,
            ':mime' => $mime,
            ':bsize' => $size,
            ':ver' => $versionNo,
            ':rep_id' => $replacesDbId,
        ]);

        AuditLogModel::record($pdo, 'institution.document_uploaded', 'success', $actorId, (string) $authUser['email'], $role, 'institution_document', $docPid, ['docType' => $docType, 'version' => $versionNo]);
        jsonSuccess('Institution verification document uploaded securely.', [
            'document' => [
                'id' => $docPid,
                'docType' => $docType,
                'fileName' => cleanString(basename((string) ($file['name'] ?? $storageKey)), 255),
                'versionNo' => $versionNo,
                'verifiedStatus' => 'pending',
            ],
        ], 201);
    }

    // JSON Review Action (Super Admin only)
    $superAdmin = requireSuperAdmin($pdo);
    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 40));
    if ($action !== 'review') {
        jsonError('Unsupported institution document action.', 400);
    }

    $docPid = cleanString($input['documentId'] ?? ($input['docId'] ?? ''), 40);
    $status = strtolower(cleanString($input['verifiedStatus'] ?? '', 30));
    $remarks = cleanString($input['remarks'] ?? '', 500);
    if ($docPid === '' || !in_array($status, ['verified', 'rejected', 'reupload_requested'], true)) {
        jsonError('Valid documentId and verifiedStatus (verified, rejected, reupload_requested) are required.', 422);
    }

    $docStmt = $pdo->prepare('SELECT university_id, doc_type, file_name FROM institution_documents WHERE public_id = :pid LIMIT 1');
    $docStmt->execute([':pid' => $docPid]);
    $docRow = $docStmt->fetch();
    if (!$docRow) {
        jsonError('Institution document not found.', 404);
    }

    $upd = $pdo->prepare(
        'UPDATE institution_documents
         SET verified_status = :status,
             reviewer_remarks = :rem,
             reviewed_by_user_id = :rev,
             reviewed_at = UTC_TIMESTAMP()
         WHERE public_id = :pid'
    );
    $upd->execute([
        ':status' => $status,
        ':rem' => $remarks !== '' ? $remarks : null,
        ':rev' => (int) $superAdmin['dbId'],
        ':pid' => $docPid,
    ]);

    $statusReadable = str_replace('_', ' ', $status);
    NotificationModel::notifyInstitutionAdmins(
        $pdo,
        (int) $docRow['university_id'],
        'Document Verification Update',
        "Document \"{$docRow['file_name']}\" ({$docRow['doc_type']}) was marked as {$statusReadable}." . ($remarks !== '' ? " Remarks: {$remarks}" : '')
    );

    AuditLogModel::record($pdo, 'admin.institution_document_reviewed', 'success', (int) $superAdmin['dbId'], (string) $superAdmin['email'], (string) $superAdmin['role'], 'institution_document', $docPid, ['status' => $status]);
    jsonSuccess('Institution document review saved.', ['documentId' => $docPid, 'verifiedStatus' => $status]);
} catch (Throwable $e) {
    error_log('[institution/documents] ' . $e->getMessage());
    jsonError('Institution document service is temporarily unavailable.', 503);
}
