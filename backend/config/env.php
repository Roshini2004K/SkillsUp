<?php

declare(strict_types=1);

/**
 * Loads environment variables from backend/.env once without external dependencies.
 * Existing process environment variables always take precedence.
 */
function loadBackendEnv(): array
{
    static $cached = null;
    if ($cached !== null) {
        return $cached;
    }

    $cached = [];
    $envPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . '.env';
    if (is_file($envPath) && is_readable($envPath)) {
        $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if (is_array($lines)) {
            foreach ($lines as $line) {
                $trimmed = trim($line);
                if ($trimmed === '' || str_starts_with($trimmed, '#')) {
                    continue;
                }
                $eqPos = strpos($trimmed, '=');
                if ($eqPos === false) {
                    continue;
                }
                $key = trim(substr($trimmed, 0, $eqPos));
                $val = trim(substr($trimmed, $eqPos + 1));
                if (
                    (str_starts_with($val, '"') && str_ends_with($val, '"')) ||
                    (str_starts_with($val, "'") && str_ends_with($val, "'"))
                ) {
                    $val = substr($val, 1, -1);
                }
                if ($key !== '') {
                    $cached[$key] = $val;
                }
            }
        }
    }

    return $cached;
}

function envValue(string $key, ?string $default = null): ?string
{
    $procVal = getenv($key);
    if ($procVal !== false && $procVal !== '') {
        return (string) $procVal;
    }

    if (isset($_ENV[$key]) && $_ENV[$key] !== '') {
        return (string) $_ENV[$key];
    }

    $fileEnv = loadBackendEnv();
    if (array_key_exists($key, $fileEnv)) {
        return $fileEnv[$key];
    }

    return $default;
}

// Suppress public PHP error output in staging/production environments
if (in_array(strtolower((string) envValue('APP_ENV', 'development')), ['staging', 'production'], true)) {
    @ini_set('display_errors', '0');
    @ini_set('display_startup_errors', '0');
    @ini_set('log_errors', '1');
}
