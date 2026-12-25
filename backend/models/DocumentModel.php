<?php

declare(strict_types=1);

require_once __DIR__ . '/AuditLogModel.php';
require_once __DIR__ . '/NotificationModel.php';

class DocumentModel
{
    public const MAX_FILE_BYTES = 5242880; // 5 MB

    public const ALLOWED_MIME_EXT = [
        'application/pdf' => 'pdf',
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
    ];

    public const BLOCKED_EXTENSIONS = [
        'php', 'phtml', 'php3', 'php4', 'php5', 'phar', 'exe', 'bat', 'cmd', 'com',
        'sh', 'bash', 'ps1', 'js', 'mjs', 'cjs', 'html', 'htm', 'svg', 'vbs', 'dll',
    ];

    public const CATEGORIES = [
        'identity' => [
            'label' => 'Government Photo ID',
            'description' => 'Passport, national ID card, or driving licence showing your legal name.',
            'required' => true,
        ],
        'academic' => [
            'label' => 'Degree Certificate & Transcripts',
            'description' => 'Official graduation certificate and semester-wise academic mark sheets.',
            'required' => true,
        ],
        'experience' => [
            'label' => 'CV & Work Experience',
            'description' => 'Current curriculum vitae or employer experience confirmation letters.',
            'required' => false,
        ],
        'supporting' => [
            'label' => 'Supporting Documents',
            'description' => 'Statement of purpose, reference letters, or name-change documentation.',
            'required' => false,
        ],
    ];

    public static function storageRoot(): string
    {
        return dirname(__DIR__) . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'documents';
    }

    public static function formatDocument(array $row): array
    {
        return [
            'id' => $row['public_id'],
            'applicationId' => $row['app_public_id'] ?? '',
            'category' => $row['doc_category'] ?? 'academic',
            'type' => $row['doc_type'],
            'fileName' => $row['file_name'],
            'fileSize' => $row['file_size'],
            'verifiedStatus' => $row['verified_status'],
            'rejectionReason' => $row['rejection_reason'] ?? null,
            'reviewedAt' => !empty($row['reviewed_at'])
                ? gmdate('c', strtotime((string) $row['reviewed_at']) ?: time())
                : null,
            'reviewedByName' => $row['reviewed_by_name'] ?? null,
            'previewText' => $row['preview_text'] ?? '',
            'hasStoredFile' => !empty($row['storage_key']),
            'mimeType' => $row['mime_type'] ?? null,
            'byteSize' => $row['byte_size'] !== null ? (int) $row['byte_size'] : null,
            'versionNo' => (int) ($row['version_no'] ?? 1),
            'isCurrent' => array_key_exists('is_current', $row) ? (bool) $row['is_current'] : true,
            'replacesDocumentId' => $row['replaces_public_id'] ?? null,
            'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
        ];
    }

    public static function listForApplication(
        PDO $pdo,
        string $appPublicId,
        int $actorUserId,
        string $actorRole,
        ?int $institutionUnivId = null
    ): array {
        $appStmt = $pdo->prepare(
            'SELECT a.id, a.public_id, a.user_id, a.status AS app_status,
                    COALESCE(o.university_id, c.university_id) AS offering_university_id
             FROM applications a
             LEFT JOIN courses c ON c.id = a.course_id
             LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
             WHERE a.public_id = :pid
             LIMIT 1'
        );
        $appStmt->execute([':pid' => $appPublicId]);
        $appRow = $appStmt->fetch();
        if (!$appRow) {
            throw new RuntimeException('Application not found.', 404);
        }

        self::assertApplicationAccess($pdo, $appRow, $actorUserId, $actorRole, $institutionUnivId);

        $stmt = $pdo->prepare(
            'SELECT d.*, a.public_id AS app_public_id,
                    rep.public_id AS replaces_public_id,
                    rev.full_name AS reviewed_by_name
             FROM application_documents d
             INNER JOIN applications a ON a.id = d.application_id
             LEFT JOIN application_documents rep ON rep.id = d.replaces_document_id
             LEFT JOIN users rev ON rev.id = d.reviewed_by_user_id
             WHERE d.application_id = :app_id
             ORDER BY d.is_current DESC, d.version_no DESC, d.id DESC'
        );
        $stmt->execute([':app_id' => (int) $appRow['id']]);
        return array_map([self::class, 'formatDocument'], $stmt->fetchAll());
    }

    public static function uploadForApplication(
        PDO $pdo,
        int $candidateUserId,
        string $appPublicId,
        string $category,
        string $docType,
        array $uploadedFile,
        ?string $replacesPublicId = null,
        ?string $overrideStorageRoot = null
    ): array {
        $catKey = strtolower(trim($category));
        if (!array_key_exists($catKey, self::CATEGORIES)) {
            throw new RuntimeException('Please choose a valid document category.', 422);
        }

        $cleanDocType = trim($docType) !== '' ? trim($docType) : self::CATEGORIES[$catKey]['label'];
        $cleanDocType = mb_substr($cleanDocType, 0, 120, 'UTF-8');

        $errCode = (int) ($uploadedFile['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($errCode !== UPLOAD_ERR_OK) {
            throw new RuntimeException('Please select a valid PDF, JPG, or PNG file to upload.', 422);
        }

        $tmpPath = (string) ($uploadedFile['tmp_name'] ?? '');
        $origName = basename((string) ($uploadedFile['name'] ?? 'document'));
        $sizeBytes = (int) ($uploadedFile['size'] ?? 0);

        if ($tmpPath === '' || !is_file($tmpPath)) {
            throw new RuntimeException('Uploaded file could not be verified on server.', 422);
        }
        if ($sizeBytes <= 0 || $sizeBytes > self::MAX_FILE_BYTES) {
            throw new RuntimeException('Document size must be between 1 byte and 5 MB.', 422);
        }

        $extLower = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
        if ($extLower === '' || in_array($extLower, self::BLOCKED_EXTENSIONS, true)) {
            throw new RuntimeException('Executable or unsupported file extensions are blocked for security.', 422);
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $detectedMime = (string) $finfo->file($tmpPath);
        if (!array_key_exists($detectedMime, self::ALLOWED_MIME_EXT)) {
            throw new RuntimeException('Only PDF, JPEG, and PNG documents are permitted.', 422);
        }
        $safeExt = self::ALLOWED_MIME_EXT[$detectedMime];

        // Sanitize display filename only; never use client filename on disk
        $safeDisplayName = preg_replace('/[^A-Za-z0-9._\-\s]/', '_', $origName) ?: ("document.{$safeExt}");
        $safeDisplayName = mb_substr($safeDisplayName, 0, 255, 'UTF-8');
        $readableSize = $sizeBytes >= 1048576
            ? number_format($sizeBytes / 1048576, 2) . ' MB'
            : max(1, (int) round($sizeBytes / 1024)) . ' KB';
        $sha256 = hash_file('sha256', $tmpPath) ?: '';

        $appStmt = $pdo->prepare(
            'SELECT id, public_id, user_id, status FROM applications WHERE public_id = :pid LIMIT 1'
        );
        $appStmt->execute([':pid' => $appPublicId]);
        $appRow = $appStmt->fetch();
        if (!$appRow) {
            throw new RuntimeException('Application not found.', 404);
        }
        if ((int) $appRow['user_id'] !== $candidateUserId) {
            throw new RuntimeException('You do not have permission to upload documents to this application.', 403);
        }
        if (!in_array((string) $appRow['status'], ['draft', 'submitted', 'under_review', 'more_info_required'], true)) {
            throw new RuntimeException('Documents cannot be uploaded once an application is closed or enrolled.', 409);
        }

        $root = $overrideStorageRoot ?? self::storageRoot();
        $appDirName = 'app_' . (int) $appRow['id'];
        $targetDir = $root . DIRECTORY_SEPARATOR . $appDirName;
        if (!is_dir($targetDir) && !mkdir($targetDir, 0750, true) && !is_dir($targetDir)) {
            throw new RuntimeException('Document storage directory is unavailable.', 503);
        }

        $opaqueFile = bin2hex(random_bytes(16)) . '.' . $safeExt;
        $storageKey = $appDirName . '/' . $opaqueFile;
        $destPath = $targetDir . DIRECTORY_SEPARATOR . $opaqueFile;

        $moved = is_uploaded_file($tmpPath) ? move_uploaded_file($tmpPath, $destPath) : copy($tmpPath, $destPath);
        if (!$moved) {
            throw new RuntimeException('Failed to store uploaded document securely.', 500);
        }

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        } else {
            $pdo->exec('SAVEPOINT sp_doc_upload');
        }

        try {
            $prevDocId = null;
            $nextVersion = 1;

            if ($replacesPublicId !== null && $replacesPublicId !== '') {
                $prevStmt = $pdo->prepare(
                    'SELECT id, version_no FROM application_documents
                     WHERE public_id = :pid AND application_id = :app_id
                     LIMIT 1 FOR UPDATE'
                );
                $prevStmt->execute([':pid' => $replacesPublicId, ':app_id' => (int) $appRow['id']]);
                $prevRow = $prevStmt->fetch();
                if (!$prevRow) {
                    throw new RuntimeException('Referenced previous document version not found.', 404);
                }
                $prevDocId = (int) $prevRow['id'];
                $nextVersion = ((int) $prevRow['version_no']) + 1;

                // Preserve prior record; mark superseded as historical
                $pdo->prepare('UPDATE application_documents SET is_current = 0 WHERE id = :id')
                    ->execute([':id' => $prevDocId]);
            }

            $docPublicId = 'doc-' . bin2hex(random_bytes(6));
            $ins = $pdo->prepare(
                "INSERT INTO application_documents (
                    public_id, application_id, doc_type, doc_category, file_name, file_size,
                    verified_status, preview_text, storage_key, mime_type, byte_size,
                    sha256_hash, version_no, is_current, replaces_document_id, uploaded_by_user_id
                 ) VALUES (
                    :public_id, :app_id, :doc_type, :doc_category, :file_name, :file_size,
                    'pending', :preview_text, :storage_key, :mime_type, :byte_size,
                    :sha256_hash, :version_no, 1, :replaces_id, :uploaded_by
                 )"
            );
            $ins->execute([
                ':public_id' => $docPublicId,
                ':app_id' => (int) $appRow['id'],
                ':doc_type' => $cleanDocType,
                ':doc_category' => $catKey,
                ':file_name' => $safeDisplayName,
                ':file_size' => $readableSize,
                ':preview_text' => sprintf('Secure file (%s, %s)', strtoupper($safeExt), $readableSize),
                ':storage_key' => $storageKey,
                ':mime_type' => $detectedMime,
                ':byte_size' => $sizeBytes,
                ':sha256_hash' => $sha256,
                ':version_no' => $nextVersion,
                ':replaces_id' => $prevDocId,
                ':uploaded_by' => $candidateUserId,
            ]);

            AuditLogModel::record(
                $pdo,
                $prevDocId !== null ? 'candidate.document_replaced' : 'candidate.document_uploaded',
                'success',
                $candidateUserId,
                null,
                'student',
                'document',
                $docPublicId,
                [
                    'applicationId' => $appPublicId,
                    'category' => $catKey,
                    'versionNo' => $nextVersion,
                    'mimeType' => $detectedMime,
                    'byteSize' => $sizeBytes,
                ]
            );

            if ($startedTx) {
                $pdo->commit();
            } else {
                $pdo->exec('RELEASE SAVEPOINT sp_doc_upload');
            }

            return self::findByPublicId($pdo, $docPublicId) ?? [];
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            } elseif (!$startedTx && $pdo->inTransaction()) {
                $pdo->exec('ROLLBACK TO SAVEPOINT sp_doc_upload');
            }
            @unlink($destPath);
            throw $e;
        }
    }

    public static function reviewDocument(
        PDO $pdo,
        string $docPublicId,
        string $newStatus,
        string $reason,
        int $reviewerId,
        string $reviewerRole,
        ?int $institutionUnivId = null
    ): array {
        $allowed = ['pending', 'verified', 'accepted', 'rejected', 'reupload_requested'];
        if (!in_array($newStatus, $allowed, true)) {
            throw new RuntimeException('Invalid document review status.', 422);
        }
        $cleanReason = trim($reason);
        if (in_array($newStatus, ['rejected', 'reupload_requested'], true) && mb_strlen($cleanReason, 'UTF-8') < 5) {
            throw new RuntimeException('Please provide a clear reason (at least 5 characters) when rejecting or requesting replacement.', 422);
        }

        $stmt = $pdo->prepare(
            'SELECT d.*, a.public_id AS app_public_id, a.reference_id AS app_ref, a.user_id AS student_user_id,
                    o.university_id AS offering_university_id
             FROM application_documents d
             INNER JOIN applications a ON a.id = d.application_id
             LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
             WHERE d.public_id = :pid
             LIMIT 1'
        );
        $stmt->execute([':pid' => $docPublicId]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('Document not found.', 404);
        }

        if (!in_array($reviewerRole, ['admin'], true)) {
            throw new RuntimeException('Only SkillsPath admissions reviewers can review or modify document statuses.', 403);
        }

        $upd = $pdo->prepare(
            'UPDATE application_documents
             SET verified_status = :status,
                 rejection_reason = :reason,
                 reviewed_by_user_id = :rev_by,
                 reviewed_at = UTC_TIMESTAMP()
             WHERE id = :id'
        );
        $upd->execute([
            ':status' => $newStatus,
            ':reason' => in_array($newStatus, ['rejected', 'reupload_requested'], true) ? mb_substr($cleanReason, 0, 500, 'UTF-8') : null,
            ':rev_by' => $reviewerId,
            ':id' => (int) $row['id'],
        ]);

        if (in_array($newStatus, ['rejected', 'reupload_requested'], true)) {
            NotificationModel::create(
                $pdo,
                (int) $row['student_user_id'],
                "Document Action Required ({$row['app_ref']})",
                "Your document \"{$row['doc_type']}\" was marked {$newStatus}. Reason: {$cleanReason}"
            );
        }

        AuditLogModel::record(
            $pdo,
            'admin.document_verified',
            'success',
            $reviewerId,
            null,
            $reviewerRole,
            'document',
            $docPublicId,
            ['verifiedStatus' => $newStatus, 'hasReason' => $cleanReason !== '']
        );

        return self::findByPublicId($pdo, $docPublicId) ?? [];
    }

    public static function getDownloadableFile(
        PDO $pdo,
        string $docPublicId,
        int $actorUserId,
        string $actorRole,
        ?int $institutionUnivId = null,
        ?string $overrideStorageRoot = null
    ): array {
        $stmt = $pdo->prepare(
            'SELECT d.*, a.public_id AS app_public_id, a.user_id, a.status AS app_status,
                    COALESCE(o.university_id, c.university_id) AS offering_university_id
             FROM application_documents d
             INNER JOIN applications a ON a.id = d.application_id
             LEFT JOIN courses c ON c.id = a.course_id
             LEFT JOIN university_programme_offerings o ON o.id = a.offering_id
             WHERE d.public_id = :pid
             LIMIT 1'
        );
        $stmt->execute([':pid' => $docPublicId]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('Document not found.', 404);
        }

        self::assertApplicationAccess($pdo, [
            'id' => (int) $row['application_id'],
            'user_id' => (int) $row['user_id'],
            'app_status' => (string) $row['app_status'],
            'offering_university_id' => $row['offering_university_id'],
        ], $actorUserId, $actorRole, $institutionUnivId);

        if (empty($row['storage_key'])) {
            throw new RuntimeException('This legacy document entry has preview metadata only and no binary file stored.', 404);
        }

        $root = realpath($overrideStorageRoot ?? self::storageRoot());
        $fullPath = $root ? realpath($root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, (string) $row['storage_key'])) : false;
        if (!$root || !$fullPath || !str_starts_with($fullPath, $root) || !is_file($fullPath)) {
            throw new RuntimeException('Stored document file could not be located.', 404);
        }

        return [
            'path' => $fullPath,
            'fileName' => (string) $row['file_name'],
            'mimeType' => (string) ($row['mime_type'] ?: 'application/octet-stream'),
            'byteSize' => (int) ($row['byte_size'] ?: filesize($fullPath)),
        ];
    }

    public static function findByPublicId(PDO $pdo, string $docPublicId): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT d.*, a.public_id AS app_public_id,
                    rep.public_id AS replaces_public_id,
                    rev.full_name AS reviewed_by_name
             FROM application_documents d
             INNER JOIN applications a ON a.id = d.application_id
             LEFT JOIN application_documents rep ON rep.id = d.replaces_document_id
             LEFT JOIN users rev ON rev.id = d.reviewed_by_user_id
             WHERE d.public_id = :pid
             LIMIT 1'
        );
        $stmt->execute([':pid' => $docPublicId]);
        $row = $stmt->fetch();
        return $row ? self::formatDocument($row) : null;
    }

    private static function assertApplicationAccess(
        PDO $pdo,
        array $appRow,
        int $actorUserId,
        string $actorRole,
        ?int $institutionUnivId
    ): void {
        if ($actorRole === 'student') {
            if ((int) ($appRow['user_id'] ?? 0) !== $actorUserId) {
                throw new RuntimeException('Application document not found.', 404);
            }
            return;
        }
        if ($actorRole === 'institution_admin') {
            if (
                $institutionUnivId === null
                || (int) ($appRow['offering_university_id'] ?? 0) !== $institutionUnivId
                || ($appRow['app_status'] ?? 'draft') === 'draft'
            ) {
                throw new RuntimeException('Application document not found.', 404);
            }
            return;
        }
        if (in_array($actorRole, ['admin'], true)) {
            return;
        }
        throw new RuntimeException('Unauthorized document access.', 403);
    }
}
