<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/phone.php';
require_once $rootDir . '/helpers/mailer.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH');

function buildInstitutionInviteUrl(string $rawInviteToken): string
{
    $appUrl = trim((string) envValue('APP_URL', 'http://localhost:5173'));
    if ($appUrl === '') {
        $appUrl = 'http://localhost:5173';
    }
    return rtrim($appUrl, '/') . '/institution-invite?token=' . rawurlencode($rawInviteToken);
}

function formatInstitutionAdminRow(array $row, ?array $auditDetails = null): array
{
    $assignStatus = (string) ($row['assignment_status'] ?? 'active');
    $userStatus = (string) ($row['user_status'] ?? 'active');
    if ($assignStatus === 'suspended' || $userStatus === 'suspended') {
        $accountStatus = 'suspended';
    } elseif ($userStatus === 'pending_verification') {
        $accountStatus = 'pending';
    } else {
        $accountStatus = 'active';
    }

    $rawInviteStatus = $row['invite_status'] ?? null;
    $inviteExpiresAt = !empty($row['invite_expires_at']) ? (string) $row['invite_expires_at'] : null;
    $effectiveInviteStatus = $rawInviteStatus;
    if ($rawInviteStatus === 'pending' && $inviteExpiresAt !== null && strtotime($inviteExpiresAt . ' UTC') <= time()) {
        $effectiveInviteStatus = 'expired';
    }

    $emailDeliveryStatus = 'none';
    $emailError = null;
    if (!empty($row['invite_public_id'])) {
        if ($auditDetails !== null) {
            if (!empty($auditDetails['emailSent'])) {
                $emailDeliveryStatus = 'sent';
            } elseif (array_key_exists('smtpConfigured', $auditDetails) && !$auditDetails['smtpConfigured']) {
                $emailDeliveryStatus = 'not_configured';
                $emailError = $auditDetails['emailError'] ?? 'SMTP is not configured on the server.';
            } elseif (array_key_exists('emailSent', $auditDetails)) {
                $emailDeliveryStatus = 'failed';
                $emailError = $auditDetails['emailError'] ?? 'SMTP delivery failed.';
            } else {
                $emailDeliveryStatus = 'unknown';
            }
        } else {
            $emailDeliveryStatus = $effectiveInviteStatus === 'accepted' ? 'sent' : 'unknown';
        }
    }

    return [
        'id' => $row['assignment_public_id'],
        'userId' => $row['user_public_id'],
        'fullName' => $row['full_name'],
        'email' => $row['email'],
        'phone' => $row['phone'] ?? '',
        'countryCode' => $row['country_code'] ?? 'IN',
        'title' => $row['title'] ?? 'Institution Administrator',
        'isPrimary' => !empty($row['is_primary']),
        'status' => $assignStatus,
        'userStatus' => $userStatus,
        'accountStatus' => $accountStatus,
        'totpEnabled' => !empty($row['totp_enabled']),
        'universityId' => $row['university_public_id'],
        'universityName' => $row['university_name'],
        'universityIsActive' => !empty($row['university_is_active']),
        'assignedByName' => $row['assigned_by_name'] ?? null,
        'inviteId' => $row['invite_public_id'] ?? null,
        'inviteStatus' => $effectiveInviteStatus,
        'inviteCreatedAt' => !empty($row['invite_created_at'])
            ? gmdate('c', strtotime((string) $row['invite_created_at']) ?: time())
            : null,
        'inviteExpiresAt' => $inviteExpiresAt !== null
            ? gmdate('c', strtotime($inviteExpiresAt . ' UTC') ?: time())
            : null,
        'inviteAcceptedAt' => !empty($row['invite_accepted_at'])
            ? gmdate('c', strtotime((string) $row['invite_accepted_at']) ?: time())
            : null,
        'emailDeliveryStatus' => $emailDeliveryStatus,
        'emailError' => $emailError,
        'messageId' => $auditDetails['messageId'] ?? null,
        'queueId' => $auditDetails['queueId'] ?? null,
        'smtpResponse' => $auditDetails['smtpResponse'] ?? null,
        'lastLoginAt' => !empty($row['last_login_at'])
            ? gmdate('c', strtotime((string) $row['last_login_at']) ?: time())
            : null,
        'createdAt' => gmdate('c', strtotime((string) $row['created_at']) ?: time()),
    ];
}

function fetchLatestInviteAuditMap(PDO $pdo, array $inviteIds): array
{
    $cleanIds = array_values(array_filter(array_unique($inviteIds), static fn($v): bool => is_string($v) && $v !== ''));
    if (empty($cleanIds)) {
        return [];
    }
    $placeholders = implode(',', array_fill(0, count($cleanIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT target_id, details_json
         FROM audit_logs
         WHERE target_type = 'institution_admin_invitation'
           AND target_id IN ({$placeholders})
         ORDER BY id DESC"
    );
    $stmt->execute($cleanIds);
    $map = [];
    foreach ($stmt->fetchAll() as $r) {
        $tid = (string) $r['target_id'];
        if (!isset($map[$tid]) && !empty($r['details_json'])) {
            $decoded = json_decode((string) $r['details_json'], true);
            if (is_array($decoded)) {
                $map[$tid] = $decoded;
            }
        }
    }
    return $map;
}

function fetchInstitutionAdminByAssignmentPublicId(PDO $pdo, string $assignmentPublicId): ?array
{
    $stmt = $pdo->prepare(
        "SELECT iu.public_id AS assignment_public_id, iu.title, iu.is_primary, iu.status AS assignment_status,
                iu.created_at,
                u.public_id AS user_public_id, u.full_name, u.email, u.phone, u.country_code,
                u.status AS user_status, u.totp_enabled, u.last_login_at,
                un.public_id AS university_public_id, un.name AS university_name, un.is_active AS university_is_active,
                ab.full_name AS assigned_by_name,
                iai.public_id AS invite_public_id, iai.status AS invite_status,
                iai.created_at AS invite_created_at, iai.expires_at AS invite_expires_at, iai.accepted_at AS invite_accepted_at
         FROM institution_users iu
         INNER JOIN users u ON u.id = iu.user_id
         INNER JOIN universities un ON un.id = iu.university_id
         LEFT JOIN users ab ON ab.id = iu.assigned_by_user_id
         LEFT JOIN institution_admin_invitations iai ON iai.id = (
             SELECT id FROM institution_admin_invitations
             WHERE user_id = u.id AND university_id = iu.university_id
             ORDER BY id DESC LIMIT 1
         )
         WHERE iu.public_id = :pid
         LIMIT 1"
    );
    $stmt->execute([':pid' => $assignmentPublicId]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    $auditMap = !empty($row['invite_public_id'])
        ? fetchLatestInviteAuditMap($pdo, [(string) $row['invite_public_id']])
        : [];
    $auditDetails = !empty($row['invite_public_id']) ? ($auditMap[(string) $row['invite_public_id']] ?? null) : null;
    return formatInstitutionAdminRow($row, $auditDetails);
}

try {
    $pdo = getDbConnection();
    $superAdmin = requireSuperAdmin($pdo);

    if ($method === 'GET') {
        $universityPid = cleanString($_GET['universityId'] ?? '', 40);
        $params = [];
        $where = '';
        if ($universityPid !== '' && $universityPid !== 'all') {
            $where = 'WHERE un.public_id = :univ_pid';
            $params[':univ_pid'] = $universityPid;
        }

        $stmt = $pdo->prepare(
            "SELECT iu.public_id AS assignment_public_id, iu.title, iu.is_primary, iu.status AS assignment_status,
                    iu.created_at,
                    u.public_id AS user_public_id, u.full_name, u.email, u.phone, u.country_code,
                    u.status AS user_status, u.totp_enabled, u.last_login_at,
                    un.public_id AS university_public_id, un.name AS university_name, un.is_active AS university_is_active,
                    ab.full_name AS assigned_by_name,
                    iai.public_id AS invite_public_id, iai.status AS invite_status,
                    iai.created_at AS invite_created_at, iai.expires_at AS invite_expires_at, iai.accepted_at AS invite_accepted_at
             FROM institution_users iu
             INNER JOIN users u ON u.id = iu.user_id
             INNER JOIN universities un ON un.id = iu.university_id
             LEFT JOIN users ab ON ab.id = iu.assigned_by_user_id
             LEFT JOIN institution_admin_invitations iai ON iai.id = (
                 SELECT id FROM institution_admin_invitations
                 WHERE user_id = u.id AND university_id = iu.university_id
                 ORDER BY id DESC LIMIT 1
             )
             {$where}
             ORDER BY un.name ASC, iu.is_primary DESC, iu.id DESC"
        );
        $stmt->execute($params);
        $rawRows = $stmt->fetchAll();
        $auditMap = fetchLatestInviteAuditMap(
            $pdo,
            array_map(static fn(array $r): string => (string) ($r['invite_public_id'] ?? ''), $rawRows)
        );
        $admins = array_map(
            static fn(array $r): array => formatInstitutionAdminRow(
                $r,
                !empty($r['invite_public_id']) ? ($auditMap[(string) $r['invite_public_id']] ?? null) : null
            ),
            $rawRows
        );

        $univStmt = $pdo->query(
            'SELECT public_id AS id, name, country, is_active AS isActive FROM universities ORDER BY name ASC'
        );
        $universities = array_map(static fn(array $r): array => [
            'id' => $r['id'],
            'name' => $r['name'],
            'country' => $r['country'],
            'isActive' => !empty($r['isActive']),
        ], $univStmt->fetchAll());

        $smtpVal = Mailer::validateConfig();
        jsonSuccess('Institution administrators loaded.', [
            'institutionAdmins' => $admins,
            'universities' => $universities,
            'count' => count($admins),
            'smtpStatus' => [
                'configured' => $smtpVal['configured'],
                'valid' => $smtpVal['valid'],
            ],
        ]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? ($method === 'POST' ? 'create' : 'update'), 40));

    if ($action === 'invite') {
        $fullName = cleanString($input['fullName'] ?? '', 120);
        $email = strtolower(cleanString($input['email'] ?? '', 191));
        $universityPid = cleanString($input['universityId'] ?? '', 40);
        $title = cleanString($input['title'] ?? 'Institution Administrator', 120);
        if ($title === '') {
            $title = 'Institution Administrator';
        }
        $isPrimary = !empty($input['isPrimary']) ? 1 : 0;
        $phone = cleanString($input['phone'] ?? '', 30);
        $countryCode = normalizeCountryCode((string) ($input['countryCode'] ?? 'IN'));
        $normPhone = '';
        if ($phone !== '') {
            $parsedPhone = normalizePhoneNumber($countryCode, $phone);
            if ($parsedPhone === null) {
                $errors['phone'] = 'Please enter a valid mobile number with country code, or leave it blank.';
            } else {
                $normPhone = $parsedPhone;
            }
        }

        $errors = $errors ?? [];
        if (mb_strlen($fullName, 'UTF-8') < 2) {
            $errors['fullName'] = 'Full name must be at least 2 characters.';
        }
        if (!isValidEmailAddress($email)) {
            $errors['email'] = 'Please enter a valid institution administrator email address.';
        }
        if ($universityPid === '') {
            $errors['universityId'] = 'Target university is required.';
        }
        if (!empty($errors)) {
            jsonError('Please review the institution administrator invitation fields.', 422, $errors);
        }

        $uUnivStmt = $pdo->prepare('SELECT id, public_id, name FROM universities WHERE public_id = :pid LIMIT 1');
        $uUnivStmt->execute([':pid' => $universityPid]);
        $univRow = $uUnivStmt->fetch();
        if (!$univRow) {
            jsonError('Selected university not found.', 404);
        }

        $existingUser = UserModel::findByEmail($pdo, $email);
        if ($existingUser !== null) {
            if (($existingUser['role'] ?? '') === 'institution_admin' && ($existingUser['status'] ?? '') === 'pending_verification') {
                jsonError(
                    'An invitation for this email already exists and is pending activation. Use Resend Invitation instead of creating a duplicate.',
                    409,
                    ['email' => 'Pending invitation already exists for this email.']
                );
            }
            jsonError('An account with this email address already exists.', 409, ['email' => 'Email address is already registered.']);
        }
        if ($normPhone !== '' && UserModel::findByNormalizedPhone($pdo, $normPhone) !== null) {
            jsonError('An account with this mobile number already exists.', 409, ['phone' => 'Mobile number is already registered.']);
        }

        $rawInviteToken = bin2hex(random_bytes(24));
        $tokenHash = hash('sha256', $rawInviteToken);
        $invitePid = generatePublicId('inv');
        $expiresAt = gmdate('Y-m-d H:i:s', time() + 48 * 3600);
        $inviteUrl = buildInstitutionInviteUrl($rawInviteToken);

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        }
        try {
            $userPid = 'inst-' . bin2hex(random_bytes(6));
            $assignPid = 'iu-' . bin2hex(random_bytes(6));

            $pdo->prepare(
                "INSERT INTO users (
                    public_id, role, is_super_admin, full_name, email, password_hash,
                    auth_provider, signup_method, country_code, phone, normalized_phone,
                    status, terms_accepted_at
                 ) VALUES (
                    :pid, 'institution_admin', 0, :name, :email, '',
                    'local', 'admin_invite', :cc, :phone, :np,
                    'pending_verification', NULL
                 )"
            )->execute([
                ':pid' => $userPid,
                ':name' => $fullName,
                ':email' => $email,
                ':cc' => $countryCode,
                ':phone' => $phone,
                ':np' => $normPhone !== '' ? $normPhone : null,
            ]);
            $newUserId = (int) $pdo->lastInsertId();

            $pdo->prepare(
                "INSERT INTO institution_users (
                    public_id, user_id, university_id, title, is_primary, status, assigned_by_user_id
                 ) VALUES (
                    :pid, :uid, :univ_id, :title, :is_primary, 'active', :assigned_by
                 )"
            )->execute([
                ':pid' => $assignPid,
                ':uid' => $newUserId,
                ':univ_id' => (int) $univRow['id'],
                ':title' => $title,
                ':is_primary' => $isPrimary,
                ':assigned_by' => (int) $superAdmin['dbId'],
            ]);

            $pdo->prepare(
                "INSERT INTO institution_admin_invitations (
                    public_id, user_id, university_id, invited_by_user_id, email,
                    country_code, phone, normalized_phone, token_hash, expires_at, status
                 ) VALUES (
                    :pid, :uid, :univ_id, :inv_by, :email,
                    :cc, :phone, :np, :thash, :exp, 'pending'
                 )"
            )->execute([
                ':pid' => $invitePid,
                ':uid' => $newUserId,
                ':univ_id' => (int) $univRow['id'],
                ':inv_by' => (int) $superAdmin['dbId'],
                ':email' => $email,
                ':cc' => $countryCode,
                ':phone' => $phone,
                ':np' => $normPhone,
                ':thash' => $tokenHash,
                ':exp' => $expiresAt,
            ]);

            $mailRes = Mailer::sendInstitutionAdminInvite($email, $fullName, (string) $univRow['name'], $inviteUrl, 48);
            unset($rawInviteToken, $inviteUrl);

            AuditLogModel::record(
                $pdo,
                'admin.institution_admin_invited',
                !empty($mailRes['sent']) ? 'success' : 'warning',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'institution_admin_invitation',
                $invitePid,
                [
                    'institutionAdminEmail' => $email,
                    'universityId' => $univRow['public_id'],
                    'universityName' => $univRow['name'],
                    'emailSent' => !empty($mailRes['sent']),
                    'smtpConfigured' => !empty($mailRes['configured']),
                    'emailError' => empty($mailRes['sent']) ? ($mailRes['reason'] ?? null) : null,
                    'messageId' => $mailRes['messageId'] ?? null,
                    'envelopeFrom' => $mailRes['envelopeFrom'] ?? null,
                    'envelopeTo' => $mailRes['envelopeTo'] ?? $email,
                    'smtpResponse' => $mailRes['smtpResponse'] ?? null,
                    'queueId' => $mailRes['queueId'] ?? null,
                ]
            );

            if ($startedTx) {
                $pdo->commit();
            }

            $created = fetchInstitutionAdminByAssignmentPublicId($pdo, $assignPid);
            $inviteMsg = !empty($mailRes['sent'])
                ? "Invitation queued via SMTP for {$fullName} ({$email}) for {$univRow['name']}."
                : (!empty($mailRes['configured'])
                    ? "Institution administrator {$fullName} created (Pending), but SMTP email delivery failed: " . ($mailRes['reason'] ?? 'Check server logs.')
                    : "Institution administrator {$fullName} created (Pending). SMTP is not configured to send the invite email automatically.");
            jsonSuccess(
                $inviteMsg,
                [
                    'institutionAdmin' => $created,
                    'inviteId' => $invitePid,
                    'emailSent' => !empty($mailRes['sent']),
                    'smtpConfigured' => !empty($mailRes['configured']),
                    'emailError' => empty($mailRes['sent']) ? ($mailRes['reason'] ?? null) : null,
                    'delivery' => [
                        'messageId' => $mailRes['messageId'] ?? null,
                        'queueId' => $mailRes['queueId'] ?? null,
                        'smtpResponse' => $mailRes['smtpResponse'] ?? null,
                        'envelopeTo' => $mailRes['envelopeTo'] ?? $email,
                    ],
                ],
                201
            );
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    if ($action === 'resend_invite') {
        $assignmentId = cleanString($input['assignmentId'] ?? ($input['id'] ?? ''), 40);
        if ($assignmentId === '') {
            jsonError('Institution administrator assignment ID is required.', 422);
        }

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        }
        try {
            $stmt = $pdo->prepare(
                'SELECT iu.*, u.id AS uid, u.full_name, u.email, u.phone, u.country_code, u.normalized_phone, u.status AS user_status,
                        un.id AS univ_db_id, un.public_id AS university_public_id, un.name AS university_name
                 FROM institution_users iu
                 INNER JOIN users u ON u.id = iu.user_id
                 INNER JOIN universities un ON un.id = iu.university_id
                 WHERE iu.public_id = :pid
                 LIMIT 1 FOR UPDATE'
            );
            $stmt->execute([':pid' => $assignmentId]);
            $existing = $stmt->fetch();
            if (!$existing) {
                if ($startedTx) {
                    $pdo->rollBack();
                }
                jsonError('Institution administrator assignment not found.', 404);
            }
            if (($existing['status'] ?? '') === 'suspended' || ($existing['user_status'] ?? '') === 'suspended') {
                if ($startedTx) {
                    $pdo->rollBack();
                }
                jsonError('Suspended accounts cannot be re-invited until reactivated.', 409);
            }
            if (($existing['user_status'] ?? '') !== 'pending_verification') {
                if ($startedTx) {
                    $pdo->rollBack();
                }
                jsonError('This institution administrator account is already active.', 409);
            }

            $rawInviteToken = bin2hex(random_bytes(24));
            $tokenHash = hash('sha256', $rawInviteToken);
            $expiresAt = gmdate('Y-m-d H:i:s', time() + 48 * 3600);
            $inviteUrl = buildInstitutionInviteUrl($rawInviteToken);

            // Reuse existing pending/expired invitation record if present to avoid duplicate invitation rows
            $pendingStmt = $pdo->prepare(
                "SELECT id, public_id
                 FROM institution_admin_invitations
                 WHERE user_id = :uid AND status IN ('pending', 'expired')
                 ORDER BY id DESC
                 LIMIT 1 FOR UPDATE"
            );
            $pendingStmt->execute([':uid' => (int) $existing['uid']]);
            $pendingInvite = $pendingStmt->fetch();

            if ($pendingInvite) {
                $invitePid = (string) $pendingInvite['public_id'];
                $pdo->prepare(
                    "UPDATE institution_admin_invitations
                     SET university_id = :univ_id,
                         invited_by_user_id = :inv_by,
                         email = :email,
                         country_code = :cc,
                         phone = :phone,
                         normalized_phone = :np,
                         token_hash = :thash,
                         expires_at = :exp,
                         status = 'pending'
                     WHERE id = :id"
                )->execute([
                    ':univ_id' => (int) $existing['univ_db_id'],
                    ':inv_by' => (int) $superAdmin['dbId'],
                    ':email' => (string) $existing['email'],
                    ':cc' => (string) ($existing['country_code'] ?: 'IN'),
                    ':phone' => (string) ($existing['phone'] ?? ''),
                    ':np' => (string) ($existing['normalized_phone'] ?? ''),
                    ':thash' => $tokenHash,
                    ':exp' => $expiresAt,
                    ':id' => (int) $pendingInvite['id'],
                ]);
            } else {
                $invitePid = generatePublicId('inv');
                $pdo->prepare(
                    "INSERT INTO institution_admin_invitations (
                        public_id, user_id, university_id, invited_by_user_id, email,
                        country_code, phone, normalized_phone, token_hash, expires_at, status
                     ) VALUES (
                        :pid, :uid, :univ_id, :inv_by, :email,
                        :cc, :phone, :np, :thash, :exp, 'pending'
                     )"
                )->execute([
                    ':pid' => $invitePid,
                    ':uid' => (int) $existing['uid'],
                    ':univ_id' => (int) $existing['univ_db_id'],
                    ':inv_by' => (int) $superAdmin['dbId'],
                    ':email' => (string) $existing['email'],
                    ':cc' => (string) ($existing['country_code'] ?: 'IN'),
                    ':phone' => (string) ($existing['phone'] ?? ''),
                    ':np' => (string) ($existing['normalized_phone'] ?? ''),
                    ':thash' => $tokenHash,
                    ':exp' => $expiresAt,
                ]);
            }

            $mailRes = Mailer::sendInstitutionAdminInvite(
                (string) $existing['email'],
                (string) $existing['full_name'],
                (string) $existing['university_name'],
                $inviteUrl,
                48
            );
            unset($rawInviteToken, $inviteUrl);

            AuditLogModel::record(
                $pdo,
                'admin.institution_admin_invite_resent',
                !empty($mailRes['sent']) ? 'success' : 'warning',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'institution_admin_invitation',
                $invitePid,
                [
                    'institutionAdminEmail' => $existing['email'],
                    'universityId' => $existing['university_public_id'],
                    'universityName' => $existing['university_name'],
                    'emailSent' => !empty($mailRes['sent']),
                    'smtpConfigured' => !empty($mailRes['configured']),
                    'emailError' => empty($mailRes['sent']) ? ($mailRes['reason'] ?? null) : null,
                    'messageId' => $mailRes['messageId'] ?? null,
                    'envelopeFrom' => $mailRes['envelopeFrom'] ?? null,
                    'envelopeTo' => $mailRes['envelopeTo'] ?? $existing['email'],
                    'smtpResponse' => $mailRes['smtpResponse'] ?? null,
                    'queueId' => $mailRes['queueId'] ?? null,
                ]
            );

            if ($startedTx) {
                $pdo->commit();
            }

            $updated = fetchInstitutionAdminByAssignmentPublicId($pdo, $assignmentId);
            $resendMsg = !empty($mailRes['sent'])
                ? "New invitation queued via SMTP for {$existing['full_name']} ({$existing['email']})."
                : (!empty($mailRes['configured'])
                    ? "New invitation token generated for {$existing['full_name']}, but SMTP email delivery failed: " . ($mailRes['reason'] ?? 'Check server logs.')
                    : "New invitation generated for {$existing['full_name']}. SMTP is not configured to send the email automatically.");
            jsonSuccess(
                $resendMsg,
                [
                    'institutionAdmin' => $updated,
                    'inviteId' => $invitePid,
                    'emailSent' => !empty($mailRes['sent']),
                    'smtpConfigured' => !empty($mailRes['configured']),
                    'emailError' => empty($mailRes['sent']) ? ($mailRes['reason'] ?? null) : null,
                    'delivery' => [
                        'messageId' => $mailRes['messageId'] ?? null,
                        'queueId' => $mailRes['queueId'] ?? null,
                        'smtpResponse' => $mailRes['smtpResponse'] ?? null,
                        'envelopeTo' => $mailRes['envelopeTo'] ?? $existing['email'],
                    ],
                ]
            );
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    if ($action === 'create') {
        $fullName = cleanString($input['fullName'] ?? '', 120);
        $email = strtolower(cleanString($input['email'] ?? '', 191));
        $password = (string) ($input['password'] ?? '');
        $universityPid = cleanString($input['universityId'] ?? '', 40);
        $title = cleanString($input['title'] ?? 'Institution Administrator', 120);
        if ($title === '') {
            $title = 'Institution Administrator';
        }
        $isPrimary = !empty($input['isPrimary']) ? 1 : 0;
        $phone = cleanString($input['phone'] ?? '', 30);
        $countryCode = strtoupper(cleanString($input['countryCode'] ?? 'IN', 5));
        if ($countryCode === '') {
            $countryCode = 'IN';
        }

        $errors = [];
        if (mb_strlen($fullName, 'UTF-8') < 2) {
            $errors['fullName'] = 'Full name must be at least 2 characters.';
        }
        if (!isValidEmailAddress($email)) {
            $errors['email'] = 'Please enter a valid institution administrator email address.';
        }
        $pwErr = validatePasswordStrength($password);
        if ($pwErr !== null) {
            $errors['password'] = $pwErr;
        }
        if ($universityPid === '') {
            $errors['universityId'] = 'Target university is required.';
        }
        if (!empty($errors)) {
            jsonError('Please review the institution administrator fields.', 422, $errors);
        }

        $uUnivStmt = $pdo->prepare('SELECT id, public_id, name FROM universities WHERE public_id = :pid LIMIT 1');
        $uUnivStmt->execute([':pid' => $universityPid]);
        $univRow = $uUnivStmt->fetch();
        if (!$univRow) {
            jsonError('Selected university not found.', 404);
        }

        $dupStmt = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $dupStmt->execute([':email' => $email]);
        if ($dupStmt->fetch()) {
            jsonError('An account with this email address already exists.', 409, [
                'email' => 'Email address is already registered.',
            ]);
        }

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        }
        try {
            $userPid = 'inst-' . bin2hex(random_bytes(6));
            $assignPid = 'iu-' . bin2hex(random_bytes(6));
            $pwHash = password_hash($password, PASSWORD_DEFAULT);

            $insUser = $pdo->prepare(
                "INSERT INTO users (
                    public_id, role, is_super_admin, full_name, email, password_hash,
                    auth_provider, country_code, phone, status, terms_accepted_at
                 ) VALUES (
                    :public_id, 'institution_admin', 0, :full_name, :email, :password_hash,
                    'local', :country_code, :phone, 'active', UTC_TIMESTAMP()
                 )"
            );
            $insUser->execute([
                ':public_id' => $userPid,
                ':full_name' => $fullName,
                ':email' => $email,
                ':password_hash' => $pwHash,
                ':country_code' => $countryCode,
                ':phone' => $phone,
            ]);
            $newUserId = (int) $pdo->lastInsertId();

            $insLink = $pdo->prepare(
                "INSERT INTO institution_users (
                    public_id, user_id, university_id, title, is_primary, status, assigned_by_user_id
                 ) VALUES (
                    :public_id, :user_id, :university_id, :title, :is_primary, 'active', :assigned_by
                 )"
            );
            $insLink->execute([
                ':public_id' => $assignPid,
                ':user_id' => $newUserId,
                ':university_id' => (int) $univRow['id'],
                ':title' => $title,
                ':is_primary' => $isPrimary,
                ':assigned_by' => (int) $superAdmin['dbId'],
            ]);

            AuditLogModel::record(
                $pdo,
                'admin.institution_admin_created',
                'success',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'institution_user',
                $assignPid,
                [
                    'institutionAdminEmail' => $email,
                    'universityId' => $univRow['public_id'],
                    'universityName' => $univRow['name'],
                    'isPrimary' => (bool) $isPrimary,
                ]
            );

            if ($startedTx) {
                $pdo->commit();
            }

            $created = fetchInstitutionAdminByAssignmentPublicId($pdo, $assignPid);
            jsonSuccess(
                "Institution administrator {$fullName} created and assigned to {$univRow['name']}.",
                ['institutionAdmin' => $created],
                201
            );
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    if (in_array($action, ['update', 'toggle_status', 'reassign'], true)) {
        $assignmentId = cleanString($input['assignmentId'] ?? ($input['id'] ?? ''), 40);
        if ($assignmentId === '') {
            jsonError('Institution administrator assignment ID is required.', 422);
        }

        $startedTx = !$pdo->inTransaction();
        if ($startedTx) {
            $pdo->beginTransaction();
        }
        try {
            $stmt = $pdo->prepare(
                'SELECT iu.*, u.email AS user_email, u.status AS user_status
                 FROM institution_users iu
                 INNER JOIN users u ON u.id = iu.user_id
                 WHERE iu.public_id = :pid
                 LIMIT 1 FOR UPDATE'
            );
            $stmt->execute([':pid' => $assignmentId]);
            $existing = $stmt->fetch();
            if (!$existing) {
                if ($startedTx) {
                    $pdo->rollBack();
                }
                jsonError('Institution administrator assignment not found.', 404);
            }

            $nextUnivId = (int) $existing['university_id'];
            if (!empty($input['universityId'])) {
                $uUnivStmt = $pdo->prepare('SELECT id, public_id FROM universities WHERE public_id = :pid LIMIT 1');
                $uUnivStmt->execute([':pid' => cleanString($input['universityId'], 40)]);
                $univRow = $uUnivStmt->fetch();
                if (!$univRow) {
                    if ($startedTx) {
                        $pdo->rollBack();
                    }
                    jsonError('Target university not found.', 404);
                }
                $nextUnivId = (int) $univRow['id'];
            }

            $nextTitle = array_key_exists('title', $input)
                ? (cleanString($input['title'], 120) ?: 'Institution Administrator')
                : (string) $existing['title'];
            $nextPrimary = array_key_exists('isPrimary', $input)
                ? (!empty($input['isPrimary']) ? 1 : 0)
                : (int) $existing['is_primary'];

            $nextStatus = (string) $existing['status'];
            if ($action === 'toggle_status' && !array_key_exists('status', $input)) {
                $nextStatus = ($existing['status'] === 'active') ? 'suspended' : 'active';
            } elseif (array_key_exists('status', $input)) {
                $candStatus = strtolower(cleanString($input['status'], 20));
                if (!in_array($candStatus, ['active', 'suspended'], true)) {
                    if ($startedTx) {
                        $pdo->rollBack();
                    }
                    jsonError('Status must be active or suspended.', 422);
                }
                $nextStatus = $candStatus;
            }

            $updLink = $pdo->prepare(
                'UPDATE institution_users
                 SET university_id = :univ_id,
                     title = :title,
                     is_primary = :is_primary,
                     status = :status,
                     assigned_by_user_id = :assigned_by
                 WHERE id = :id'
            );
            $updLink->execute([
                ':univ_id' => $nextUnivId,
                ':title' => $nextTitle,
                ':is_primary' => $nextPrimary,
                ':status' => $nextStatus,
                ':assigned_by' => (int) $superAdmin['dbId'],
                ':id' => (int) $existing['id'],
            ]);

            // Sync user account status and revoke active tokens immediately upon suspension
            $nextUserStatus = $nextStatus === 'active'
                ? (($existing['user_status'] ?? '') === 'pending_verification' ? 'pending_verification' : 'active')
                : 'suspended';
            $updUser = $pdo->prepare('UPDATE users SET status = :ustatus WHERE id = :uid');
            $updUser->execute([
                ':ustatus' => $nextUserStatus,
                ':uid' => (int) $existing['user_id'],
            ]);

            if ($nextStatus !== 'active') {
                $revTok = $pdo->prepare(
                    'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE user_id = :uid AND revoked_at IS NULL'
                );
                $revTok->execute([':uid' => (int) $existing['user_id']]);
            }

            AuditLogModel::record(
                $pdo,
                'admin.institution_admin_updated',
                $nextStatus === 'active' ? 'success' : 'warning',
                (int) $superAdmin['dbId'],
                (string) $superAdmin['email'],
                (string) $superAdmin['role'],
                'institution_user',
                $assignmentId,
                [
                    'email' => $existing['user_email'],
                    'status' => $nextStatus,
                    'universityDbId' => $nextUnivId,
                    'title' => $nextTitle,
                ]
            );

            if ($startedTx) {
                $pdo->commit();
            }

            $updated = fetchInstitutionAdminByAssignmentPublicId($pdo, $assignmentId);
            jsonSuccess('Institution administrator assignment updated.', [
                'institutionAdmin' => $updated,
            ]);
        } catch (Throwable $e) {
            if ($startedTx && $pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    jsonError('Unsupported institution administrator action.', 400);
} catch (Throwable $e) {
    error_log('[admin/institution-admins] ' . $e->getMessage());
    jsonError('Institution administrator management service is temporarily unavailable.', 503);
}
