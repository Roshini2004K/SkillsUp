<?php

declare(strict_types=1);

require_once __DIR__ . '/response.php';

/**
 * Lightweight fixed-window rate limiter backed by sys_get_temp_dir().
 * Protects public forms and auth endpoints from automated spam or brute-force spikes.
 */
function enforceRateLimit(string $bucket, int $maxRequests = 15, int $windowSeconds = 300): void
{
    $ip = getClientIp();
    $dir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'skillsup_rate_limits';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }

    $key = hash('sha256', $bucket . '|' . $ip);
    $file = $dir . DIRECTORY_SEPARATOR . $key . '.json';
    $now = time();

    $fp = @fopen($file, 'c+');
    if ($fp === false) {
        return; // Fail open cleanly if temp storage is read-only
    }

    if (flock($fp, LOCK_EX)) {
        $raw = stream_get_contents($fp);
        $state = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
        if (!is_array($state) || !isset($state['reset_at']) || $now >= (int) $state['reset_at']) {
            $state = [
                'count' => 1,
                'reset_at' => $now + $windowSeconds,
            ];
        } else {
            $state['count'] = ((int) ($state['count'] ?? 0)) + 1;
        }

        if ($state['count'] > $maxRequests) {
            $retryAfter = max(1, (int) $state['reset_at'] - $now);
            flock($fp, LOCK_UN);
            fclose($fp);
            header('Retry-After: ' . $retryAfter);
            jsonError(
                'Too many requests. Please wait a moment and try again.',
                429,
                ['rateLimit' => 'Please retry after ' . $retryAfter . ' seconds.']
            );
        }

        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($state));
        flock($fp, LOCK_UN);
    }
    fclose($fp);
}

/**
 * Checks whether an IP+email brute-force lockout window is currently active without revealing account existence.
 */
function getIpEmailLockoutSeconds(string $bucket, string $email): int
{
    $ip = getClientIp();
    $dir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'skillsup_rate_limits';
    $key = hash('sha256', 'lock_' . $bucket . '|' . $ip . '|' . strtolower(trim($email)));
    $file = $dir . DIRECTORY_SEPARATOR . $key . '.json';
    if (!is_file($file)) {
        return 0;
    }
    $raw = @file_get_contents($file);
    $state = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
    if (!is_array($state)) {
        return 0;
    }
    $lockedUntil = (int) ($state['locked_until'] ?? 0);
    if ($lockedUntil > time()) {
        return $lockedUntil - time();
    }
    return 0;
}

/**
 * Records a failed login attempt for IP+email and triggers a temporary lockout after maxFailures.
 */
function recordIpEmailFailure(
    string $bucket,
    string $email,
    int $maxFailures = 5,
    int $lockoutSeconds = 900
): int {
    $ip = getClientIp();
    $dir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'skillsup_rate_limits';
    if (!is_dir($dir)) {
        @mkdir($dir, 0700, true);
    }
    $key = hash('sha256', 'lock_' . $bucket . '|' . $ip . '|' . strtolower(trim($email)));
    $file = $dir . DIRECTORY_SEPARATOR . $key . '.json';
    $now = time();
    $lockedRemaining = 0;

    $fp = @fopen($file, 'c+');
    if ($fp === false) {
        return 0;
    }
    if (flock($fp, LOCK_EX)) {
        $raw = stream_get_contents($fp);
        $state = is_string($raw) && $raw !== '' ? json_decode($raw, true) : null;
        if (!is_array($state) || (int) ($state['window_reset_at'] ?? 0) <= $now) {
            $state = [
                'failures' => 1,
                'window_reset_at' => $now + $lockoutSeconds,
                'locked_until' => 0,
            ];
        } else {
            $state['failures'] = ((int) ($state['failures'] ?? 0)) + 1;
        }

        if ($state['failures'] >= $maxFailures) {
            $state['locked_until'] = $now + $lockoutSeconds;
            $lockedRemaining = $lockoutSeconds;
        }

        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($state));
        flock($fp, LOCK_UN);
    }
    fclose($fp);
    return $lockedRemaining;
}

function clearIpEmailFailures(string $bucket, string $email): void
{
    $ip = getClientIp();
    $dir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'skillsup_rate_limits';
    $key = hash('sha256', 'lock_' . $bucket . '|' . $ip . '|' . strtolower(trim($email)));
    $file = $dir . DIRECTORY_SEPARATOR . $key . '.json';
    if (is_file($file)) {
        @unlink($file);
    }
}
