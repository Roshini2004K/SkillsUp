<?php

declare(strict_types=1);

/**
 * Emits a standardized JSON success response and terminates execution.
 */
function jsonSuccess(string $message, $data = null, int $status = 200): void
{
    http_response_code($status);
    echo json_encode([
        'success' => true,
        'message' => $message,
        'data' => $data ?? new stdClass(),
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Emits a standardized JSON error response and terminates execution.
 */
function jsonError(string $message, int $status = 400, array $errors = [], $extraData = null): void
{
    http_response_code($status);
    $payload = [
        'success' => false,
        'message' => $message,
        'errors' => empty($errors) ? new stdClass() : $errors,
    ];
    if ($extraData !== null) {
        $payload['data'] = $extraData;
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Enforces allowed HTTP methods for an endpoint.
 */
function requireMethod(string ...$allowed): string
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (!in_array($method, $allowed, true)) {
        header('Allow: ' . implode(', ', $allowed));
        jsonError('Method not allowed.', 405, ['method' => 'Supported methods: ' . implode(', ', $allowed)]);
    }
    return $method;
}

/**
 * Safely parses JSON request body with size bound.
 */
function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    if (strlen($raw) > 1048576) {
        jsonError('Request payload is too large.', 413);
    }

    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonError('Invalid JSON payload.', 400, ['body' => 'Expected a valid JSON object.']);
    }
    return $decoded;
}

function getClientIp(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    return substr((string) $ip, 0, 45);
}

function generateReferenceId(string $prefix): string
{
    return sprintf('%s-%s-%s', strtoupper($prefix), date('Ymd'), strtoupper(bin2hex(random_bytes(3))));
}
