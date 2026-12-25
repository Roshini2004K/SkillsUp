<?php

declare(strict_types=1);

require_once __DIR__ . '/../config/env.php';

/**
 * Pure-PHP RFC 6238 TOTP & RFC 4648 Base32 implementation with AES-256-GCM secret encryption.
 * Zero external or untrusted third-party dependencies required.
 */
class TotpHelper
{
    private const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    public static function generateSecret(int $byteLength = 20): string
    {
        return self::base32Encode(random_bytes($byteLength));
    }

    public static function base32Encode(string $binary): string
    {
        if ($binary === '') {
            return '';
        }
        $bits = '';
        $len = strlen($binary);
        for ($i = 0; $i < $len; $i++) {
            $bits .= str_pad(decbin(ord($binary[$i])), 8, '0', STR_PAD_LEFT);
        }
        $output = '';
        $bitLen = strlen($bits);
        for ($i = 0; $i < $bitLen; $i += 5) {
            $chunk = substr($bits, $i, 5);
            if (strlen($chunk) < 5) {
                $chunk = str_pad($chunk, 5, '0', STR_PAD_RIGHT);
            }
            $output .= self::BASE32_ALPHABET[bindec($chunk)];
        }
        return $output;
    }

    public static function base32Decode(string $base32): string
    {
        $clean = strtoupper(preg_replace('/[^A-Z2-7]/i', '', $base32) ?? '');
        if ($clean === '') {
            return '';
        }
        $bits = '';
        $len = strlen($clean);
        for ($i = 0; $i < $len; $i++) {
            $pos = strpos(self::BASE32_ALPHABET, $clean[$i]);
            if ($pos === false) {
                return '';
            }
            $bits .= str_pad(decbin($pos), 5, '0', STR_PAD_LEFT);
        }
        $binary = '';
        $bitLen = strlen($bits);
        for ($i = 0; $i + 8 <= $bitLen; $i += 8) {
            $binary .= chr(bindec(substr($bits, $i, 8)));
        }
        return $binary;
    }

    public static function generateCode(string $base32Secret, ?int $timestamp = null, int $period = 30, int $digits = 6): string
    {
        $secretBytes = self::base32Decode($base32Secret);
        if ($secretBytes === '') {
            throw new RuntimeException('Invalid TOTP secret.');
        }

        $ts = $timestamp ?? time();
        $counter = intdiv($ts, $period);
        $binCounter = pack('N*', 0) . pack('N*', $counter);
        $hash = hash_hmac('sha1', $binCounter, $secretBytes, true);
        $offset = ord($hash[19]) & 0x0f;
        $truncated = (
            ((ord($hash[$offset]) & 0x7f) << 24) |
            ((ord($hash[$offset + 1]) & 0xff) << 16) |
            ((ord($hash[$offset + 2]) & 0xff) << 8) |
            (ord($hash[$offset + 3]) & 0xff)
        );
        $mod = 10 ** $digits;
        return str_pad((string) ($truncated % $mod), $digits, '0', STR_PAD_LEFT);
    }

    public static function verifyCode(string $base32Secret, string $code, int $window = 1, ?int $timestamp = null): bool
    {
        $normalized = preg_replace('/\s+/', '', trim($code)) ?? '';
        if (!preg_match('/^\d{6}$/', $normalized)) {
            return false;
        }
        $ts = $timestamp ?? time();
        for ($offset = -$window; $offset <= $window; $offset++) {
            $expected = self::generateCode($base32Secret, $ts + ($offset * 30), 30, 6);
            if (hash_equals($expected, $normalized)) {
                return true;
            }
        }
        return false;
    }

    public static function buildOtpAuthUri(string $email, string $base32Secret, string $issuer = 'SkillsPath'): string
    {
        $label = rawurlencode($issuer . ':' . $email);
        $query = http_build_query([
            'secret' => $base32Secret,
            'issuer' => $issuer,
            'algorithm' => 'SHA1',
            'digits' => 6,
            'period' => 30,
        ], '', '&', PHP_QUERY_RFC3986);

        return 'otpauth://totp/' . $label . '?' . $query;
    }

    private static function resolveEncryptionKey(): string
    {
        $configured = trim((string) envValue('APP_ENCRYPTION_KEY', ''));
        if ($configured !== '') {
            return hash('sha256', $configured, true);
        }

        $keyFile = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'config' . DIRECTORY_SEPARATOR . '.totp_key';
        if (is_file($keyFile) && is_readable($keyFile)) {
            $raw = trim((string) file_get_contents($keyFile));
            if (strlen($raw) >= 32) {
                return hash('sha256', $raw, true);
            }
        }

        $generated = bin2hex(random_bytes(32));
        @file_put_contents($keyFile, $generated . PHP_EOL, LOCK_EX);
        @chmod($keyFile, 0600);
        return hash('sha256', $generated, true);
    }

    public static function encryptSecret(string $plainSecret): string
    {
        $key = self::resolveEncryptionKey();
        $iv = random_bytes(12);
        $tag = '';
        $ciphertext = openssl_encrypt(
            $plainSecret,
            'aes-256-gcm',
            $key,
            OPENSSL_RAW_DATA,
            $iv,
            $tag,
            'skillspath-totp-v1'
        );
        if ($ciphertext === false || $tag === '') {
            throw new RuntimeException('Failed to encrypt TOTP secret.');
        }
        return base64_encode($iv . $tag . $ciphertext);
    }

    public static function decryptSecret(string $encoded): string
    {
        $raw = base64_decode($encoded, true);
        if ($raw === false || strlen($raw) < 29) {
            throw new RuntimeException('Invalid encrypted TOTP payload.');
        }
        $iv = substr($raw, 0, 12);
        $tag = substr($raw, 12, 16);
        $ciphertext = substr($raw, 28);
        $key = self::resolveEncryptionKey();

        $plain = openssl_decrypt(
            $ciphertext,
            'aes-256-gcm',
            $key,
            OPENSSL_RAW_DATA,
            $iv,
            $tag,
            'skillspath-totp-v1'
        );
        if (!is_string($plain) || $plain === '') {
            throw new RuntimeException('Unable to decrypt TOTP secret.');
        }
        return $plain;
    }

    /**
     * Generates N one-time recovery codes (returned in plaintext once for offline storage)
     * alongside their SHA-256 hashes for database persistence.
     */
    public static function generateRecoveryCodes(int $count = 8): array
    {
        $plainCodes = [];
        $hashes = [];
        for ($i = 0; $i < $count; $i++) {
            $raw = strtoupper(bin2hex(random_bytes(4)));
            $formatted = substr($raw, 0, 4) . '-' . substr($raw, 4, 4);
            $plainCodes[] = $formatted;
            $hashes[] = self::hashRecoveryCode($formatted);
        }
        return ['plain' => $plainCodes, 'hashes' => $hashes];
    }

    public static function hashRecoveryCode(string $code): string
    {
        $normalized = strtoupper(preg_replace('/[^A-Z0-9]/i', '', trim($code)) ?? '');
        return hash('sha256', $normalized);
    }
}
