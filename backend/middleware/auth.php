<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../models/UserModel.php';
require_once __DIR__ . '/../models/AuditLogModel.php';

function getSessionCookieName(): string
{
    return envValue('SESSION_COOKIE_NAME', 'skillsup_session') ?? 'skillsup_session';
}

function getCsrfCookieName(): string
{
    return envValue('CSRF_COOKIE_NAME', 'skillsup_csrf') ?? 'skillsup_csrf';
}

function getSessionTtlSeconds(): int
{
    return max(900, (int) (envValue('SESSION_TTL_SECONDS', '604800') ?? 604800));
}

function getAdminSessionTtlSeconds(): int
{
    return max(900, (int) (envValue('ADMIN_SESSION_TTL_SECONDS', '28800') ?? 28800));
}

function getAdminIdleTtlSeconds(): int
{
    return max(300, (int) (envValue('ADMIN_IDLE_TTL_SECONDS', '3600') ?? 3600));
}

function shouldUseSecureCookie(): bool
{
    $explicit = strtolower((string) envValue('SESSION_COOKIE_SECURE', 'false'));
    if ($explicit === 'true' || $explicit === '1') {
        return true;
    }
    $https = $_SERVER['HTTPS'] ?? '';
    return $https !== '' && strtolower((string) $https) !== 'off';
}

function setSessionCookie(string $rawToken, int $expiresTimestamp): void
{
    setcookie(getSessionCookieName(), $rawToken, [
        'expires' => $expiresTimestamp,
        'path' => '/',
        'domain' => '',
        'secure' => shouldUseSecureCookie(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function setCsrfCookie(string $csrfToken, int $expiresTimestamp): void
{
    setcookie(getCsrfCookieName(), $csrfToken, [
        'expires' => $expiresTimestamp,
        'path' => '/',
        'domain' => '',
        'secure' => shouldUseSecureCookie(),
        'httponly' => false,
        'samesite' => 'Lax',
    ]);
}

function clearSessionCookie(): void
{
    setSessionCookie('', time() - 3600);
    setCsrfCookie('', time() - 3600);
}

/**
 * Extracts raw opaque token from HttpOnly session cookie or Authorization Bearer header.
 * Returns [$rawToken, $viaCookie].
 */
function extractRawSessionSource(): array
{
    $cookieName = getSessionCookieName();
    if (!empty($_COOKIE[$cookieName]) && is_string($_COOKIE[$cookieName])) {
        return [trim($_COOKIE[$cookieName]), true];
    }

    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (is_string($authHeader) && preg_match('/^\s*Bearer\s+([A-Za-z0-9._-]+)\s*$/i', $authHeader, $matches)) {
        return [trim($matches[1]), false];
    }

    return [null, false];
}

function extractRawSessionToken(): ?string
{
    [$token] = extractRawSessionSource();
    return $token;
}

/**
 * Generates a cryptographically secure session token (revoking any previous cookie token for
 * session ID regeneration), stores its SHA-256 hash + CSRF token hash in MySQL, and sets
 * HttpOnly session + SameSite CSRF cookies. Returns the raw CSRF token.
 */
function issueAuthSession(
    PDO $pdo,
    int $userId,
    bool $mfaVerified = false,
    bool $isAdminSession = false,
    bool $rememberMe = true
): string {
    // Regenerate session ID by revoking any existing session token presented by the client
    $existingToken = extractRawSessionToken();
    if ($existingToken !== null && $existingToken !== '') {
        $existingHash = hash('sha256', $existingToken);
        $rev = $pdo->prepare(
            'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE token_hash = :hash AND revoked_at IS NULL'
        );
        $rev->execute([':hash' => $existingHash]);
    }

    $rawToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $csrfToken = bin2hex(random_bytes(32));
    $csrfTokenHash = hash('sha256', $csrfToken);

    $ttl = $isAdminSession
        ? getAdminSessionTtlSeconds()
        : ($rememberMe ? getSessionTtlSeconds() : 43200);
    $expiresTs = time() + $ttl;
    $cookieExp = ($isAdminSession || !$rememberMe) ? 0 : $expiresTs;
    $expiresAt = gmdate('Y-m-d H:i:s', $expiresTs);
    $ua = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;
    $ip = getClientIp();

    $stmt = $pdo->prepare(
        'INSERT INTO auth_tokens (
            user_id, token_hash, csrf_token_hash, mfa_verified, user_agent, ip_address, expires_at, last_activity_at
         ) VALUES (
            :user_id, :token_hash, :csrf_token_hash, :mfa_verified, :user_agent, :ip_address, :expires_at, UTC_TIMESTAMP()
         )'
    );
    $stmt->execute([
        ':user_id' => $userId,
        ':token_hash' => $tokenHash,
        ':csrf_token_hash' => $csrfTokenHash,
        ':mfa_verified' => $mfaVerified ? 1 : 0,
        ':user_agent' => $ua,
        ':ip_address' => $ip,
        ':expires_at' => $expiresAt,
    ]);

    setSessionCookie($rawToken, $cookieExp);
    setCsrfCookie($csrfToken, $cookieExp);

    return $csrfToken;
}

/**
 * Checks whether the current IP/User-Agent differs from previous sessions for this user.
 * Logs an audit event, creates a security notification, and sends an email alert when SMTP is configured.
 */
function recordDeviceLoginAndAlert(PDO $pdo, array $userRow): void
{
    $userId = (int) ($userRow['id'] ?? 0);
    if ($userId <= 0) {
        return;
    }
    $ip = getClientIp();
    $ua = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : '';

    try {
        $prevStmt = $pdo->prepare(
            'SELECT COUNT(*) FROM auth_tokens WHERE user_id = :uid AND ip_address = :ip AND COALESCE(user_agent, \'\') = :ua'
        );
        $prevStmt->execute([':uid' => $userId, ':ip' => $ip, ':ua' => $ua]);
        $seenBefore = (int) $prevStmt->fetchColumn() > 0;

        $anyStmt = $pdo->prepare('SELECT COUNT(*) FROM auth_tokens WHERE user_id = :uid');
        $anyStmt->execute([':uid' => $userId]);
        $hasPriorSessions = (int) $anyStmt->fetchColumn() > 0;

        $pdo->prepare('UPDATE users SET last_login_ip = :ip, last_login_user_agent = :ua WHERE id = :uid')
            ->execute([':ip' => $ip, ':ua' => $ua !== '' ? $ua : null, ':uid' => $userId]);

        if ($hasPriorSessions && !$seenBefore) {
            AuditLogModel::record(
                $pdo,
                'auth.new_device_login',
                'info',
                $userId,
                (string) ($userRow['email'] ?? ''),
                (string) ($userRow['role'] ?? ''),
                'auth',
                $ip
            );
            $notifPid = 'ntf-' . bin2hex(random_bytes(6));
            $pdo->prepare(
                "INSERT INTO notifications (public_id, user_id, title, message, type, is_read)
                 VALUES (:pid, :uid, :title, :msg, 'security', 0)"
            )->execute([
                ':pid' => $notifPid,
                ':uid' => $userId,
                ':title' => 'New device sign-in detected',
                ':msg' => "A new sign-in was recorded from IP {$ip}. If this wasn't you, change your password and revoke other sessions in Account Security.",
            ]);
            if (class_exists('Mailer') || file_exists(__DIR__ . '/../helpers/mailer.php')) {
                require_once __DIR__ . '/../helpers/mailer.php';
                Mailer::sendNewDeviceLoginAlert(
                    (string) ($userRow['email'] ?? ''),
                    (string) ($userRow['full_name'] ?? 'Learner'),
                    $ip,
                    $ua !== '' ? $ua : 'Unknown browser',
                    gmdate('Y-m-d H:i:s')
                );
            }
        }
    } catch (Throwable $e) {
        // Non-fatal security telemetry
    }
}

/**
 * Resolves the authenticated session row + formatted public user, enforcing expiration,
 * idle timeout (for admin/advisor sessions), and optional CSRF verification.
 */
function resolveAuthSessionContext(PDO $pdo, bool $enforceCsrfForWrites = true): ?array
{
    [$rawToken, $viaCookie] = extractRawSessionSource();
    if ($rawToken === null || $rawToken === '') {
        return null;
    }

    $tokenHash = hash('sha256', $rawToken);
    $stmt = $pdo->prepare(
        'SELECT t.id AS token_id, t.csrf_token_hash, t.mfa_verified, t.expires_at, t.last_activity_at,
                u.id, u.public_id, u.role, u.is_super_admin, u.totp_enabled, u.totp_verified_at,
                u.full_name, u.email, u.email_verified_at, u.google_sub, (u.password_hash <> \'\') AS has_password,
                u.passwordless_enabled, u.auth_provider, u.signup_method,
                u.country_code, u.phone, u.mobile_verified_at, u.normalized_phone,
                u.city, u.highest_qualification, u.institution, u.graduation_year,
                u.percentage_or_gpa, u.work_experience_years, u.date_of_birth, u.gender, u.address_line, u.state_region,
                u.postal_code, u.field_of_study, u.employment_status, u.status, u.terms_accepted_at,
                u.last_login_at, u.locked_until, u.created_at, u.updated_at
         FROM auth_tokens t
         INNER JOIN users u ON u.id = t.user_id
         WHERE t.token_hash = :token_hash
           AND t.revoked_at IS NULL
           AND t.expires_at > UTC_TIMESTAMP()
         LIMIT 1'
    );
    $stmt->execute([':token_hash' => $tokenHash]);
    $row = $stmt->fetch();

    if (!$row || ($row['status'] ?? '') !== 'active') {
        return null;
    }

    $instAssignment = null;
    $isPrivilegedStaff = in_array($row['role'] ?? '', ['admin', 'institution_admin'], true);
    if ($isPrivilegedStaff) {
        if ((int) ($row['totp_enabled'] ?? 0) !== 1 || (int) ($row['mfa_verified'] ?? 0) !== 1) {
            return null;
        }

        if (($row['role'] ?? '') === 'institution_admin') {
            $instAssignment = UserModel::getActiveInstitutionAssignment($pdo, (int) $row['id']);
            if ($instAssignment === null) {
                return null;
            }
        }

        if (!empty($row['last_activity_at'])) {
            $lastActTs = strtotime((string) $row['last_activity_at'] . ' UTC');
            if ($lastActTs !== false && (time() - $lastActTs) > getAdminIdleTtlSeconds()) {
                $rev = $pdo->prepare('UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE id = :id');
                $rev->execute([':id' => (int) $row['token_id']]);
                clearSessionCookie();
                return null;
            }
        }
    }

    // Lazily ensure CSRF token exists on legacy sessions
    $csrfHash = (string) ($row['csrf_token_hash'] ?? '');
    $issuedCsrfPlain = null;
    if ($csrfHash === '') {
        $issuedCsrfPlain = bin2hex(random_bytes(32));
        $csrfHash = hash('sha256', $issuedCsrfPlain);
        $updCsrf = $pdo->prepare('UPDATE auth_tokens SET csrf_token_hash = :ch WHERE id = :id');
        $updCsrf->execute([':ch' => $csrfHash, ':id' => (int) $row['token_id']]);
        if ($viaCookie) {
            $expTs = strtotime((string) $row['expires_at'] . ' UTC') ?: (time() + getSessionTtlSeconds());
            setCsrfCookie($issuedCsrfPlain, $expTs);
        }
    }

    // Enforce CSRF token for cookie-authenticated state-changing requests
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if ($enforceCsrfForWrites && $viaCookie && in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        $headerToken = trim((string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? ''));
        if ($headerToken === '' || $csrfHash === '' || !hash_equals($csrfHash, hash('sha256', $headerToken))) {
            jsonError('Security validation failed (invalid or missing CSRF token). Please refresh and retry.', 403, [
                'csrf' => 'CSRF token validation failed.',
            ]);
        }
    }

    // Touch last_activity_at for active sessions
    $touchStmt = $pdo->prepare('UPDATE auth_tokens SET last_activity_at = UTC_TIMESTAMP() WHERE id = :id');
    $touchStmt->execute([':id' => (int) $row['token_id']]);

    $publicUser = UserModel::formatPublicUser($row);
    if ($instAssignment !== null) {
        $publicUser['assignedInstitution'] = $instAssignment;
    }

    return [
        'tokenId' => (int) $row['token_id'],
        'mfaVerified' => ((int) ($row['mfa_verified'] ?? 0)) === 1,
        'viaCookie' => $viaCookie,
        'csrfToken' => $issuedCsrfPlain,
        'user' => $publicUser,
    ];
}

function getCurrentAuthUser(PDO $pdo): ?array
{
    $ctx = resolveAuthSessionContext($pdo, false);
    return $ctx ? $ctx['user'] : null;
}

function requireAuthUser(PDO $pdo): array
{
    $ctx = resolveAuthSessionContext($pdo, true);
    if ($ctx === null) {
        jsonError('Authentication required.', 401, ['auth' => 'Please sign in to continue.']);
    }
    return $ctx['user'];
}

function requireRole(PDO $pdo, array $allowedRoles): array
{
    $ctx = resolveAuthSessionContext($pdo, true);
    if ($ctx === null) {
        jsonError('Authentication required.', 401, ['auth' => 'Please sign in to continue.']);
    }
    $user = $ctx['user'];
    if (!in_array($user['role'] ?? '', $allowedRoles, true)) {
        AuditLogModel::record(
            $pdo,
            'auth.forbidden_access',
            'warning',
            (int) $user['dbId'],
            (string) $user['email'],
            (string) $user['role'],
            'endpoint',
            (string) ($_SERVER['SCRIPT_NAME'] ?? ''),
            ['requiredRoles' => $allowedRoles]
        );
        jsonError('Forbidden. Insufficient permissions for this action.', 403, [
            'role' => 'Required role: ' . implode(', ', $allowedRoles),
        ]);
    }
    if (in_array($user['role'] ?? '', ['admin', 'institution_admin'], true) && (!$ctx['mfaVerified'] || empty($user['totpEnabled']))) {
        jsonError('Two-factor authentication is required for staff portal access.', 401, [
            'mfa' => 'Please sign in via the Administrator Portal with 2FA.',
        ]);
    }
    return $user;
}

function requireInstitutionAdmin(PDO $pdo): array
{
    $user = requireRole($pdo, ['institution_admin']);
    $assignment = UserModel::getActiveInstitutionAssignment($pdo, (int) $user['dbId']);
    if ($assignment === null) {
        AuditLogModel::record(
            $pdo,
            'institution.unassigned_access_blocked',
            'warning',
            (int) $user['dbId'],
            (string) $user['email'],
            (string) $user['role'],
            'endpoint',
            (string) ($_SERVER['SCRIPT_NAME'] ?? '')
        );
        jsonError('Forbidden. This account has no active institution assignment.', 403, [
            'institution' => 'No active university assignment found.',
        ]);
    }
    $user['assignedInstitution'] = $assignment;
    $user['institutionDbId'] = (int) $assignment['universityDbId'];
    return $user;
}

function requireSuperAdmin(PDO $pdo): array
{
    $user = requireRole($pdo, ['admin']);
    if (empty($user['isSuperAdmin'])) {
        AuditLogModel::record(
            $pdo,
            'admin.unauthorized_super_action',
            'warning',
            (int) $user['dbId'],
            (string) $user['email'],
            (string) $user['role'],
            'endpoint',
            (string) ($_SERVER['SCRIPT_NAME'] ?? '')
        );
        jsonError('Forbidden. Super Admin privileges are required for this action.', 403, [
            'role' => 'Super Admin privileges required.',
        ]);
    }
    return $user;
}

function revokeCurrentSession(PDO $pdo): ?array
{
    $rawToken = extractRawSessionToken();
    $user = null;
    if ($rawToken !== null && $rawToken !== '') {
        $tokenHash = hash('sha256', $rawToken);
        $infoStmt = $pdo->prepare(
            'SELECT u.id, u.email, u.role
             FROM auth_tokens t
             INNER JOIN users u ON u.id = t.user_id
             WHERE t.token_hash = :token_hash AND t.revoked_at IS NULL
             LIMIT 1'
        );
        $infoStmt->execute([':token_hash' => $tokenHash]);
        $user = $infoStmt->fetch() ?: null;

        $stmt = $pdo->prepare(
            'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE token_hash = :token_hash AND revoked_at IS NULL'
        );
        $stmt->execute([':token_hash' => $tokenHash]);
    }
    clearSessionCookie();
    return $user;
}
