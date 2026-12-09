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
