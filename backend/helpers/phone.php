<?php

declare(strict_types=1);

/**
 * International country code dial-code helper, E.164 phone normalizer,
 * and safe contact masking utilities.
 */
function getCountryDialCodeMap(): array
{
    return [
        'IN' => '+91',
        'US' => '+1',
        'CA' => '+1',
        'GB' => '+44',
        'UK' => '+44',
        'AE' => '+971',
        'SG' => '+65',
        'AU' => '+61',
        'DE' => '+49',
        'FR' => '+33',
        'NL' => '+31',
        'MY' => '+60',
        'SA' => '+966',
        'QA' => '+974',
        'OM' => '+968',
        'KW' => '+965',
        'BH' => '+973',
        'NP' => '+977',
        'BD' => '+880',
        'LK' => '+94',
        'KE' => '+254',
        'NG' => '+234',
        'ZA' => '+27',
        'NZ' => '+64',
        'IE' => '+353',
    ];
}

function normalizeCountryCode(string $countryCode): string
{
    $cc = strtoupper(trim($countryCode));
    if ($cc === 'UK') {
        $cc = 'GB';
    }
    $map = getCountryDialCodeMap();
    return isset($map[$cc]) ? $cc : 'IN';
}

/**
 * Normalizes a local or international phone string into E.164 (e.g. +919876543210).
 * Returns null when the resulting number has fewer than 8 or more than 15 digits.
 */
function normalizePhoneNumber(string $countryCode, string $rawPhone): ?string
{
    $trimmed = trim($rawPhone);
    if ($trimmed === '') {
        return null;
    }

    $digitsOnly = preg_replace('/\D+/', '', $trimmed) ?? '';
    if ($digitsOnly === '') {
        return null;
    }

    // If user entered explicit leading + or 00 international prefix
    if (str_starts_with($trimmed, '+')) {
        $e164 = '+' . $digitsOnly;
    } elseif (str_starts_with($digitsOnly, '00') && strlen($digitsOnly) > 10) {
        $e164 = '+' . substr($digitsOnly, 2);
    } else {
        $map = getCountryDialCodeMap();
        $cc = normalizeCountryCode($countryCode);
        $dial = $map[$cc] ?? '+91';
        $dialDigits = ltrim($dial, '+');

        // Strip leading trunk 0 for local numbers
        $localDigits = ltrim($digitsOnly, '0');
        if ($localDigits === '') {
            return null;
        }

        // Avoid double-prepending dial code if user already included it (e.g. 919876543210 for IN)
        if (str_starts_with($localDigits, $dialDigits) && strlen($localDigits) >= strlen($dialDigits) + 8) {
            $e164 = '+' . $localDigits;
        } else {
            $e164 = '+' . $dialDigits . $localDigits;
        }
    }

    $totalDigits = strlen(ltrim($e164, '+'));
    if ($totalDigits < 8 || $totalDigits > 15) {
        return null;
    }

    return $e164;
}

function maskEmailAddress(string $email): string
{
    $email = trim($email);
    $parts = explode('@', $email, 2);
    if (count($parts) !== 2) {
        return '***';
    }
    [$local, $domain] = $parts;
    $visible = substr($local, 0, min(2, strlen($local)));
    return $visible . str_repeat('*', max(2, strlen($local) - strlen($visible))) . '@' . $domain;
}

function maskPhoneNumber(string $normalizedPhone): string
{
    $len = strlen($normalizedPhone);
    if ($len <= 6) {
        return str_repeat('*', $len);
    }
    return substr($normalizedPhone, 0, 3) . str_repeat('*', max(3, $len - 7)) . substr($normalizedPhone, -4);
}
