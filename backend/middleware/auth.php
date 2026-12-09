<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/env.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../models/UserModel.php';

function getSessionCookieName(): string
{
    return envValue('SESSION_COOKIE_NAME', 'skillsup_session') ?? 'skillsup_session';
}

function getSessionTtlSeconds(): int
{
    return max(900, (int) (envValue('SESSION_TTL_SECONDS', '604800') ?? 604800));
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

function clearSessionCookie(): void
{
    setSessionCookie('', time() - 3600);
}

/**
 * Extracts raw opaque token from HttpOnly session cookie or Authorization Bearer header.
 */
function extractRawSessionToken(): ?string
{
    $cookieName = getSessionCookieName();
    if (!empty($_COOKIE[$cookieName]) && is_string($_COOKIE[$cookieName])) {
        return trim($_COOKIE[$cookieName]);
    }

    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (is_string($authHeader) && preg_match('/^\s*Bearer\s+([A-Za-z0-9._-]+)\s*$/i', $authHeader, $matches)) {
        return trim($matches[1]);
    }

    return null;
}

/**
 * Generates a cryptographically secure session token, stores only its SHA-256 hash in MySQL,
 * and sets an HttpOnly session cookie.
 */
function issueAuthSession(PDO $pdo, int $userId): void
{
    $rawToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $ttl = getSessionTtlSeconds();
    $expiresTs = time() + $ttl;
    $expiresAt = gmdate('Y-m-d H:i:s', $expiresTs);
    $ua = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;
    $ip = getClientIp();

    $stmt = $pdo->prepare(
        'INSERT INTO auth_tokens (user_id, token_hash, user_agent, ip_address, expires_at)
         VALUES (:user_id, :token_hash, :user_agent, :ip_address, :expires_at)'
    );
    $stmt->execute([
        ':user_id' => $userId,
        ':token_hash' => $tokenHash,
        ':user_agent' => $ua,
        ':ip_address' => $ip,
        ':expires_at' => $expiresAt,
    ]);

    setSessionCookie($rawToken, $expiresTs);
}

function getCurrentAuthUser(PDO $pdo): ?array
{
    $rawToken = extractRawSessionToken();
    if ($rawToken === null || $rawToken === '') {
        return null;
    }

    $tokenHash = hash('sha256', $rawToken);
    $stmt = $pdo->prepare(
        'SELECT u.id, u.public_id, u.role, u.full_name, u.email, u.country_code, u.phone,
                u.city, u.highest_qualification, u.institution, u.graduation_year,
                u.percentage_or_gpa, u.work_experience_years, u.status, u.last_login_at,
                u.created_at, u.updated_at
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

    return UserModel::formatPublicUser($row);
}

function requireAuthUser(PDO $pdo): array
{
    $user = getCurrentAuthUser($pdo);
    if ($user === null) {
        jsonError('Authentication required.', 401, ['auth' => 'Please sign in to continue.']);
    }
    return $user;
}

function revokeCurrentSession(PDO $pdo): void
{
    $rawToken = extractRawSessionToken();
    if ($rawToken !== null && $rawToken !== '') {
        $tokenHash = hash('sha256', $rawToken);
        $stmt = $pdo->prepare(
            'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE token_hash = :token_hash AND revoked_at IS NULL'
        );
        $stmt->execute([':token_hash' => $tokenHash]);
    }
    clearSessionCookie();
}
