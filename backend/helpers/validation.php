<?php

declare(strict_types=1);

function cleanString($value, int $maxLength = 255): string
{
    $text = trim((string) ($value ?? ''));
    $text = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $text) ?? $text;
    if (mb_strlen($text, 'UTF-8') > $maxLength) {
        $text = mb_substr($text, 0, $maxLength, 'UTF-8');
    }
    return $text;
}

function cleanCountryCode($value): string
{
    $supported = ['IN', 'US', 'GB', 'AE', 'EU', 'SG', 'AU', 'CA', 'OTHER'];
    $code = strtoupper(trim((string) ($value ?? 'IN')));
    return in_array($code, $supported, true) ? $code : 'IN';
}

function isValidEmailAddress(string $email): bool
{
    return $email !== ''
        && strlen($email) <= 191
        && filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}

function isValidPhoneNumber(string $phone): bool
{
    $digits = preg_replace('/\D+/', '', $phone) ?? '';
    return strlen($digits) >= 7 && strlen($digits) <= 15;
}

function validateContactPayload(array $input): array
{
    $fullName = cleanString($input['fullName'] ?? ($input['name'] ?? ''), 160);
    $email = strtolower(cleanString($input['email'] ?? '', 191));
    $subject = cleanString($input['subject'] ?? '', 191);
    $message = cleanString($input['message'] ?? '', 3000);

    $errors = [];
    if (mb_strlen($fullName, 'UTF-8') < 2) {
        $errors['fullName'] = 'Please enter your full name (at least 2 characters).';
    }
    if (!isValidEmailAddress($email)) {
        $errors['email'] = 'Please enter a valid email address.';
    }
    if (mb_strlen($subject, 'UTF-8') < 3) {
        $errors['subject'] = 'Please enter a brief subject (at least 3 characters).';
    }
    if (mb_strlen($message, 'UTF-8') < 10) {
        $errors['message'] = 'Please provide at least 10 characters in your message.';
    }

    return [
        empty($errors),
        [
            'full_name' => $fullName,
            'email' => $email,
            'subject' => $subject,
            'message' => $message,
        ],
        $errors,
    ];
}

function validateLeadPayload(array $input): array
{
    $fullName = cleanString($input['fullName'] ?? ($input['name'] ?? ''), 160);
    $email = strtolower(cleanString($input['email'] ?? '', 191));
    $phone = cleanString($input['phone'] ?? '', 40);
    $countryCode = cleanCountryCode($input['countryCode'] ?? ($input['country'] ?? 'IN'));
    $programmeSlug = strtolower(cleanString($input['programmeSlug'] ?? ($input['courseSlug'] ?? ''), 140));
    $programmeLabel = cleanString($input['programme'] ?? ($input['program'] ?? ''), 191);
    $studyModeRaw = cleanString($input['studyMode'] ?? 'Undecided', 32);
    $bestTime = cleanString($input['bestTime'] ?? 'Anytime (9 AM – 8 PM IST)', 80);
    $source = cleanString($input['source'] ?? 'advisor_form', 60);
    $consent = array_key_exists('consent', $input) ? (bool) $input['consent'] : true;

    $allowedModes = ['Online', 'Hybrid', 'Undecided'];
    $studyMode = in_array($studyModeRaw, $allowedModes, true) ? $studyModeRaw : 'Undecided';

    if ($programmeLabel === '' && $programmeSlug !== '') {
        $programmeLabel = $programmeSlug;
    }

    $errors = [];
    if (mb_strlen($fullName, 'UTF-8') < 2) {
        $errors['fullName'] = 'Please enter your full name (at least 2 characters).';
    }
    if (!isValidEmailAddress($email)) {
        $errors['email'] = 'Please enter a valid email address.';
    }
    if (!isValidPhoneNumber($phone)) {
        $errors['phone'] = 'Please enter a valid phone number (7 to 15 digits).';
    }
    if ($programmeLabel === '' && $programmeSlug === '') {
        $errors['programme'] = 'Please select a programme.';
    }
    if (!$consent) {
        $errors['consent'] = 'Consent is required before submitting an enquiry.';
    }

    return [
        empty($errors),
        [
            'full_name' => $fullName,
            'email' => $email,
            'phone' => $phone,
            'country_code' => $countryCode,
            'programme_slug' => $programmeSlug !== '' ? $programmeSlug : null,
            'programme_label' => $programmeLabel,
            'study_mode' => $studyMode,
            'best_time' => $bestTime !== '' ? $bestTime : 'Anytime (9 AM – 8 PM IST)',
            'source' => $source !== '' ? $source : 'advisor_form',
            'consent_given' => $consent ? 1 : 0,
        ],
        $errors,
    ];
}

function validateRegisterPayload(array $input): array
{
    $fullName = cleanString($input['fullName'] ?? ($input['name'] ?? ''), 160);
    $email = strtolower(cleanString($input['email'] ?? '', 191));
    $password = (string) ($input['password'] ?? '');
    $countryCode = cleanCountryCode($input['countryCode'] ?? 'IN');
    $phone = cleanString($input['phone'] ?? '', 40);

    $errors = [];
    if (mb_strlen($fullName, 'UTF-8') < 2) {
        $errors['fullName'] = 'Full name must be at least 2 characters.';
    }
    if (!isValidEmailAddress($email)) {
        $errors['email'] = 'Please enter a valid email address.';
    }
    if (strlen($password) < 6) {
        $errors['password'] = 'Password must be at least 6 characters.';
    } elseif (strlen($password) > 128) {
        $errors['password'] = 'Password must be 128 characters or fewer.';
    }
    if ($phone !== '' && !isValidPhoneNumber($phone)) {
        $errors['phone'] = 'Please enter a valid phone number (7 to 15 digits).';
    }

    return [
        empty($errors),
        [
            'full_name' => $fullName,
            'email' => $email,
            'password' => $password,
            'country_code' => $countryCode,
            'phone' => $phone,
        ],
        $errors,
    ];
}

function validateLoginPayload(array $input): array
{
    $email = strtolower(cleanString($input['email'] ?? '', 191));
    $password = (string) ($input['password'] ?? '');

    $errors = [];
    if (!isValidEmailAddress($email)) {
        $errors['email'] = 'Please enter a valid email address.';
    }
    if ($password === '') {
        $errors['password'] = 'Password is required.';
    }

    return [
        empty($errors),
        [
            'email' => $email,
            'password' => $password,
        ],
        $errors,
    ];
}

function validateProfileUpdatePayload(array $input): array
{
    $allowedFields = [
        'fullName' => ['col' => 'full_name', 'max' => 160],
        'phone' => ['col' => 'phone', 'max' => 40],
        'city' => ['col' => 'city', 'max' => 120],
        'highestQualification' => ['col' => 'highest_qualification', 'max' => 160],
        'institution' => ['col' => 'institution', 'max' => 191],
        'graduationYear' => ['col' => 'graduation_year', 'max' => 16],
        'percentageOrGpa' => ['col' => 'percentage_or_gpa', 'max' => 40],
        'workExperienceYears' => ['col' => 'work_experience_years', 'max' => 40],
    ];

    $clean = [];
    $errors = [];

    foreach ($allowedFields as $apiKey => $meta) {
        if (array_key_exists($apiKey, $input)) {
            $val = cleanString($input[$apiKey], $meta['max']);
            if ($apiKey === 'fullName' && mb_strlen($val, 'UTF-8') < 2) {
                $errors['fullName'] = 'Full name must be at least 2 characters.';
            }
            if ($apiKey === 'phone' && $val !== '' && !isValidPhoneNumber($val)) {
                $errors['phone'] = 'Please enter a valid phone number (7 to 15 digits).';
            }
            $clean[$meta['col']] = $val;
        }
    }

    if (array_key_exists('countryCode', $input)) {
        $clean['country_code'] = cleanCountryCode($input['countryCode']);
    }

    if (empty($clean) && empty($errors)) {
        $errors['body'] = 'No updatable profile fields were provided.';
    }

    return [empty($errors), $clean, $errors];
}

function validateCertificateCode(string $rawCode): array
{
    $code = strtoupper(trim($rawCode));
    $valid = (bool) preg_match('/^SP-[A-Z0-9-]{3,32}$/', $code);
    return [$valid, $code];
}
