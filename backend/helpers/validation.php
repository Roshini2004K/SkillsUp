<?php

declare(strict_types=1);

function generatePublicId(string $prefix = 'id'): string
{
    $clean = preg_replace('/[^a-z0-9_-]/i', '', $prefix) ?: 'id';
    return $clean . '-' . bin2hex(random_bytes(6));
}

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
    $supported = ['IN', 'US', 'GB', 'AE', 'EU', 'EUR', 'SG', 'AU', 'CA', 'OTHER'];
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
    $qualification = cleanString($input['qualification'] ?? '', 160);
    $message = cleanString($input['message'] ?? '', 2000);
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
            'qualification' => $qualification !== '' ? $qualification : null,
            'message' => $message !== '' ? $message : null,
            'study_mode' => $studyMode,
            'best_time' => $bestTime !== '' ? $bestTime : 'Anytime (9 AM – 8 PM IST)',
            'source' => $source !== '' ? $source : 'advisor_form',
            'consent_given' => $consent ? 1 : 0,
        ],
        $errors,
    ];
}

function validatePasswordStrength(string $password): ?string
{
    if (strlen($password) < 8) {
        return 'Password must be at least 8 characters.';
    }
    if (!preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
        return 'Password must include at least one letter and one number.';
    }
    if (strlen($password) > 128) {
        return 'Password must be 128 characters or fewer.';
    }
    return null;
}

function validateRegisterPayload(array $input): array
{
    $firstName = cleanString($input['firstName'] ?? '', 80);
    $lastName = cleanString($input['lastName'] ?? '', 80);
    $rawFullName = cleanString($input['fullName'] ?? ($input['name'] ?? ''), 160);
    $fullName = $rawFullName !== '' ? $rawFullName : trim($firstName . ' ' . $lastName);

    $email = strtolower(cleanString($input['email'] ?? '', 191));
    $password = (string) ($input['password'] ?? '');
    $hasConfirmField = array_key_exists('confirmPassword', $input);
    $confirmPassword = (string) ($input['confirmPassword'] ?? '');
    $countryCode = cleanCountryCode($input['countryCode'] ?? 'IN');
    $dialCode = cleanString($input['dialCode'] ?? '', 10);
    $rawPhone = cleanString($input['phone'] ?? '', 30);
    $termsAccepted = !empty($input['termsAccepted']);
    $hasPrivacyField = array_key_exists('privacyAccepted', $input);
    $privacyAccepted = $hasPrivacyField ? !empty($input['privacyAccepted']) : $termsAccepted;

    $phone = $rawPhone;
    if ($rawPhone !== '' && $dialCode !== '' && !str_starts_with($rawPhone, '+')) {
        $phone = trim($dialCode . ' ' . $rawPhone);
    }
    $phone = cleanString($phone, 40);

    $errors = [];
    if (array_key_exists('firstName', $input) && mb_strlen($firstName, 'UTF-8') < 1) {
        $errors['firstName'] = 'First name is required.';
    }
    if (array_key_exists('lastName', $input) && mb_strlen($lastName, 'UTF-8') < 1) {
        $errors['lastName'] = 'Last name is required.';
    }
    if (mb_strlen($fullName, 'UTF-8') < 2) {
        $errors['fullName'] = 'Full name must be at least 2 characters.';
    }
    if (!isValidEmailAddress($email)) {
        $errors['email'] = 'Please enter a valid email address.';
    }
    $pwError = validatePasswordStrength($password);
    if ($pwError !== null) {
        $errors['password'] = $pwError;
    }
    if ($hasConfirmField && ($confirmPassword === '' || $password !== $confirmPassword)) {
        $errors['confirmPassword'] = 'Password and confirm password do not match.';
    }
    if ($phone !== '' && !isValidPhoneNumber($phone)) {
        $errors['phone'] = 'Please enter a valid mobile number (7 to 15 digits).';
    }
    if (!$termsAccepted) {
        $errors['termsAccepted'] = 'Please accept the Terms of Use to create an account.';
    }
    if (!$privacyAccepted) {
        $errors['privacyAccepted'] = 'Please accept the Privacy Policy to create an account.';
    }

    return [
        empty($errors),
        [
            'full_name' => $fullName,
            'email' => $email,
            'password' => $password,
            'country_code' => $countryCode,
            'phone' => $phone,
            'terms_accepted' => $termsAccepted && $privacyAccepted,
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
        'addressLine' => ['col' => 'address_line', 'max' => 255],
        'city' => ['col' => 'city', 'max' => 120],
        'highestQualification' => ['col' => 'highest_qualification', 'max' => 160],
        'institution' => ['col' => 'institution', 'max' => 191],
        'graduationYear' => ['col' => 'graduation_year', 'max' => 16],
        'percentageOrGpa' => ['col' => 'percentage_or_gpa', 'max' => 40],
        'workExperienceYears' => ['col' => 'work_experience_years', 'max' => 40],
        'gender' => ['col' => 'gender', 'max' => 32],
        'stateRegion' => ['col' => 'state_region', 'max' => 120],
        'postalCode' => ['col' => 'postal_code', 'max' => 20],
        'fieldOfStudy' => ['col' => 'field_of_study', 'max' => 160],
        'employmentStatus' => ['col' => 'employment_status', 'max' => 40],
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
            if ($apiKey === 'gender' && $val !== '' && !in_array($val, ['female', 'male', 'non_binary', 'prefer_not_to_say', 'other'], true)) {
                $errors['gender'] = 'Please choose a valid gender option.';
            }
            if ($apiKey === 'employmentStatus' && $val !== '' && !in_array($val, ['student', 'employed', 'self_employed', 'unemployed', 'other'], true)) {
                $errors['employmentStatus'] = 'Please choose a valid employment status.';
            }
            if ($apiKey === 'postalCode' && $val !== '' && !preg_match('/^[A-Za-z0-9][A-Za-z0-9 \-]{1,18}[A-Za-z0-9]$/', $val)) {
                $errors['postalCode'] = 'Please enter a valid postal code (3 to 20 letters, digits, spaces or hyphens).';
            }
            if ($apiKey === 'graduationYear' && $val !== '') {
                $yr = (int) $val;
                if (!preg_match('/^\d{4}$/', $val) || $yr < 1950 || $yr > ((int) gmdate('Y') + 6)) {
                    $errors['graduationYear'] = 'Graduation year must be a 4-digit year between 1950 and ' . ((int) gmdate('Y') + 6) . '.';
                }
            }
            if ($apiKey === 'workExperienceYears' && $val !== '' && (!is_numeric($val) || (float) $val < 0 || (float) $val > 60)) {
                $errors['workExperienceYears'] = 'Work experience must be a number of years between 0 and 60.';
            }
            $clean[$meta['col']] = $val;
        }
    }

    if (array_key_exists('dateOfBirth', $input)) {
        $dob = cleanString($input['dateOfBirth'], 10);
        if ($dob === '') {
            $clean['date_of_birth'] = null;
        } else {
            $dt = DateTime::createFromFormat('!Y-m-d', $dob, new DateTimeZone('UTC'));
            $now = new DateTime('now', new DateTimeZone('UTC'));
            if (!$dt || $dt->format('Y-m-d') !== $dob) {
                $errors['dateOfBirth'] = 'Date of birth must be a valid date (YYYY-MM-DD).';
            } else {
                $age = (int) $dt->diff($now)->y;
                if ($dt > $now || $age < 14 || $age > 100) {
                    $errors['dateOfBirth'] = 'Date of birth must correspond to an age between 14 and 100 years.';
                } else {
                    $clean['date_of_birth'] = $dob;
                }
            }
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

function validateApplicationPayload(array $input, bool $isDraft = false): array
{
    $courseSlug = strtolower(cleanString($input['courseSlug'] ?? '', 140));
    $universityId = cleanString($input['universityId'] ?? '', 40);
    $offeringId = cleanString($input['offeringId'] ?? '', 40);
    $intakeLabel = cleanString($input['intakeLabel'] ?? '', 80);
    $currentStep = max(1, min(6, (int) ($input['currentStep'] ?? ($isDraft ? 1 : 6))));
    $declarationAccepted = (bool) ($input['declarationAccepted'] ?? false);

    $personalIn = is_array($input['personal'] ?? null) ? $input['personal'] : [];
    $academicIn = is_array($input['academic'] ?? null) ? $input['academic'] : [];
    $contactIn = is_array($input['contact'] ?? null) ? $input['contact'] : [];
    $documentsIn = is_array($input['documents'] ?? null) ? $input['documents'] : [];

    $personal = [
        'fullName' => cleanString($personalIn['fullName'] ?? '', 160),
        'dateOfBirth' => cleanString($personalIn['dateOfBirth'] ?? '', 30),
        'nationality' => cleanString($personalIn['nationality'] ?? '', 80),
    ];

    $academic = [
        'highestQualification' => cleanString($academicIn['highestQualification'] ?? '', 160),
        'institution' => cleanString($academicIn['institution'] ?? '', 191),
        'graduationYear' => cleanString($academicIn['graduationYear'] ?? '', 16),
        'score' => cleanString($academicIn['score'] ?? '', 40),
        'experienceYears' => cleanString($academicIn['experienceYears'] ?? '', 40),
    ];

    $contact = [
        'email' => strtolower(cleanString($contactIn['email'] ?? '', 191)),
        'phone' => cleanString($contactIn['phone'] ?? '', 40),
        'addressLine' => cleanString($contactIn['addressLine'] ?? '', 255),
        'city' => cleanString($contactIn['city'] ?? '', 120),
        'postalCode' => cleanString($contactIn['postalCode'] ?? '', 24),
        'countryCode' => cleanCountryCode($contactIn['countryCode'] ?? 'IN'),
    ];

    $documents = [];
    foreach (array_slice($documentsIn, 0, 10) as $doc) {
        if (!is_array($doc)) {
            continue;
        }
        $fileName = cleanString($doc['fileName'] ?? '', 255);
        if ($fileName === '') {
            continue;
        }
        $documents[] = [
            'publicId' => cleanString($doc['id'] ?? '', 40),
            'type' => cleanString($doc['type'] ?? 'Supporting Document', 120),
            'fileName' => $fileName,
            'fileSize' => cleanString($doc['fileSize'] ?? '240 KB', 40),
            'verifiedStatus' => in_array($doc['verifiedStatus'] ?? '', ['pending', 'verified', 'reupload_requested'], true)
                ? $doc['verifiedStatus']
                : 'pending',
            'previewText' => cleanString($doc['previewText'] ?? '', 500),
        ];
    }

    $errors = [];
    if (!$isDraft) {
        if ($universityId === '') {
            $errors['universityId'] = 'Please select an institution.';
        }
        if ($offeringId === '') {
            $errors['offeringId'] = 'Please select a specific programme offering.';
        }
        if ($courseSlug === '' && $offeringId === '') {
            $errors['courseSlug'] = 'Please select a programme.';
        }
        if (mb_strlen($personal['fullName'], 'UTF-8') < 2) {
            $errors['personal.fullName'] = 'Applicant full name is required.';
        }
        if ($academic['highestQualification'] === '' || $academic['institution'] === '' || $academic['score'] === '') {
            $errors['academic'] = 'Qualification, institution, and score/GPA are required.';
        }
        if (!isValidEmailAddress($contact['email'])) {
            $errors['contact.email'] = 'Please enter a valid contact email address.';
        }
        if (!isValidPhoneNumber($contact['phone'])) {
            $errors['contact.phone'] = 'Please enter a valid phone number (7 to 15 digits).';
        }
        if ($contact['city'] === '') {
            $errors['contact.city'] = 'City is required.';
        }
        if (empty($documents)) {
            $errors['documents'] = 'Please attach at least one qualification or ID document.';
        }
        if (!$declarationAccepted) {
            $errors['declarationAccepted'] = 'Please confirm the applicant declaration before submitting.';
        }
    }

    return [
        empty($errors),
        [
            'course_slug' => $courseSlug,
            'university_id' => $universityId,
            'offering_id' => $offeringId,
            'intake_label' => $intakeLabel,
            'current_step' => $currentStep,
            'declaration_accepted' => $declarationAccepted ? 1 : 0,
            'personal' => $personal,
            'academic' => $academic,
            'contact' => $contact,
            'documents' => $documents,
        ],
        $errors,
    ];
}
