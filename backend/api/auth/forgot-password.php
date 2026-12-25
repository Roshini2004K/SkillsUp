<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/config/env.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/helpers/mailer.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
requireMethod('POST');
enforceRateLimit('auth_forgot_password', 10, 300);

$input = readJsonBody();
$action = strtolower(cleanString($input['action'] ?? 'request', 20));
$email = strtolower(cleanString($input['email'] ?? '', 191));

if (!isValidEmailAddress($email)) {
    jsonError('Please enter a valid email address.', 422, ['email' => 'Valid email address is required.']);
}

try {
    $pdo = getDbConnection();
    $user = UserModel::findByEmail($pdo, $email);
    $isPrivileged = $user && (UserModel::isPrivilegedStaffRole($user['role'] ?? '') || !empty($user['is_super_admin']));

    if ($action === 'request') {
        $genericMsg = 'If an eligible student account exists for that email address, a password reset code has been issued.';
        $genericPayload = [
            'email' => $email,
            'expiresInMinutes' => 15,
        ];

        if (!$user || $isPrivileged) {
            if ($isPrivileged) {
                AuditLogModel::record(
                    $pdo,
                    'admin.public_reset_blocked',
                    'warning',
                    (int) $user['id'],
                    $email,
                    (string) $user['role'],
                    'auth',
                    'forgot_password'
                );
            } else {
                AuditLogModel::record(
                    $pdo,
                    'candidate.password_reset_requested',
                    'warning',
                    null,
                    $email,
                    null,
                    'auth',
                    'unknown_account'
                );
            }
            jsonSuccess($genericMsg, $genericPayload);
        }

        $rawCode = 'SP-' . strtoupper(bin2hex(random_bytes(3)));
        $codeHash = hash('sha256', $rawCode);
        $expiresAt = gmdate('Y-m-d H:i:s', time() + 900);

        $invStmt = $pdo->prepare(
            'UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE user_id = :user_id AND used_at IS NULL'
        );
        $invStmt->execute([':user_id' => (int) $user['id']]);

        $insStmt = $pdo->prepare(
            'INSERT INTO password_resets (user_id, code_hash, expires_at) VALUES (:user_id, :code_hash, :expires_at)'
        );
        $insStmt->execute([
            ':user_id' => (int) $user['id'],
            ':code_hash' => $codeHash,
            ':expires_at' => $expiresAt,
        ]);

        $mailResult = Mailer::sendPasswordResetCode((string) $user['email'], $rawCode, 15);
        unset($rawCode);

        AuditLogModel::record(
            $pdo,
            'candidate.password_reset_requested',
            'success',
            (int) $user['id'],
            (string) $user['email'],
            (string) $user['role'],
            'user',
            (string) $user['public_id'],
            ['smtpConfigured' => $mailResult['configured'], 'emailSent' => $mailResult['sent']]
        );

        $genericPayload['smtpConfigured'] = $mailResult['configured'];
        jsonSuccess($genericMsg, $genericPayload);
    }

    if ($action === 'reset') {
        $code = strtoupper(cleanString($input['code'] ?? '', 40));
        $newPassword = (string) ($input['newPassword'] ?? '');

        $errors = [];
        if ($code === '') {
            $errors['code'] = 'Verification code is required.';
        }
        $pwError = validatePasswordStrength($newPassword);
        if ($pwError !== null) {
            $errors['newPassword'] = $pwError;
        }
        if (!empty($errors)) {
            jsonError('Please review the reset fields.', 422, $errors);
        }

        if (!$user || $isPrivileged) {
            AuditLogModel::record(
                $pdo,
                'candidate.password_reset_failed',
                'failure',
                $user ? (int) $user['id'] : null,
                $email,
                $user ? (string) $user['role'] : null,
                'auth',
                'ineligible_or_missing'
            );
            jsonError('Invalid or expired verification code.', 400, [
                'code' => 'Verification code is invalid or has expired.',
            ]);
        }

        $codeHash = hash('sha256', $code);
        $stmt = $pdo->prepare(
            'SELECT id FROM password_resets
             WHERE user_id = :user_id AND code_hash = :code_hash AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()
             ORDER BY id DESC LIMIT 1'
        );
        $stmt->execute([':user_id' => (int) $user['id'], ':code_hash' => $codeHash]);
        $resetRow = $stmt->fetch();

        if (!$resetRow) {
            AuditLogModel::record(
                $pdo,
                'candidate.password_reset_failed',
                'failure',
                (int) $user['id'],
                (string) $user['email'],
                (string) $user['role'],
                'user',
                (string) $user['public_id']
            );
            jsonError('Invalid or expired verification code.', 400, [
                'code' => 'Verification code is invalid or has expired.',
            ]);
        }

        $pdo->beginTransaction();
        try {
            UserModel::updatePassword($pdo, (int) $user['id'], $newPassword);
            $markStmt = $pdo->prepare(
                'UPDATE password_resets SET used_at = UTC_TIMESTAMP() WHERE user_id = :user_id AND used_at IS NULL'
            );
            $markStmt->execute([':user_id' => (int) $user['id']]);
            // Revoke existing auth sessions on password change
            $revStmt = $pdo->prepare(
                'UPDATE auth_tokens SET revoked_at = UTC_TIMESTAMP() WHERE user_id = :user_id AND revoked_at IS NULL'
            );
            $revStmt->execute([':user_id' => (int) $user['id']]);
            AuditLogModel::record(
                $pdo,
                'candidate.password_reset_completed',
                'success',
                (int) $user['id'],
                (string) $user['email'],
                (string) $user['role'],
                'user',
                (string) $user['public_id']
            );
            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        jsonSuccess('Password updated successfully. You can now sign in with your new password.', [
            'updated' => true,
        ]);
    }

    jsonError('Unsupported password reset action.', 400);
} catch (Throwable $e) {
    error_log('[auth/forgot-password] ' . $e->getMessage());
    jsonError('Password reset service is temporarily unavailable.', 503);
}
