<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/env.php';

/**
 * Configurable SMS OTP delivery helper.
 * Supports: twilio | msg91 | webhook | none
 * Credentials are read strictly from backend/.env and never exposed to the frontend.
 */
class SmsProvider
{
    public static function config(): array
    {
        $provider = strtolower(trim((string) envValue('SMS_PROVIDER', 'none')));
        if (!in_array($provider, ['twilio', 'msg91', 'webhook', 'none'], true)) {
            $provider = 'none';
        }

        return [
            'provider' => $provider,
            'twilioSid' => trim((string) envValue('SMS_TWILIO_ACCOUNT_SID', '')),
            'twilioToken' => trim((string) envValue('SMS_TWILIO_AUTH_TOKEN', '')),
            'twilioFrom' => trim((string) envValue('SMS_TWILIO_FROM', '')),
            'msg91Key' => trim((string) envValue('SMS_MSG91_AUTH_KEY', '')),
            'msg91TemplateId' => trim((string) envValue('SMS_MSG91_TEMPLATE_ID', '')),
            'msg91SenderId' => trim((string) envValue('SMS_MSG91_SENDER_ID', 'SKPATH')),
            'webhookUrl' => trim((string) envValue('SMS_WEBHOOK_URL', '')),
            'webhookAuth' => trim((string) envValue('SMS_WEBHOOK_AUTH_HEADER', '')),
        ];
    }

    public static function isConfigured(): bool
    {
        $cfg = self::config();
        return match ($cfg['provider']) {
            'twilio' => $cfg['twilioSid'] !== '' && $cfg['twilioToken'] !== '' && $cfg['twilioFrom'] !== '',
            'msg91' => $cfg['msg91Key'] !== '' && $cfg['msg91TemplateId'] !== '',
            'webhook' => $cfg['webhookUrl'] !== '',
            default => false,
        };
    }

    /**
     * Dispatches an OTP SMS message.
     * Returns ['sent' => bool, 'status' => 'sent'|'failed'|'not_configured', 'provider' => string, 'messageId' => ?string, 'error' => ?string]
     */
    public static function sendOtp(string $e164Phone, string $otpCode, string $purposeLabel = 'verification', int $ttlMinutes = 10): array
    {
        $cfg = self::config();
        if (!self::isConfigured()) {
            return [
                'sent' => false,
                'status' => 'not_configured',
                'provider' => $cfg['provider'],
                'messageId' => null,
                'error' => 'SMS provider is not configured on the server.',
            ];
        }

        $message = "SkillsPath {$purposeLabel} code: {$otpCode}. Valid for {$ttlMinutes} minutes. Do not share this code with anyone.";

        if ($cfg['provider'] === 'twilio') {
            return self::sendViaTwilio($cfg, $e164Phone, $message);
        }
        if ($cfg['provider'] === 'msg91') {
            return self::sendViaMsg91($cfg, $e164Phone, $otpCode, $ttlMinutes);
        }
        return self::sendViaWebhook($cfg, $e164Phone, $otpCode, $message, $purposeLabel, $ttlMinutes);
    }

    private static function sendViaTwilio(array $cfg, string $to, string $body): array
    {
        $url = 'https://api.twilio.com/2010-04-01/Accounts/' . rawurlencode($cfg['twilioSid']) . '/Messages.json';
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_USERPWD => $cfg['twilioSid'] . ':' . $cfg['twilioToken'],
            CURLOPT_POSTFIELDS => http_build_query([
                'To' => $to,
                'From' => $cfg['twilioFrom'],
                'Body' => $body,
            ]),
        ]);
        $raw = curl_exec($ch);
        $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);

        if ($raw === false || $err !== '' || $httpCode < 200 || $httpCode >= 300) {
            return [
                'sent' => false,
                'status' => 'failed',
                'provider' => 'twilio',
                'messageId' => null,
                'error' => $err !== '' ? $err : "Twilio returned HTTP {$httpCode}.",
            ];
        }

        $decoded = json_decode((string) $raw, true);
        return [
            'sent' => true,
            'status' => 'sent',
            'provider' => 'twilio',
            'messageId' => is_array($decoded) ? ($decoded['sid'] ?? null) : null,
            'error' => null,
        ];
    }

    private static function sendViaMsg91(array $cfg, string $to, string $otpCode, int $ttlMinutes): array
    {
        $mobileDigits = ltrim($to, '+');
        $url = 'https://control.msg91.com/api/v5/otp';
        $payload = json_encode([
            'template_id' => $cfg['msg91TemplateId'],
            'mobile' => $mobileDigits,
            'otp' => $otpCode,
            'otp_expiry' => $ttlMinutes,
            'sender' => $cfg['msg91SenderId'],
        ]);

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'authkey: ' . $cfg['msg91Key'],
            ],
            CURLOPT_POSTFIELDS => $payload,
        ]);
        $raw = curl_exec($ch);
        $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);

        $decoded = json_decode((string) $raw, true);
        $ok = $raw !== false && $err === '' && $httpCode >= 200 && $httpCode < 300
            && (!is_array($decoded) || ($decoded['type'] ?? 'success') !== 'error');

        if (!$ok) {
            return [
                'sent' => false,
                'status' => 'failed',
                'provider' => 'msg91',
                'messageId' => null,
                'error' => $err !== '' ? $err : ($decoded['message'] ?? "MSG91 returned HTTP {$httpCode}."),
            ];
        }

        return [
            'sent' => true,
            'status' => 'sent',
            'provider' => 'msg91',
            'messageId' => is_array($decoded) ? ($decoded['request_id'] ?? null) : null,
            'error' => null,
        ];
    }

    private static function sendViaWebhook(array $cfg, string $to, string $otpCode, string $message, string $purposeLabel, int $ttlMinutes): array
    {
        $headers = ['Content-Type: application/json'];
        if ($cfg['webhookAuth'] !== '') {
            $headers[] = 'Authorization: ' . $cfg['webhookAuth'];
        }
        $payload = json_encode([
            'to' => $to,
            'otp' => $otpCode,
            'message' => $message,
            'purpose' => $purposeLabel,
            'ttlMinutes' => $ttlMinutes,
        ]);

        $ch = curl_init($cfg['webhookUrl']);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_POSTFIELDS => $payload,
        ]);
        $raw = curl_exec($ch);
        $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);

        if ($raw === false || $err !== '' || $httpCode < 200 || $httpCode >= 300) {
            return [
                'sent' => false,
                'status' => 'failed',
                'provider' => 'webhook',
                'messageId' => null,
                'error' => $err !== '' ? $err : "SMS webhook returned HTTP {$httpCode}.",
            ];
        }

        $decoded = json_decode((string) $raw, true);
        return [
            'sent' => true,
            'status' => 'sent',
            'provider' => 'webhook',
            'messageId' => is_array($decoded) ? ($decoded['messageId'] ?? ($decoded['id'] ?? null)) : null,
            'error' => null,
        ];
    }
}
