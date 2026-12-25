<?php

declare(strict_types=1);

require_once __DIR__ . '/../helpers/mailer.php';
require_once __DIR__ . '/../helpers/sms.php';
require_once __DIR__ . '/../helpers/validation.php';

class VerificationModel
{
    public const CODE_TTL_MINUTES = 10;
    public const RESEND_COOLDOWN_SECONDS = 60;
    public const MAX_RESENDS_PER_WINDOW = 5;
    public const MAX_ATTEMPTS = 5;

    /**
     * Generates a 6-digit OTP, stores its SHA-256 hash in contact_verifications,
     * and dispatches it via SMTP (email) or SmsProvider (sms).
     * Never returns the raw OTP to callers intended for HTTP responses.
     */
    public static function issueCode(PDO $pdo, array $opts): array
    {
        $channel = $opts['channel'] ?? 'email';
        $purpose = $opts['purpose'] ?? 'signup_email';
        $targetValue = trim((string) ($opts['targetValue'] ?? ''));
        $recipientName = trim((string) ($opts['recipientName'] ?? 'Learner'));
        $userId = isset($opts['userId']) ? (int) $opts['userId'] : null;
        $ipAddress = trim((string) ($opts['ipAddress'] ?? ''));
        $purposeLabel = trim((string) ($opts['purposeLabel'] ?? 'verification'));

        if ($targetValue === '' || !in_array($channel, ['email', 'sms'], true)) {
            return [
                'ok' => false,
                'code' => 'INVALID_TARGET',
                'message' => 'A valid verification target is required.',
                'cooldownRemaining' => 0,
            ];
        }

        // Check cooldown and 15-minute resend cap (only count codes that were actually sent)
        $recentStmt = $pdo->prepare(
            "SELECT id, created_at,
                    TIMESTAMPDIFF(SECOND, created_at, UTC_TIMESTAMP()) AS elapsed_sec
             FROM contact_verifications
             WHERE target_value = :target
               AND purpose = :purpose
               AND channel = :channel
               AND provider_status = 'sent'
               AND created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 MINUTE)
             ORDER BY id DESC"
        );
        $recentStmt->execute([
            ':target' => $targetValue,
            ':purpose' => $purpose,
            ':channel' => $channel,
        ]);
        $recentRows = $recentStmt->fetchAll();

        if (!empty($recentRows)) {
            $latestElapsed = (int) ($recentRows[0]['elapsed_sec'] ?? 999);
            if ($latestElapsed < self::RESEND_COOLDOWN_SECONDS) {
                $wait = self::RESEND_COOLDOWN_SECONDS - $latestElapsed;
                return [
                    'ok' => false,
                    'code' => 'COOLDOWN_ACTIVE',
                    'message' => "Please wait {$wait} seconds before requesting another verification code.",
                    'cooldownRemaining' => $wait,
                ];
            }
            if (count($recentRows) >= self::MAX_RESENDS_PER_WINDOW) {
                return [
                    'ok' => false,
                    'code' => 'RESEND_LIMIT',
                    'message' => 'Too many verification code requests. Please wait 15 minutes before trying again.',
                    'cooldownRemaining' => 300,
                ];
            }
        }

        $rawCode = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $codeHash = hash('sha256', $rawCode);
        $publicId = generatePublicId('ver');
        $expiresAt = gmdate('Y-m-d H:i:s', time() + (self::CODE_TTL_MINUTES * 60));
        $resendCount = count($recentRows) + 1;

        if ($channel === 'email') {
            $mailResult = Mailer::sendEmailVerificationCode(
                $targetValue,
                $recipientName,
                $rawCode,
                $purposeLabel,
                self::CODE_TTL_MINUTES
            );
            $providerName = 'smtp';
            $providerStatus = !empty($mailResult['sent'])
                ? 'sent'
                : (empty($mailResult['configured']) ? 'not_configured' : 'failed');
            $providerMsgId = null;
            $providerError = !empty($mailResult['sent']) ? null : (string) ($mailResult['reason'] ?? 'Email delivery failed.');
            $sent = !empty($mailResult['sent']);
            $configured = !empty($mailResult['configured']);
        } else {
            $smsResult = SmsProvider::sendOtp(
                $targetValue,
                $rawCode,
                $purposeLabel,
                self::CODE_TTL_MINUTES
            );
            $providerName = (string) ($smsResult['provider'] ?? 'none');
            $providerStatus = (string) ($smsResult['status'] ?? 'not_configured');
            $providerMsgId = $smsResult['messageId'] ?? null;
            $providerError = $smsResult['error'] ?? null;
            $sent = !empty($smsResult['sent']);
            $configured = $providerStatus !== 'not_configured';
        }

        unset($rawCode);

        // Only invalidate previous unconsumed codes if the new code was actually delivered.
        if ($sent) {
            $invStmt = $pdo->prepare(
                "UPDATE contact_verifications
                 SET consumed_at = UTC_TIMESTAMP()
                 WHERE target_value = :target
                   AND purpose = :purpose
                   AND channel = :channel
                   AND consumed_at IS NULL"
            );
            $invStmt->execute([
                ':target' => $targetValue,
                ':purpose' => $purpose,
                ':channel' => $channel,
            ]);
        }

        $insStmt = $pdo->prepare(
            "INSERT INTO contact_verifications (
                public_id, user_id, channel, purpose, target_value, code_hash,
                attempts, max_attempts, resend_count,
                provider_name, provider_status, provider_message_id, provider_error,
                expires_at, consumed_at, ip_address
             ) VALUES (
                :pid, :uid, :channel, :purpose, :target, :hash,
                0, :max_att, :resend_cnt,
                :pname, :pstatus, :pmid, :perr,
                :exp, :consumed, :ip
             )"
        );
        $insStmt->execute([
            ':pid' => $publicId,
            ':uid' => $userId,
            ':channel' => $channel,
            ':purpose' => $purpose,
            ':target' => $targetValue,
            ':hash' => $codeHash,
            ':max_att' => self::MAX_ATTEMPTS,
            ':resend_cnt' => $resendCount,
            ':pname' => $providerName,
            ':pstatus' => $providerStatus,
            ':pmid' => $providerMsgId,
            ':perr' => $providerError !== null ? substr($providerError, 0, 255) : null,
            ':exp' => $expiresAt,
            ':consumed' => $sent ? null : gmdate('Y-m-d H:i:s'),
            ':ip' => $ipAddress !== '' ? $ipAddress : null,
        ]);

        if (!$sent) {
            $failCode = $configured ? 'DELIVERY_FAILED' : 'PROVIDER_NOT_CONFIGURED';
            $failMessage = $configured
                ? ($channel === 'email'
                    ? 'Unable to send verification email right now. Please try again.'
                    : 'Unable to send SMS verification code right now. Please try again.')
                : ($channel === 'email'
                    ? 'Email delivery is not configured on the server (SMTP_HOST missing).'
                    : 'SMS delivery is not configured on the server (SMS_PROVIDER missing).');

            return [
                'ok' => false,
                'code' => $failCode,
                'message' => $failMessage,
                'verificationId' => $publicId,
                'channel' => $channel,
                'sent' => false,
                'configured' => $configured,
                'provider' => $providerName,
                'providerStatus' => $providerStatus,
                'providerError' => $providerError,
                'cooldownRemaining' => 0,
            ];
        }

        return [
            'ok' => true,
            'verificationId' => $publicId,
            'channel' => $channel,
            'sent' => true,
            'configured' => true,
            'provider' => $providerName,
            'providerStatus' => $providerStatus,
            'providerError' => null,
            'expiresInSeconds' => self::CODE_TTL_MINUTES * 60,
            'cooldownSeconds' => self::RESEND_COOLDOWN_SECONDS,
            'resendCount' => $resendCount,
        ];
    }

    /**
     * Verifies a 6-digit OTP against the latest unconsumed record.
     */
    public static function verifyCode(PDO $pdo, string $channel, string $purpose, string $targetValue, string $rawCode): array
    {
        $cleanCode = preg_replace('/\D+/', '', trim($rawCode)) ?? '';
        if (strlen($cleanCode) !== 6) {
            return [
                'ok' => false,
                'code' => 'INVALID_FORMAT',
                'message' => 'Please enter the 6-digit verification code.',
            ];
        }

        $stmt = $pdo->prepare(
            "SELECT id, public_id, code_hash, attempts, max_attempts, expires_at
             FROM contact_verifications
             WHERE target_value = :target
               AND purpose = :purpose
               AND channel = :channel
               AND consumed_at IS NULL
             ORDER BY id DESC
             LIMIT 1"
        );
        $stmt->execute([
            ':target' => $targetValue,
            ':purpose' => $purpose,
            ':channel' => $channel,
        ]);
        $row = $stmt->fetch();

        if (!$row) {
            return [
                'ok' => false,
                'code' => 'CODE_NOT_FOUND',
                'message' => 'No active verification code was found. Please request a new code.',
            ];
        }

        $expTs = strtotime((string) $row['expires_at'] . ' UTC');
        if ($expTs === false || $expTs <= time()) {
            $pdo->prepare('UPDATE contact_verifications SET consumed_at = UTC_TIMESTAMP() WHERE id = :id')
                ->execute([':id' => (int) $row['id']]);
            return [
                'ok' => false,
                'code' => 'CODE_EXPIRED',
                'message' => 'OTP has expired. Request a new OTP.',
            ];
        }

        if ((int) $row['attempts'] >= (int) $row['max_attempts']) {
            $pdo->prepare('UPDATE contact_verifications SET consumed_at = UTC_TIMESTAMP() WHERE id = :id')
                ->execute([':id' => (int) $row['id']]);
            return [
                'ok' => false,
                'code' => 'MAX_ATTEMPTS',
                'message' => 'Too many incorrect attempts. Please request a new OTP.',
            ];
        }

        $candidateHash = hash('sha256', $cleanCode);
        if (!hash_equals((string) $row['code_hash'], $candidateHash)) {
            $newAttempts = (int) $row['attempts'] + 1;
            $remaining = max(0, (int) $row['max_attempts'] - $newAttempts);
            $pdo->prepare('UPDATE contact_verifications SET attempts = :att WHERE id = :id')
                ->execute([':att' => $newAttempts, ':id' => (int) $row['id']]);
            return [
                'ok' => false,
                'code' => 'CODE_MISMATCH',
                'message' => $remaining > 0
                    ? "OTP is incorrect. Please try again. ({$remaining} attempt(s) remaining)"
                    : 'OTP is incorrect. Maximum attempts reached; please request a new OTP.',
                'attemptsRemaining' => $remaining,
            ];
        }

        $pdo->prepare(
            'UPDATE contact_verifications SET verified_at = UTC_TIMESTAMP(), consumed_at = UTC_TIMESTAMP() WHERE id = :id'
        )->execute([':id' => (int) $row['id']]);

        return [
            'ok' => true,
            'verificationId' => $row['public_id'],
        ];
    }
}
