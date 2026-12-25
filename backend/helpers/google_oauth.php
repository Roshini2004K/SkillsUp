<?php

declare(strict_types=1);

require_once __DIR__ . '/validation.php';

/**
 * Verifies a Google ID Token using Google's official tokeninfo endpoint over TLS
 * and enforces audience, issuer, expiry, and verified email claims.
 */
function verifyGoogleIdToken(string $idToken, string $expectedClientId): array
{
    $url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . rawurlencode($idToken);
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 8,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_HTTPHEADER => ['Accept: application/json'],
    ]);

    $rawBody = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    if ($rawBody === false || $curlErr !== '' || $httpCode !== 200) {
        error_log('[google_oauth] tokeninfo verification failed: http=' . $httpCode . ($curlErr !== '' ? ' curl=' . $curlErr : ''));
        throw new RuntimeException('Google token verification failed.', 401);
    }

    $claims = json_decode((string) $rawBody, true);
    if (!is_array($claims)) {
        throw new RuntimeException('Invalid response from Google verification service.', 401);
    }

    $aud = (string) ($claims['aud'] ?? '');
    $iss = (string) ($claims['iss'] ?? '');
    $exp = (int) ($claims['exp'] ?? 0);
    $sub = trim((string) ($claims['sub'] ?? ''));
    $email = strtolower(trim((string) ($claims['email'] ?? '')));
    $emailVerified = $claims['email_verified'] ?? false;
    $isVerified = ($emailVerified === true || $emailVerified === 'true' || $emailVerified === 1 || $emailVerified === '1');

    if (!hash_equals($expectedClientId, $aud)) {
        throw new RuntimeException('Google token audience mismatch.', 401);
    }

    if (!in_array($iss, ['accounts.google.com', 'https://accounts.google.com'], true)) {
        throw new RuntimeException('Google token issuer is not trusted.', 401);
    }

    if ($exp <= time()) {
        throw new RuntimeException('Google authentication token has expired.', 401);
    }

    if ($sub === '' || !$isVerified || !isValidEmailAddress($email)) {
        throw new RuntimeException('Google account must have a verified email address.', 401);
    }

    return [
        'sub' => $sub,
        'email' => $email,
        'name' => cleanString($claims['name'] ?? ($claims['given_name'] ?? 'SkillsPath Learner'), 160),
    ];
}

function getGoogleSignupTokenSecret(): string
{
    require_once __DIR__ . '/../config/env.php';
    $envKey = trim((string) envValue('APP_ENCRYPTION_KEY', ''));
    if ($envKey !== '') {
        return hash('sha256', 'sp_google_signup|' . $envKey, true);
    }
    $keyFile = dirname(__DIR__) . '/config/.totp_key';
    if (is_file($keyFile) && is_readable($keyFile)) {
        $raw = trim((string) file_get_contents($keyFile));
        if ($raw !== '') {
            return hash('sha256', 'sp_google_signup|' . $raw, true);
        }
    }
    $generated = bin2hex(random_bytes(32));
    @file_put_contents($keyFile, $generated);
    return hash('sha256', 'sp_google_signup|' . $generated, true);
}

/**
 * Issues a short-lived, server-signed token after Google ID token verification
 * so the signup completion step does not fail if the original Google ID token expires
 * while the candidate enters their mobile number.
 */
function createGoogleSignupToken(array $verified, int $ttlSeconds = 900): string
{
    $payload = json_encode([
        'sub' => (string) ($verified['sub'] ?? ''),
        'email' => (string) ($verified['email'] ?? ''),
        'name' => (string) ($verified['name'] ?? 'SkillsPath Learner'),
        'exp' => time() + $ttlSeconds,
    ], JSON_UNESCAPED_SLASHES);
    $encoded = rtrim(strtr(base64_encode((string) $payload), '+/', '-_'), '=');
    $sig = hash_hmac('sha256', $encoded, getGoogleSignupTokenSecret(), true);
    $sigEncoded = rtrim(strtr(base64_encode($sig), '+/', '-_'), '=');
    return $encoded . '.' . $sigEncoded;
}

function verifyGoogleSignupToken(string $token): array
{
    $parts = explode('.', trim($token), 2);
    if (count($parts) !== 2 || $parts[0] === '' || $parts[1] === '') {
        throw new RuntimeException('Invalid Google signup verification token.', 401);
    }
    [$encoded, $sigEncoded] = $parts;
    $expectedSig = hash_hmac('sha256', $encoded, getGoogleSignupTokenSecret(), true);
    $expectedEncoded = rtrim(strtr(base64_encode($expectedSig), '+/', '-_'), '=');
    if (!hash_equals($expectedEncoded, $sigEncoded)) {
        throw new RuntimeException('Google signup verification signature is invalid.', 401);
    }
    $padded = strtr($encoded, '-_', '+/') . str_repeat('=', (4 - strlen($encoded) % 4) % 4);
    $claims = json_decode((string) base64_decode($padded, true), true);
    if (!is_array($claims)) {
        throw new RuntimeException('Invalid Google signup verification payload.', 401);
    }
    $exp = (int) ($claims['exp'] ?? 0);
    $sub = trim((string) ($claims['sub'] ?? ''));
    $email = strtolower(trim((string) ($claims['email'] ?? '')));
    if ($exp <= time()) {
        throw new RuntimeException('Your Google verification session expired. Please sign in with Google again.', 401);
    }
    if ($sub === '' || !isValidEmailAddress($email)) {
        throw new RuntimeException('Invalid Google identity claims.', 401);
    }
    return [
        'sub' => $sub,
        'email' => $email,
        'name' => cleanString($claims['name'] ?? 'SkillsPath Learner', 160),
    ];
}

/**
 * Issues a short-lived, server-signed reauthentication token bound to the current
 * authenticated user and session token ID before Google account linking.
 */
function createGoogleLinkReauthToken(int $userId, int $sessionTokenId, int $ttlSeconds = 300): string
{
    $payload = json_encode([
        'purpose' => 'google_link_reauth',
        'uid' => $userId,
        'tid' => $sessionTokenId,
        'exp' => time() + $ttlSeconds,
    ], JSON_UNESCAPED_SLASHES);
    $encoded = rtrim(strtr(base64_encode((string) $payload), '+/', '-_'), '=');
    $sig = hash_hmac('sha256', $encoded, getGoogleSignupTokenSecret(), true);
    $sigEncoded = rtrim(strtr(base64_encode($sig), '+/', '-_'), '=');
    return $encoded . '.' . $sigEncoded;
}

function verifyGoogleLinkReauthToken(string $token, int $expectedUserId, int $expectedSessionTokenId): bool
{
    $parts = explode('.', trim($token), 2);
    if (count($parts) !== 2 || $parts[0] === '' || $parts[1] === '') {
        return false;
    }
    [$encoded, $sigEncoded] = $parts;
    $expectedSig = hash_hmac('sha256', $encoded, getGoogleSignupTokenSecret(), true);
    $expectedEncoded = rtrim(strtr(base64_encode($expectedSig), '+/', '-_'), '=');
    if (!hash_equals($expectedEncoded, $sigEncoded)) {
        return false;
    }
    $padded = strtr($encoded, '-_', '+/') . str_repeat('=', (4 - strlen($encoded) % 4) % 4);
    $claims = json_decode((string) base64_decode($padded, true), true);
    if (!is_array($claims)) {
        return false;
    }
    if (($claims['purpose'] ?? '') !== 'google_link_reauth') {
        return false;
    }
    if ((int) ($claims['uid'] ?? 0) !== $expectedUserId || (int) ($claims['tid'] ?? 0) !== $expectedSessionTokenId) {
        return false;
    }
    return ((int) ($claims['exp'] ?? 0)) > time();
}
