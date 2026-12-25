<?php

declare(strict_types=1);

// Strict CLI-only guard: never allow execution over HTTP.
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Forbidden: Super Admin recovery can only be executed from the server command line.\n";
    exit(1);
}

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/totp.php';
require_once $rootDir . '/models/AuditLogModel.php';

function readRecoverVar(string $key): string
{
    $val = getenv($key);
    if ($val === false && isset($_ENV[$key])) {
        $val = (string) $_ENV[$key];
    }
    return is_string($val) ? trim($val) : '';
}

function promptRecover(string $label, bool $secret = false): string
{
    if (!function_exists('stream_isatty') || !stream_isatty(STDIN)) {
        return '';
    }
    fwrite(STDOUT, $label);
    if ($secret) {
        if (DIRECTORY_SEPARATOR === '\\') {
            $cmd = 'powershell -NoProfile -Command "$s = Read-Host -AsSecureString; [System.Runtime.InteropServices.Marshal]::PtrToStringAuto([System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))"';
            $value = shell_exec($cmd);
            fwrite(STDOUT, PHP_EOL);
            return is_string($value) ? rtrim($value, "\r\n") : '';
        }
        system('stty -echo');
        $value = fgets(STDIN);
        system('stty echo');
        fwrite(STDOUT, PHP_EOL);
        return is_string($value) ? rtrim($value, "\r\n") : '';
    }
    $value = fgets(STDIN);
    return is_string($value) ? trim($value) : '';
}

$interactive = function_exists('stream_isatty') && stream_isatty(STDIN);
$email = strtolower(cleanString(readRecoverVar('SKILLSPATH_RECOVER_EMAIL'), 191));
$action = strtolower(cleanString(readRecoverVar('SKILLSPATH_RECOVER_ACTION'), 40));

if ($email === '' && $interactive) {
    $email = strtolower(cleanString(promptRecover('Super Admin Email to recover: '), 191));
}
if ($action === '' && $interactive) {
    fwrite(STDOUT, "Recovery actions: unlock | reset_password | reset_2fa | regenerate_codes\n");
    $action = strtolower(cleanString(promptRecover('Select action: '), 40));
}

if (!isValidEmailAddress($email) || !in_array($action, ['unlock', 'reset_password', 'reset_2fa', 'regenerate_codes'], true)) {
    fwrite(STDERR, "Error: Provide a valid admin email and action (unlock|reset_password|reset_2fa|regenerate_codes).\n");
    exit(2);
}

try {
    $pdo = getDbConnection();
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        "SELECT id, public_id, role, is_super_admin, email, status
         FROM users
         WHERE LOWER(email) = LOWER(:email) AND role IN ('admin', 'institution_admin')
         LIMIT 1 FOR UPDATE"
    );
    $stmt->execute([':email' => $email]);
    $admin = $stmt->fetch();

    if (!$admin) {
        $pdo->rollBack();
        fwrite(STDERR, "Error: No administrator account matches that email.\n");
        exit(4);
    }

    $adminDbId = (int) $admin['id'];

    if ($action === 'unlock') {
        $upd = $pdo->prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = :id');
        $upd->execute([':id' => $adminDbId]);
        AuditLogModel::record($pdo, 'admin.cli_unlock', 'warning', $adminDbId, $email, 'admin', 'user', $admin['public_id']);
        $pdo->commit();
        fwrite(STDOUT, "SUCCESS: Administrator account unlocked ({$admin['public_id']}).\n");
        exit(0);
    }

    if ($action === 'reset_password') {
        $newPassword = readRecoverVar('SKILLSPATH_RECOVER_PASSWORD');
        if ($newPassword === '' && $interactive) {
            $newPassword = promptRecover('New Strong Password (hidden, min 12 chars): ', true);
            $confirm = promptRecover('Confirm Password (hidden): ', true);
            if (!hash_equals($newPassword, $confirm)) {
                unset($newPassword, $confirm);
                $pdo->rollBack();
                fwrite(STDERR, "Error: Passwords do not match.\n");
                exit(2);
            }
            unset($confirm);
        }
        if (
            strlen($newPassword) < 12 ||
            !preg_match('/[A-Z]/', $newPassword) ||
            !preg_match('/[a-z]/', $newPassword) ||
            !preg_match('/[0-9]/', $newPassword) ||
            !preg_match('/[^A-Za-z0-9]/', $newPassword)
        ) {
            unset($newPassword);
            $pdo->rollBack();
            fwrite(STDERR, "Error: Password must be >=12 chars with uppercase, lowercase, digit, and special character.\n");
            exit(2);
        }
        $hash = password_hash($newPassword, PASSWORD_DEFAULT);
        unset($newPassword);

        $upd = $pdo->prepare(
            'UPDATE users SET password_hash = :hash, failed_login_attempts = 0, locked_until = NULL WHERE id = :id'
        );
        $upd->execute([':hash' => $hash, ':id' => $adminDbId]);
        unset($hash);

        $rev = $pdo->prepare('UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE user_id = :id AND revoked_at IS NULL');
        $rev->execute([':id' => $adminDbId]);

        AuditLogModel::record($pdo, 'admin.cli_password_reset', 'warning', $adminDbId, $email, 'admin', 'user', $admin['public_id']);
        $pdo->commit();
        fwrite(STDOUT, "SUCCESS: Administrator password rotated and active sessions revoked ({$admin['public_id']}).\n");
        exit(0);
    }

    if ($action === 'reset_2fa') {
        $upd = $pdo->prepare(
            'UPDATE users SET totp_secret_enc = NULL, totp_enabled = 0, totp_verified_at = NULL WHERE id = :id'
        );
        $upd->execute([':id' => $adminDbId]);

        $delRec = $pdo->prepare('DELETE FROM admin_recovery_codes WHERE user_id = :id');
        $delRec->execute([':id' => $adminDbId]);

        $delChal = $pdo->prepare('DELETE FROM admin_2fa_challenges WHERE user_id = :id');
        $delChal->execute([':id' => $adminDbId]);

        $rev = $pdo->prepare('UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE user_id = :id AND revoked_at IS NULL');
        $rev->execute([':id' => $adminDbId]);

        AuditLogModel::record($pdo, 'admin.cli_2fa_reset', 'warning', $adminDbId, $email, 'admin', 'user', $admin['public_id']);
        $pdo->commit();
        fwrite(STDOUT, "SUCCESS: TOTP 2FA reset ({$admin['public_id']}). Sign in at /admin/login to enroll a new authenticator.\n");
        exit(0);
    }

    if ($action === 'regenerate_codes') {
        $codes = TotpHelper::generateRecoveryCodes(8);
        $delRec = $pdo->prepare('DELETE FROM admin_recovery_codes WHERE user_id = :id');
        $delRec->execute([':id' => $adminDbId]);

        $ins = $pdo->prepare('INSERT INTO admin_recovery_codes (user_id, code_hash) VALUES (:uid, :hash)');
        foreach ($codes['hashes'] as $h) {
            $ins->execute([':uid' => $adminDbId, ':hash' => $h]);
        }
        AuditLogModel::record($pdo, 'admin.cli_recovery_codes_regenerated', 'warning', $adminDbId, $email, 'admin', 'user', $admin['public_id']);
        $pdo->commit();
        fwrite(STDOUT, "SUCCESS: Generated 8 new one-time recovery codes (store offline):\n");
        foreach ($codes['plain'] as $c) {
            fwrite(STDOUT, "  - {$c}\n");
        }
        exit(0);
    }
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    fwrite(STDERR, "Error: Recovery command failed due to a database or runtime error.\n");
    exit(1);
}
