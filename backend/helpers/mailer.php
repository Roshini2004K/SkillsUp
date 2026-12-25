<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/env.php';

/**
 * Pure-PHP configurable SMTP mailer (STARTTLS / SSL / plain) with zero external dependencies.
 * Never logs plaintext passwords or verification codes.
 */
class Mailer
{
    public static function config(): array
    {
        return [
            'host' => trim((string) envValue('SMTP_HOST', '')),
            'port' => (int) envValue('SMTP_PORT', '587'),
            'encryption' => strtolower(trim((string) envValue('SMTP_ENCRYPTION', 'tls'))),
            'username' => trim((string) envValue('SMTP_USERNAME', '')),
            'password' => (string) envValue('SMTP_PASSWORD', ''),
            'fromEmail' => trim((string) envValue('SMTP_FROM_EMAIL', 'no-reply@skillspath.local')),
            'fromName' => trim((string) envValue('SMTP_FROM_NAME', 'SkillsPath Admissions')),
        ];
    }

    public static function validateConfig(): array
    {
        $cfg = self::config();
        if ($cfg['host'] === '') {
            return [
                'configured' => false,
                'valid' => false,
                'errors' => ['SMTP_HOST is not configured.'],
            ];
        }

        $errors = [];
        if ($cfg['port'] < 1 || $cfg['port'] > 65535) {
            $errors[] = 'SMTP_PORT must be between 1 and 65535.';
        }
        if (!in_array($cfg['encryption'], ['tls', 'ssl', 'none', 'plain', ''], true)) {
            $errors[] = 'SMTP_ENCRYPTION must be tls, ssl, or none.';
        }
        if ($cfg['fromEmail'] === '' || filter_var($cfg['fromEmail'], FILTER_VALIDATE_EMAIL) === false) {
            $errors[] = 'SMTP_FROM_EMAIL must be a valid email address.';
        }
        if ($cfg['username'] !== '' && $cfg['password'] === '') {
            $errors[] = 'SMTP_PASSWORD is required when SMTP_USERNAME is set.';
        }

        return [
            'configured' => true,
            'valid' => empty($errors),
            'errors' => $errors,
        ];
    }

    public static function isConfigured(): bool
    {
        $v = self::validateConfig();
        return $v['configured'] && $v['valid'];
    }

    public static function sendPasswordResetCode(string $toEmail, string $rawCode, int $expiresInMinutes = 15): array
    {
        $cfg = self::config();
        $subject = 'SkillsPath Password Reset Verification Code';
        $body = "Hello,\r\n\r\n"
            . "We received a request to reset the password for your SkillsPath candidate account.\r\n\r\n"
            . "Your verification code is: {$rawCode}\r\n"
            . "This code expires in {$expiresInMinutes} minutes.\r\n\r\n"
            . "If you did not request this reset, you can safely ignore this message.\r\n\r\n"
            . "— SkillsPath Admissions";

        return self::sendSmtp($cfg, $toEmail, $subject, $body, self::wrapBrandHtml(
            'Password Reset Verification',
            "<p>We received a request to reset the password for your SkillsPath candidate account.</p>"
            . "<div style=\"margin:20px 0;padding:16px;border-radius:10px;background:#f4f1ff;border:1px solid #d9d0ff;text-align:center;\">"
            . "<div style=\"font-size:12px;color:#5a46b2;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;\">Verification Code</div>"
            . "<div style=\"font-size:26px;font-weight:800;letter-spacing:0.14em;color:#1e1348;margin-top:6px;\">" . htmlspecialchars($rawCode, ENT_QUOTES, 'UTF-8') . "</div>"
            . "</div>"
            . "<p>This code expires in <strong>{$expiresInMinutes} minutes</strong>. If you did not request this reset, you can safely ignore this message.</p>"
        ));
    }

    public static function sendEmailVerificationCode(string $toEmail, string $recipientName, string $otpCode, string $purposeLabel = 'email verification', int $expiresInMinutes = 10): array
    {
        $cfg = self::config();
        $safeName = htmlspecialchars(trim($recipientName) !== '' ? trim($recipientName) : 'Learner', ENT_QUOTES, 'UTF-8');
        $safeOtp = htmlspecialchars($otpCode, ENT_QUOTES, 'UTF-8');
        $subject = 'SkillsPath Email Verification Code';
        $textBody = "Hello " . ($recipientName !== '' ? $recipientName : 'Learner') . ",\r\n\r\n"
            . "Your SkillsPath {$purposeLabel} code is: {$otpCode}\r\n"
            . "This code expires in {$expiresInMinutes} minutes.\r\n\r\n"
            . "Do not share this code with anyone.\r\n\r\n"
            . "— SkillsPath Admissions";
        $htmlBody = self::wrapBrandHtml(
            'Verify Your Email Address',
            "<p>Hello {$safeName},</p>"
            . "<p>Use the verification code below to complete your SkillsPath " . htmlspecialchars($purposeLabel, ENT_QUOTES, 'UTF-8') . ":</p>"
            . "<div style=\"margin:20px 0;padding:16px;border-radius:10px;background:#f4f1ff;border:1px solid #d9d0ff;text-align:center;\">"
            . "<div style=\"font-size:12px;color:#5a46b2;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;\">Email Verification Code</div>"
            . "<div style=\"font-size:28px;font-weight:800;letter-spacing:0.18em;color:#1e1348;margin-top:6px;\">{$safeOtp}</div>"
            . "</div>"
            . "<p>This code expires in <strong>{$expiresInMinutes} minutes</strong>. Never share this code with anyone.</p>"
        );
        return self::sendSmtp($cfg, $toEmail, $subject, $textBody, $htmlBody);
    }

    public static function sendInstitutionAdminInvite(string $toEmail, string $recipientName, string $institutionName, string $inviteUrl, int $ttlHours = 48): array
    {
        $cfg = self::config();
        $safeName = htmlspecialchars($recipientName, ENT_QUOTES, 'UTF-8');
        $safeInst = htmlspecialchars($institutionName, ENT_QUOTES, 'UTF-8');
        $safeUrl = htmlspecialchars($inviteUrl, ENT_QUOTES, 'UTF-8');
        $subject = "SkillsPath Institution Admin Invitation — {$institutionName}";
        $textBody = "Hello {$recipientName},\r\n\r\n"
            . "You have been invited as an Institution Administrator for {$institutionName} on SkillsPath.\r\n\r\n"
            . "Complete your mobile verification and password setup using the link below (valid for {$ttlHours} hours):\r\n"
            . "{$inviteUrl}\r\n\r\n"
            . "— SkillsPath Platform Administration";
        $htmlBody = self::wrapBrandHtml(
            'Institution Administrator Invitation',
            "<p>Hello {$safeName},</p>"
            . "<p>You have been invited by SkillsPath to manage academic programmes and enrolled candidates for <strong>{$safeInst}</strong>.</p>"
            . "<p>To activate your Institution Admin account, please verify your mobile number and set your password within <strong>{$ttlHours} hours</strong>:</p>"
            . "<p style=\"margin:24px 0;\"><a href=\"{$safeUrl}\" style=\"display:inline-block;padding:12px 22px;border-radius:8px;background:#4f2fd4;color:#ffffff;font-weight:700;text-decoration:none;\">Complete Account Setup</a></p>"
            . "<p style=\"font-size:12px;color:#64748b;\">Or copy this link: {$safeUrl}</p>"
        );
        return self::sendSmtp($cfg, $toEmail, $subject, $textBody, $htmlBody);
    }

    public static function sendNewDeviceLoginAlert(string $toEmail, string $recipientName, string $ipAddress, string $userAgent, string $utcTime): array
    {
        $cfg = self::config();
        $safeName = htmlspecialchars($recipientName, ENT_QUOTES, 'UTF-8');
        $safeIp = htmlspecialchars($ipAddress, ENT_QUOTES, 'UTF-8');
        $safeUa = htmlspecialchars(substr($userAgent, 0, 120), ENT_QUOTES, 'UTF-8');
        $subject = 'SkillsPath Security Alert: New Sign-In Detected';
        $textBody = "Hello {$recipientName},\r\n\r\n"
            . "We noticed a new sign-in to your SkillsPath account.\r\n"
            . "Time (UTC): {$utcTime}\r\n"
            . "IP Address: {$ipAddress}\r\n"
            . "Device: {$userAgent}\r\n\r\n"
            . "If this was you, no action is needed. Otherwise, change your password and revoke active sessions immediately.\r\n\r\n"
            . "— SkillsPath Security";
        $htmlBody = self::wrapBrandHtml(
            'New Sign-In Detected',
            "<p>Hello {$safeName},</p>"
            . "<p>A new sign-in to your SkillsPath account was detected:</p>"
            . "<ul style=\"color:#334155;font-size:14px;line-height:1.7;\">"
            . "<li><strong>Time (UTC):</strong> " . htmlspecialchars($utcTime, ENT_QUOTES, 'UTF-8') . "</li>"
            . "<li><strong>IP Address:</strong> {$safeIp}</li>"
            . "<li><strong>Device:</strong> {$safeUa}</li>"
            . "</ul>"
            . "<p>If this wasn't you, please change your password and revoke other sessions in Account Security immediately.</p>"
        );
        return self::sendSmtp($cfg, $toEmail, $subject, $textBody, $htmlBody);
    }

    private static function wrapBrandHtml(string $title, string $innerHtml): string
    {
        $safeTitle = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
        return "<!doctype html><html><body style=\"margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;\">"
            . "<div style=\"max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;\">"
            . "<div style=\"background:linear-gradient(135deg,#2a1668,#4f2fd4);padding:20px 24px;color:#ffffff;\">"
            . "<div style=\"font-size:18px;font-weight:800;letter-spacing:-0.01em;\">SkillsPath</div>"
            . "<div style=\"font-size:13px;opacity:0.9;margin-top:4px;\">{$safeTitle}</div>"
            . "</div>"
            . "<div style=\"padding:24px;font-size:15px;line-height:1.6;\">{$innerHtml}</div>"
            . "<div style=\"padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;\">"
            . "SkillsPath University Admissions &bull; Automated Security &amp; Verification Notice"
            . "</div></div></body></html>";
    }

    public static function sendSmtp(array $cfg, string $toEmail, string $subject, string $textBody, ?string $htmlBody = null): array
    {
        $validation = self::validateConfig();
        if (!$validation['configured']) {
            return ['sent' => false, 'configured' => false, 'reason' => 'SMTP_HOST is not configured.'];
        }
        if (!$validation['valid']) {
            $reason = implode(' ', $validation['errors']);
            error_log('[mailer] Invalid SMTP configuration: ' . $reason);
            return ['sent' => false, 'configured' => true, 'reason' => $reason];
        }

        $host = (string) $cfg['host'];
        $port = (int) $cfg['port'];
        $enc = (string) $cfg['encryption'];
        $remote = ($enc === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $port;

        $errno = 0;
        $errstr = '';
        $sock = @stream_socket_client($remote, $errno, $errstr, 10);
        if (!$sock) {
            error_log("[mailer] SMTP connection failed ({$errno}): {$errstr}");
            return ['sent' => false, 'configured' => true, 'reason' => 'SMTP connection failed.'];
        }

        stream_set_timeout($sock, 10);
        try {
            self::expectCode($sock, [220]);
            $ehloHost = preg_replace('/[^A-Za-z0-9.\-]/', '', (string) ($_SERVER['SERVER_NAME'] ?? 'localhost')) ?: 'localhost';
            self::writeCmd($sock, "EHLO {$ehloHost}");
            self::expectCode($sock, [250]);

            if ($enc === 'tls') {
                self::writeCmd($sock, 'STARTTLS');
                self::expectCode($sock, [220]);
                if (!@stream_socket_enable_crypto($sock, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                    throw new RuntimeException('STARTTLS negotiation failed.');
                }
                self::writeCmd($sock, "EHLO {$ehloHost}");
                self::expectCode($sock, [250]);
            }

            if ($cfg['username'] !== '') {
                self::writeCmd($sock, 'AUTH LOGIN');
                self::expectCode($sock, [334]);
                self::writeCmd($sock, base64_encode((string) $cfg['username']));
                self::expectCode($sock, [334]);
                self::writeCmd($sock, base64_encode((string) $cfg['password']));
                self::expectCode($sock, [235]);
            }

            $fromEmail = str_replace(["\r", "\n"], '', (string) $cfg['fromEmail']);
            $fromName = str_replace(["\r", "\n", '"'], '', (string) $cfg['fromName']);
            $cleanTo = str_replace(["\r", "\n"], '', $toEmail);
            $cleanSubj = str_replace(["\r", "\n"], '', $subject);
            $encodedSubj = preg_match('/[^\x20-\x7E]/', $cleanSubj)
                ? '=?UTF-8?B?' . base64_encode($cleanSubj) . '?='
                : $cleanSubj;
            $encodedFromName = preg_match('/[^\x20-\x7E]/', $fromName)
                ? '=?UTF-8?B?' . base64_encode($fromName) . '?='
                : '"' . $fromName . '"';
            $fromDomain = substr(strrchr($fromEmail, '@') ?: '@skillspath.local', 1) ?: 'skillspath.local';
            $messageId = '<' . bin2hex(random_bytes(12)) . '@' . $fromDomain . '>';

            self::writeCmd($sock, "MAIL FROM:<{$fromEmail}>");
            self::expectCode($sock, [250]);
            self::writeCmd($sock, "RCPT TO:<{$cleanTo}>");
            self::expectCode($sock, [250, 251]);
            self::writeCmd($sock, 'DATA');
            self::expectCode($sock, [354]);

            $headers = [
                "From: {$encodedFromName} <{$fromEmail}>",
                "To: <{$cleanTo}>",
                "Subject: {$encodedSubj}",
                "Message-ID: {$messageId}",
                'MIME-Version: 1.0',
                'Date: ' . gmdate('r'),
            ];

            if ($htmlBody !== null && $htmlBody !== '') {
                $boundary = 'sp_' . bin2hex(random_bytes(12));
                $headers[] = "Content-Type: multipart/alternative; boundary=\"{$boundary}\"";
                $mimePayload = "--{$boundary}\r\n"
                    . "Content-Type: text/plain; charset=UTF-8\r\n"
                    . "Content-Transfer-Encoding: base64\r\n\r\n"
                    . rtrim(chunk_split(base64_encode($textBody))) . "\r\n\r\n"
                    . "--{$boundary}\r\n"
                    . "Content-Type: text/html; charset=UTF-8\r\n"
                    . "Content-Transfer-Encoding: base64\r\n\r\n"
                    . rtrim(chunk_split(base64_encode($htmlBody))) . "\r\n\r\n"
                    . "--{$boundary}--\r\n";
                $escapedBody = $mimePayload;
            } else {
                $headers[] = 'Content-Type: text/plain; charset=UTF-8';
                $headers[] = 'Content-Transfer-Encoding: base64';
                $escapedBody = rtrim(chunk_split(base64_encode($textBody)));
            }
            fwrite($sock, implode("\r\n", $headers) . "\r\n\r\n" . $escapedBody . "\r\n.\r\n");
            $dataResponse = self::expectCode($sock, [250]);
            self::writeCmd($sock, 'QUIT');
            fclose($sock);

            $queueId = self::extractQueueId($dataResponse);
            error_log(sprintf(
                '[mailer] SMTP accepted: from=%s rcpt=%s messageId=%s queueId=%s response="%s"',
                $fromEmail,
                $cleanTo,
                $messageId,
                $queueId ?? 'unknown',
                $dataResponse
            ));

            return [
                'sent' => true,
                'configured' => true,
                'reason' => '',
                'messageId' => $messageId,
                'envelopeFrom' => $fromEmail,
                'envelopeTo' => $cleanTo,
                'headerTo' => $cleanTo,
                'smtpResponse' => $dataResponse,
                'queueId' => $queueId,
            ];
        } catch (Throwable $e) {
            @fclose($sock);
            error_log(sprintf(
                '[mailer] SMTP send error: from=%s rcpt=%s messageId=%s error="%s"',
                $fromEmail ?? '',
                $cleanTo ?? $toEmail,
                $messageId ?? '',
                $e->getMessage()
            ));
            $msg = $e->getMessage();
            if ($msg === 'STARTTLS negotiation failed.' || $msg === 'SMTP connection timed out.') {
                $reason = $msg;
            } elseif (preg_match('/Unexpected SMTP response code (\d+)/', $msg, $m)) {
                $code = (int) $m[1];
                if ($code === 535 || $code === 534) {
                    $reason = "SMTP authentication failed (code {$code}).";
                } elseif ($code >= 500) {
                    $reason = "SMTP server rejected the message (code {$code}).";
                } elseif ($code >= 400) {
                    $reason = "SMTP temporary failure (code {$code}).";
                } else {
                    $reason = "Unexpected SMTP response (code {$code}).";
                }
            } else {
                $reason = 'SMTP delivery failed.';
            }
            return [
                'sent' => false,
                'configured' => true,
                'reason' => $reason,
                'messageId' => $messageId ?? null,
                'envelopeFrom' => $fromEmail ?? null,
                'envelopeTo' => $cleanTo ?? $toEmail,
                'headerTo' => $cleanTo ?? $toEmail,
                'smtpResponse' => $msg,
                'queueId' => null,
            ];
        }
    }

    private static function extractQueueId(string $smtpResponse): ?string
    {
        // Gmail: "250 2.0.0 OK  17350... z12-20020... - gsmtp"
        if (preg_match('/\b2\.0\.0\s+OK\s+(?:[0-9]+\s+)?([A-Za-z0-9._-]+)\s+-\s+gsmtp/i', $smtpResponse, $m)) {
            return $m[1];
        }
        // Postfix / standard ESMTP: "250 2.0.0 Ok: queued as ABC123DEF"
        if (preg_match('/queued\s+as\s+([A-Za-z0-9._-]+)/i', $smtpResponse, $m)) {
            return $m[1];
        }
        return null;
    }

    private static function writeCmd($sock, string $cmd): void
    {
        fwrite($sock, $cmd . "\r\n");
    }

    private static function expectCode($sock, array $expected): string
    {
        $lastCode = 0;
        $lastLine = '';
        while (($line = fgets($sock, 512)) !== false) {
            $lastLine = trim($line);
            $lastCode = (int) substr($line, 0, 3);
            if (strlen($line) < 4 || $line[3] !== '-') {
                break;
            }
        }
        if ($lastCode === 0) {
            $meta = stream_get_meta_data($sock);
            if (!empty($meta['timed_out'])) {
                throw new RuntimeException('SMTP connection timed out.');
            }
        }
        if (!in_array($lastCode, $expected, true)) {
            throw new RuntimeException("Unexpected SMTP response code {$lastCode}: {$lastLine}");
        }
        return $lastLine;
    }
}
