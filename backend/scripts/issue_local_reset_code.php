<?php

declare(strict_types=1);

// Strict CLI-only local-development candidate password reset helper.
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Forbidden: Local reset helper can only be run from the command line.\n";
    exit(1);
}

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

$email = strtolower(cleanString($argv[1] ?? '', 191));
if (!isValidEmailAddress($email)) {
    fwrite(STDERR, "Usage: php backend/scripts/issue_local_reset_code.php <candidate-email>\n");
    exit(2);
}

try {
    $pdo = getDbConnection();
    $user = UserModel::findByEmail($pdo, $email);
    if (!$user) {
        fwrite(STDERR, "Error: No user found for {$email}.\n");
        exit(3);
    }
    if (UserModel::isPrivilegedStaffRole($user['role'] ?? '') || !empty($user['is_super_admin'])) {
        fwrite(STDERR, "Blocked: Privileged staff accounts must use backend/scripts/recover_admin.php.\n");
        exit(4);
    }

    $rawCode = 'SP-' . strtoupper(bin2hex(random_bytes(3)));
    $codeHash = hash('sha256', $rawCode);
    $expiresAt = gmdate('Y-m-d H:i:s', time() + 900);

    $pdo->prepare('UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE user_id = :uid AND used_at IS NULL')
        ->execute([':uid' => (int) $user['id']]);
    $pdo->prepare('INSERT INTO password_resets (user_id, code_hash, expires_at) VALUES (:uid, :ch, :exp)')
        ->execute([':uid' => (int) $user['id'], ':ch' => $codeHash, ':exp' => $expiresAt]);

    AuditLogModel::record(
        $pdo,
        'candidate.local_cli_reset_issued',
        'success',
        (int) $user['id'],
        (string) $user['email'],
        (string) $user['role'],
        'user',
        (string) $user['public_id']
    );

    fwrite(STDOUT, "Local development reset code for {$email}: {$rawCode} (expires in 15 minutes UTC)\n");
    exit(0);
} catch (Throwable $e) {
    fwrite(STDERR, "Error: Unable to issue local reset code.\n");
    exit(1);
}
