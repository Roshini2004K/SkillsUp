<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/config/env.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/helpers/rate_limit.php';
require_once $rootDir . '/helpers/phone.php';
require_once $rootDir . '/helpers/google_oauth.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/UserModel.php';
require_once $rootDir . '/models/VerificationModel.php';
require_once $rootDir . '/models/AuditLogModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');
enforceRateLimit('auth_signup', 30, 300);

function formatFlowResponse(array $flow, array $delivery = []): array
{
    return [
        'flowId' => $flow['public_id'],
        'signupMethod' => $flow['signup_method'],
        'status' => $flow['status'],
        'fullName' => $flow['full_name'],
        'email' => $flow['email'],
        'maskedEmail' => !empty($flow['email']) ? maskEmailAddress((string) $flow['email']) : null,
        'emailVerified' => !empty($flow['email_verified_at']),
        'countryCode' => $flow['country_code'],
        'phone' => $flow['phone'],
        'normalizedPhone' => $flow['normalized_phone'],
        'maskedPhone' => !empty($flow['normalized_phone']) ? maskPhoneNumber((string) $flow['normalized_phone']) : null,
        'mobileVerified' => !empty($flow['mobile_verified_at']),
        'passwordlessEnabled' => !empty($flow['passwordless_enabled']),
        'hasPassword' => ($flow['password_hash'] ?? '') !== '',
        'termsAccepted' => !empty($flow['terms_accepted_at']),
        'intendedProgrammeId' => $flow['intended_programme_id'],
        'redirectTo' => $flow['redirect_to'],
        'delivery' => $delivery,
        'expiresAt' => $flow['expires_at'],
    ];
}

function otpDeliveryErrorStatus(array $delivery): int
{
    $code = (string) ($delivery['code'] ?? '');
    return match ($code) {
        'COOLDOWN_ACTIVE', 'RESEND_LIMIT' => 429,
        'PROVIDER_NOT_CONFIGURED' => 503,
        default => 502,
    };
}

function fetchActiveFlow(PDO $pdo, string $flowId): ?array
{
    $stmt = $pdo->prepare(
        "SELECT * FROM auth_pending_signups
         WHERE public_id = :pid AND status = 'in_progress' AND expires_at > UTC_TIMESTAMP()
         LIMIT 1"
    );
    $stmt->execute([':pid' => $flowId]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function tryFinalizeSignupFlow(PDO $pdo, array $flow): ?array
{
    $hasEmail = !empty($flow['email']) && !empty($flow['email_verified_at']);
    $hasMobile = !empty($flow['normalized_phone']) && !empty($flow['mobile_verified_at']);
    $hasTerms = !empty($flow['terms_accepted_at']);
    $hasAuth = (($flow['password_hash'] ?? '') !== '')
        || !empty($flow['passwordless_enabled'])
        || ($flow['signup_method'] === 'google' && !empty($flow['google_sub']));

    if (!$hasEmail || !$hasMobile || !$hasTerms || !$hasAuth) {
        return null;
    }

    $pdo->beginTransaction();
    try {
        $dupEmail = UserModel::findByEmail($pdo, (string) $flow['email']);
        if ($dupEmail !== null) {
            $pdo->rollBack();
            throw new DomainException('An account with this email address already exists.', 409);
        }
        $dupPhone = UserModel::findByNormalizedPhone($pdo, (string) $flow['normalized_phone']);
        if ($dupPhone !== null) {
            $pdo->rollBack();
            throw new DomainException('An account with this mobile number already exists.', 409);
        }

        $publicId = 'stu-' . bin2hex(random_bytes(6));
        $authProvider = $flow['signup_method'] === 'google' ? 'google' : 'local';

        $stmt = $pdo->prepare(
            "INSERT INTO users (
                public_id, role, is_super_admin, full_name, email, email_verified_at,
                google_sub, password_hash, passwordless_enabled, auth_provider, signup_method,
                country_code, phone, mobile_verified_at, normalized_phone, verified_phone_key,
                status, terms_accepted_at, last_login_at
             ) VALUES (
                :pid, 'student', 0, :name, :email, :email_ver,
                :gsub, :pwhash, :pwless, :auth_prov, :signup_meth,
                :cc, :phone, :mob_ver, :norm_phone, :ver_phone_key,
                'active', :terms, UTC_TIMESTAMP()
             )"
        );
        $stmt->execute([
            ':pid' => $publicId,
            ':name' => $flow['full_name'],
            ':email' => strtolower((string) $flow['email']),
            ':email_ver' => $flow['email_verified_at'],
            ':gsub' => $flow['google_sub'] ?: null,
            ':pwhash' => $flow['password_hash'] ?? '',
            ':pwless' => !empty($flow['passwordless_enabled']) ? 1 : 0,
            ':auth_prov' => $authProvider,
            ':signup_meth' => $flow['signup_method'],
            ':cc' => $flow['country_code'] ?: 'IN',
            ':phone' => $flow['phone'],
            ':mob_ver' => $flow['mobile_verified_at'],
            ':norm_phone' => $flow['normalized_phone'],
            ':ver_phone_key' => $flow['normalized_phone'],
            ':terms' => $flow['terms_accepted_at'],
        ]);
        $newUserId = (int) $pdo->lastInsertId();

        $pdo->prepare("UPDATE auth_pending_signups SET status = 'completed' WHERE id = :id")
            ->execute([':id' => (int) $flow['id']]);

        $pdo->commit();

        $csrfToken = issueAuthSession($pdo, $newUserId, false, false, true);
        $publicUser = UserModel::findPublicById($pdo, $newUserId);

        AuditLogModel::record(
            $pdo,
            'candidate.signup_completed',
            'success',
            $newUserId,
            (string) $flow['email'],
            'student',
            'user',
            $publicId,
            ['method' => $flow['signup_method']]
        );

        return [
            'activated' => true,
            'user' => $publicUser ? UserModel::toApiResponse($publicUser) : null,
            'completion' => $publicUser ? UserModel::computeCompletion($publicUser) : null,
            'csrfToken' => $csrfToken,
            'intendedProgrammeId' => $flow['intended_programme_id'],
            'redirectTo' => $flow['redirect_to'],
        ];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

try {
    $pdo = getDbConnection();

    if ($method === 'GET') {
        $flowId = cleanString($_GET['flowId'] ?? '', 40);
        if ($flowId === '') {
            jsonError('Signup flow ID is required.', 422);
        }
        $flow = fetchActiveFlow($pdo, $flowId);
        if (!$flow) {
            jsonError('This registration session has expired or was already completed.', 404);
        }
        jsonSuccess('Registration session loaded.', formatFlowResponse($flow));
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 40));
    $ip = getClientIp();

    if ($action === 'start_email') {
        $fullName = cleanString($input['fullName'] ?? '', 120);
        $email = strtolower(cleanString($input['email'] ?? '', 191));
        $countryCode = normalizeCountryCode((string) ($input['countryCode'] ?? 'IN'));
        $phone = cleanString($input['phone'] ?? '', 30);
        $password = (string) ($input['password'] ?? '');
        $confirmPassword = (string) ($input['confirmPassword'] ?? '');
        $termsAccepted = !empty($input['termsAccepted']);
        $intendedProg = cleanString($input['intendedProgrammeId'] ?? '', 80);
        $redirectTo = cleanString($input['redirectTo'] ?? '', 255);

        $errors = [];
        if (mb_strlen($fullName, 'UTF-8') < 2) {
            $errors['fullName'] = 'Full name must be at least 2 characters.';
        }
        if (!isValidEmailAddress($email)) {
            $errors['email'] = 'Please enter a valid email address.';
        }
        $normPhone = normalizePhoneNumber($countryCode, $phone);
        if ($normPhone === null) {
            $errors['phone'] = 'Please enter a valid mobile number with country code.';
        }
        $pwErr = validatePasswordStrength($password);
        if ($pwErr !== null) {
            $errors['password'] = $pwErr;
        }
        if ($confirmPassword === '' || $password !== $confirmPassword) {
            $errors['confirmPassword'] = 'Passwords do not match.';
        }
        if (!$termsAccepted) {
            $errors['termsAccepted'] = 'You must accept the Terms of Use and Privacy Policy.';
        }
        if (!empty($errors)) {
            jsonError('Please review the highlighted fields.', 422, $errors);
        }

        if (UserModel::findByEmail($pdo, $email) !== null) {
            jsonError('Email already exists. Please log in or use another email.', 409, [
                'email' => 'Email already exists. Please log in or use another email.',
                'code' => 'DUPLICATE_EMAIL',
            ]);
        }
        if (UserModel::findByNormalizedPhone($pdo, $normPhone) !== null) {
            jsonError('Mobile number is already registered.', 409, [
                'phone' => 'Mobile number is already registered.',
                'code' => 'DUPLICATE_PHONE',
            ]);
        }

        $flowPid = generatePublicId('reg');
        $expiresAt = gmdate('Y-m-d H:i:s', time() + 3600);
        $pwHash = password_hash($password, PASSWORD_DEFAULT);

        $pdo->prepare(
            "INSERT INTO auth_pending_signups (
                public_id, signup_method, full_name, email, country_code, phone, normalized_phone,
                password_hash, terms_accepted_at, intended_programme_id, redirect_to, status, expires_at
             ) VALUES (
                :pid, 'email', :name, :email, :cc, :phone, :norm_phone,
                :pwhash, UTC_TIMESTAMP(), :prog, :redir, 'in_progress', :exp
             )"
        )->execute([
            ':pid' => $flowPid,
            ':name' => $fullName,
            ':email' => $email,
            ':cc' => $countryCode,
            ':phone' => $phone,
            ':norm_phone' => $normPhone,
            ':pwhash' => $pwHash,
            ':prog' => $intendedProg !== '' ? $intendedProg : null,
            ':redir' => $redirectTo !== '' ? $redirectTo : null,
            ':exp' => $expiresAt,
        ]);

        $emailDelivery = VerificationModel::issueCode($pdo, [
            'channel' => 'email',
            'purpose' => 'signup_email',
            'targetValue' => $email,
            'recipientName' => $fullName,
            'ipAddress' => $ip,
            'purposeLabel' => 'email verification',
        ]);
        $smsDelivery = VerificationModel::issueCode($pdo, [
            'channel' => 'sms',
            'purpose' => 'signup_mobile',
            'targetValue' => $normPhone,
            'recipientName' => $fullName,
            'ipAddress' => $ip,
            'purposeLabel' => 'mobile verification',
        ]);

        $flow = fetchActiveFlow($pdo, $flowPid);
        AuditLogModel::record($pdo, 'candidate.signup_started', 'info', null, $email, 'student', 'signup_flow', $flowPid, ['method' => 'email']);

        $bothSent = !empty($emailDelivery['sent']) && !empty($smsDelivery['sent']);
        $startMsg = $bothSent
            ? 'Verification codes sent to your email and mobile number. Verify both to activate your account.'
            : 'Registration started, but one or more verification codes could not be delivered yet. Check delivery status below.';

        jsonSuccess($startMsg, formatFlowResponse($flow, [
            'email' => $emailDelivery,
            'sms' => $smsDelivery,
        ]), 201);
    }

    if ($action === 'start_google') {
        $googleClientId = trim((string) envValue('GOOGLE_CLIENT_ID', ''));
        if ($googleClientId === '') {
            jsonError('Google Sign-Up is not configured on the server yet (GOOGLE_CLIENT_ID is missing).', 503, [
                'code' => 'GOOGLE_NOT_CONFIGURED',
            ]);
        }
        $googleSignupToken = trim((string) ($input['googleSignupToken'] ?? ''));
        $credential = trim((string) ($input['credential'] ?? ''));
        $countryCode = normalizeCountryCode((string) ($input['countryCode'] ?? 'IN'));
        $phone = cleanString($input['phone'] ?? '', 30);
        $termsAccepted = !empty($input['termsAccepted']);
        $hasPrivacyField = array_key_exists('privacyAccepted', $input);
        $privacyAccepted = $hasPrivacyField ? !empty($input['privacyAccepted']) : $termsAccepted;
        $intendedProg = cleanString($input['intendedProgrammeId'] ?? '', 80);
        $redirectTo = cleanString($input['redirectTo'] ?? '', 255);

        try {
            if ($googleSignupToken !== '') {
                $verified = verifyGoogleSignupToken($googleSignupToken);
            } elseif ($credential !== '' && substr_count($credential, '.') === 2) {
                $verified = verifyGoogleIdToken($credential, $googleClientId);
            } else {
                jsonError('A valid Google ID token is required.', 422, ['credential' => 'Missing Google token.']);
            }
        } catch (RuntimeException $e) {
            jsonError($e->getMessage(), 401, ['google' => $e->getMessage()]);
        }

        $linked = UserModel::findByGoogleSub($pdo, $verified['sub']);
        if ($linked !== null) {
            jsonError('This Google account is already registered. Please sign in instead.', 409, [
                'code' => 'ALREADY_REGISTERED',
            ]);
        }
        if (UserModel::findByEmail($pdo, $verified['email']) !== null) {
            jsonError('An account with this email already exists. Sign in with your password or link Google in Account Security.', 409, [
                'code' => 'GOOGLE_LINK_REQUIRED',
            ]);
        }

        $errors = [];
        $normPhone = null;
        if ($phone !== '') {
            $normPhone = normalizePhoneNumber($countryCode, $phone);
            if ($normPhone === null) {
                $errors['phone'] = 'Please enter a valid mobile number with country code.';
            }
        }
        if (!$termsAccepted) {
            $errors['termsAccepted'] = 'You must accept the Terms of Use.';
        }
        if (!$privacyAccepted) {
            $errors['privacyAccepted'] = 'You must accept the Privacy Policy.';
        }
        if (!empty($errors)) {
            jsonError('Please accept the Terms of Use and Privacy Policy to continue.', 422, $errors);
        }
        if ($normPhone !== null && UserModel::findByNormalizedPhone($pdo, $normPhone) !== null) {
            jsonError('Mobile number is already registered.', 409, [
                'phone' => 'Mobile number is already registered.',
                'code' => 'DUPLICATE_PHONE',
            ]);
        }

        $pdo->beginTransaction();
        try {
            if (UserModel::findByGoogleSub($pdo, $verified['sub']) !== null) {
                $pdo->rollBack();
                jsonError('This Google account is already registered. Please sign in instead.', 409, [
                    'code' => 'ALREADY_REGISTERED',
                ]);
            }
            if (UserModel::findByEmail($pdo, $verified['email']) !== null) {
                $pdo->rollBack();
                jsonError('An account with this email already exists. Sign in with your password, then link Google in Account Security.', 409, [
                    'code' => 'GOOGLE_LINK_REQUIRED',
                ]);
            }
            if ($normPhone !== null && UserModel::findByNormalizedPhone($pdo, $normPhone) !== null) {
                $pdo->rollBack();
                jsonError('Mobile number is already registered.', 409, [
                    'phone' => 'Mobile number is already registered.',
                    'code' => 'DUPLICATE_PHONE',
                ]);
            }

            $publicId = 'stu-' . bin2hex(random_bytes(6));
            $fullName = $verified['name'] !== '' ? $verified['name'] : 'SkillsPath Learner';
            $stmt = $pdo->prepare(
                "INSERT INTO users (
                    public_id, role, is_super_admin, full_name, email, email_verified_at,
                    google_sub, password_hash, passwordless_enabled, auth_provider, signup_method,
                    country_code, phone, mobile_verified_at, normalized_phone, verified_phone_key,
                    status, terms_accepted_at, last_login_at
                 ) VALUES (
                    :pid, 'student', 0, :name, :email, UTC_TIMESTAMP(),
                    :gsub, '', 0, 'google', 'google',
                    :cc, :phone, NULL, :norm_phone, NULL,
                    'active', UTC_TIMESTAMP(), UTC_TIMESTAMP()
                 )"
            );
            $stmt->execute([
                ':pid' => $publicId,
                ':name' => $fullName,
                ':email' => strtolower($verified['email']),
                ':gsub' => $verified['sub'],
                ':cc' => $countryCode,
                ':phone' => $phone,
                ':norm_phone' => $normPhone,
            ]);
            $newUserId = (int) $pdo->lastInsertId();
            $pdo->commit();

            $csrfToken = issueAuthSession($pdo, $newUserId, false, false, true);
            $publicUser = UserModel::findPublicById($pdo, $newUserId);

            AuditLogModel::record(
                $pdo,
                'candidate.signup_completed',
                'success',
                $newUserId,
                $verified['email'],
                'student',
                'user',
                $publicId,
                ['method' => 'google']
            );

            jsonSuccess('Google account registered and signed in successfully.', [
                'activated' => true,
                'completed' => true,
                'user' => $publicUser ? UserModel::toApiResponse($publicUser) : null,
                'completion' => $publicUser ? UserModel::computeCompletion($publicUser) : null,
                'csrfToken' => $csrfToken,
                'intendedProgrammeId' => $intendedProg !== '' ? $intendedProg : null,
                'redirectTo' => $redirectTo !== '' ? $redirectTo : null,
            ], 201);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    if ($action === 'start_mobile') {
        $countryCode = normalizeCountryCode((string) ($input['countryCode'] ?? 'IN'));
        $phone = cleanString($input['phone'] ?? '', 30);
        $intendedProg = cleanString($input['intendedProgrammeId'] ?? '', 80);
        $redirectTo = cleanString($input['redirectTo'] ?? '', 255);

        $normPhone = normalizePhoneNumber($countryCode, $phone);
        if ($normPhone === null) {
            jsonError('Please enter a valid mobile number with country code.', 422, [
                'phone' => 'Invalid mobile number.',
            ]);
        }
        if (UserModel::findByNormalizedPhone($pdo, $normPhone) !== null) {
            jsonError('Mobile number is already registered.', 409, [
                'phone' => 'Mobile number is already registered.',
                'code' => 'DUPLICATE_PHONE',
            ]);
        }

        $flowPid = generatePublicId('reg');
        $expiresAt = gmdate('Y-m-d H:i:s', time() + 3600);
        $pdo->prepare(
            "INSERT INTO auth_pending_signups (
                public_id, signup_method, country_code, phone, normalized_phone,
                intended_programme_id, redirect_to, status, expires_at
             ) VALUES (
                :pid, 'mobile', :cc, :phone, :norm_phone, :prog, :redir, 'in_progress', :exp
             )"
        )->execute([
            ':pid' => $flowPid,
            ':cc' => $countryCode,
            ':phone' => $phone,
            ':norm_phone' => $normPhone,
            ':prog' => $intendedProg !== '' ? $intendedProg : null,
            ':redir' => $redirectTo !== '' ? $redirectTo : null,
            ':exp' => $expiresAt,
        ]);

        $smsDelivery = VerificationModel::issueCode($pdo, [
            'channel' => 'sms',
            'purpose' => 'signup_mobile',
            'targetValue' => $normPhone,
            'recipientName' => 'Learner',
            'ipAddress' => $ip,
            'purposeLabel' => 'mobile verification',
        ]);

        $flow = fetchActiveFlow($pdo, $flowPid);
        $mobMsg = !empty($smsDelivery['sent'])
            ? 'Mobile OTP sent. Enter the 6-digit code to continue.'
            : 'Mobile registration started, but SMS OTP delivery could not be completed. Check delivery status below.';
        jsonSuccess($mobMsg, formatFlowResponse($flow, ['sms' => $smsDelivery]), 201);
    }

    if ($action === 'complete_mobile_profile') {
        $flowId = cleanString($input['flowId'] ?? '', 40);
        $flow = fetchActiveFlow($pdo, $flowId);
        if (!$flow || $flow['signup_method'] !== 'mobile') {
            jsonError('Active mobile registration session not found.', 404);
        }
        if (empty($flow['mobile_verified_at'])) {
            jsonError('Please verify your mobile number before completing your profile.', 422);
        }

        $fullName = cleanString($input['fullName'] ?? '', 120);
        $email = strtolower(cleanString($input['email'] ?? '', 191));
        $passwordless = !empty($input['passwordless']);
        $password = (string) ($input['password'] ?? '');
        $confirmPassword = (string) ($input['confirmPassword'] ?? '');
        $termsAccepted = !empty($input['termsAccepted']);

        $errors = [];
        if (mb_strlen($fullName, 'UTF-8') < 2) {
            $errors['fullName'] = 'Full name must be at least 2 characters.';
        }
        if (!isValidEmailAddress($email)) {
            $errors['email'] = 'Please enter a valid email address.';
        }
        if (!$passwordless) {
            $pwErr = validatePasswordStrength($password);
            if ($pwErr !== null) {
                $errors['password'] = $pwErr;
            }
            if ($confirmPassword === '' || $password !== $confirmPassword) {
                $errors['confirmPassword'] = 'Passwords do not match.';
            }
        }
        if (!$termsAccepted) {
            $errors['termsAccepted'] = 'You must accept the Terms of Use and Privacy Policy.';
        }
        if (!empty($errors)) {
            jsonError('Please review the highlighted profile fields.', 422, $errors);
        }

        if (UserModel::findByEmail($pdo, $email) !== null) {
            jsonError('An account with this email address already exists.', 409, [
                'email' => 'Email address is already registered.',
                'code' => 'DUPLICATE_EMAIL',
            ]);
        }

        $pwHash = $passwordless ? '' : password_hash($password, PASSWORD_DEFAULT);
        $pdo->prepare(
            "UPDATE auth_pending_signups
             SET full_name = :name, email = :email, email_verified_at = NULL,
                 password_hash = :pwhash, passwordless_enabled = :pwless,
                 terms_accepted_at = UTC_TIMESTAMP()
             WHERE id = :id"
        )->execute([
            ':name' => $fullName,
            ':email' => $email,
            ':pwhash' => $pwHash,
            ':pwless' => $passwordless ? 1 : 0,
            ':id' => (int) $flow['id'],
        ]);

        $emailDelivery = VerificationModel::issueCode($pdo, [
            'channel' => 'email',
            'purpose' => 'signup_email',
            'targetValue' => $email,
            'recipientName' => $fullName,
            'ipAddress' => $ip,
            'purposeLabel' => 'email verification',
        ]);

        $updatedFlow = fetchActiveFlow($pdo, $flowId);
        $profMsg = !empty($emailDelivery['sent'])
            ? 'Profile saved. Verify the email code sent to your inbox to activate your account.'
            : 'Profile saved, but email verification delivery could not be completed. Check delivery status below.';
        jsonSuccess($profMsg, formatFlowResponse($updatedFlow, [
            'email' => $emailDelivery,
        ]));
    }

    if ($action === 'verify_code') {
        $flowId = cleanString($input['flowId'] ?? '', 40);
        $channel = strtolower(cleanString($input['channel'] ?? '', 10));
        $code = cleanString($input['code'] ?? '', 16);

        $flow = fetchActiveFlow($pdo, $flowId);
        if (!$flow) {
            jsonError('Registration session not found or expired.', 404);
        }
        if (!in_array($channel, ['email', 'sms'], true)) {
            jsonError('Invalid verification channel.', 422);
        }

        $purpose = $channel === 'email' ? 'signup_email' : 'signup_mobile';
        $target = $channel === 'email' ? (string) $flow['email'] : (string) $flow['normalized_phone'];
        if ($target === '') {
            jsonError('No contact target found for this verification channel.', 422);
        }

        $res = VerificationModel::verifyCode($pdo, $channel, $purpose, $target, $code);
        if (empty($res['ok'])) {
            $fieldKey = $channel === 'email' ? 'emailOtp' : 'smsOtp';
            jsonError((string) $res['message'], 422, [
                $fieldKey => $res['message'],
                'code' => $res['message'],
                'reason' => $res['code'] ?? '',
            ]);
        }

        $col = $channel === 'email' ? 'email_verified_at' : 'mobile_verified_at';
        $pdo->prepare("UPDATE auth_pending_signups SET {$col} = UTC_TIMESTAMP() WHERE id = :id")
            ->execute([':id' => (int) $flow['id']]);

        $updatedFlow = fetchActiveFlow($pdo, $flowId);
        $finalized = $updatedFlow ? tryFinalizeSignupFlow($pdo, $updatedFlow) : null;

        if ($finalized !== null) {
            jsonSuccess('Account verified and activated successfully.', array_merge(
                formatFlowResponse($updatedFlow),
                $finalized
            ));
        }

        jsonSuccess(
            $channel === 'email' ? 'Email verified successfully.' : 'Mobile number verified successfully.',
            array_merge(formatFlowResponse($updatedFlow), ['activated' => false])
        );
    }

    if ($action === 'resend_code') {
        $flowId = cleanString($input['flowId'] ?? '', 40);
        $channel = strtolower(cleanString($input['channel'] ?? '', 10));
        $flow = fetchActiveFlow($pdo, $flowId);
        if (!$flow || !in_array($channel, ['email', 'sms'], true)) {
            jsonError('Active registration session or channel not found.', 404);
        }

        $target = $channel === 'email' ? (string) $flow['email'] : (string) $flow['normalized_phone'];
        if ($target === '') {
            jsonError('Contact details must be provided before sending a verification code.', 422);
        }

        $delivery = VerificationModel::issueCode($pdo, [
            'channel' => $channel,
            'purpose' => $channel === 'email' ? 'signup_email' : 'signup_mobile',
            'targetValue' => $target,
            'recipientName' => $flow['full_name'] ?: 'Learner',
            'ipAddress' => $ip,
            'purposeLabel' => $channel === 'email' ? 'email verification' : 'mobile verification',
        ]);
        if (empty($delivery['ok'])) {
            jsonError((string) $delivery['message'], otpDeliveryErrorStatus($delivery), [
                'cooldownRemaining' => $delivery['cooldownRemaining'] ?? 0,
                'code' => $delivery['code'] ?? 'RESEND_BLOCKED',
                'delivery' => [$channel => $delivery],
            ]);
        }

        jsonSuccess('Verification code resent.', [
            'flowId' => $flowId,
            'channel' => $channel,
            'delivery' => [$channel => $delivery],
        ]);
    }

    if ($action === 'change_contact') {
        $flowId = cleanString($input['flowId'] ?? '', 40);
        $channel = strtolower(cleanString($input['channel'] ?? '', 10));
        $flow = fetchActiveFlow($pdo, $flowId);
        if (!$flow || !in_array($channel, ['email', 'sms'], true)) {
            jsonError('Active registration session not found.', 404);
        }

        if ($channel === 'email') {
            if ($flow['signup_method'] === 'google') {
                jsonError('Google-verified email cannot be changed during Google signup.', 422);
            }
            $newEmail = strtolower(cleanString($input['email'] ?? '', 191));
            if (!isValidEmailAddress($newEmail)) {
                jsonError('Please enter a valid email address.', 422, ['email' => 'Invalid email address.']);
            }
            if (UserModel::findByEmail($pdo, $newEmail) !== null) {
                jsonError('An account with this email address already exists.', 409, ['email' => 'Email already registered.']);
            }
            $pdo->prepare('UPDATE auth_pending_signups SET email = :e, email_verified_at = NULL WHERE id = :id')
                ->execute([':e' => $newEmail, ':id' => (int) $flow['id']]);
            $delivery = VerificationModel::issueCode($pdo, [
                'channel' => 'email',
                'purpose' => 'signup_email',
                'targetValue' => $newEmail,
                'recipientName' => $flow['full_name'] ?: 'Learner',
                'ipAddress' => $ip,
                'purposeLabel' => 'email verification',
            ]);
            $updatedFlow = fetchActiveFlow($pdo, $flowId);
            jsonSuccess('Email updated. A new verification code has been issued.', formatFlowResponse($updatedFlow, ['email' => $delivery]));
        }

        $countryCode = normalizeCountryCode((string) ($input['countryCode'] ?? $flow['country_code'] ?? 'IN'));
        $phone = cleanString($input['phone'] ?? '', 30);
        $normPhone = normalizePhoneNumber($countryCode, $phone);
        if ($normPhone === null) {
            jsonError('Please enter a valid mobile number.', 422, ['phone' => 'Invalid mobile number.']);
        }
        if (UserModel::findByNormalizedPhone($pdo, $normPhone) !== null) {
            jsonError('An account with this mobile number already exists.', 409, ['phone' => 'Mobile already registered.']);
        }
        $pdo->prepare(
            'UPDATE auth_pending_signups SET country_code = :cc, phone = :p, normalized_phone = :np, mobile_verified_at = NULL WHERE id = :id'
        )->execute([
            ':cc' => $countryCode,
            ':p' => $phone,
            ':np' => $normPhone,
            ':id' => (int) $flow['id'],
        ]);
        $delivery = VerificationModel::issueCode($pdo, [
            'channel' => 'sms',
            'purpose' => 'signup_mobile',
            'targetValue' => $normPhone,
            'recipientName' => $flow['full_name'] ?: 'Learner',
            'ipAddress' => $ip,
            'purposeLabel' => 'mobile verification',
        ]);
        $updatedFlow = fetchActiveFlow($pdo, $flowId);
        jsonSuccess('Mobile number updated. A new verification code has been issued.', formatFlowResponse($updatedFlow, ['sms' => $delivery]));
    }

    jsonError('Unsupported signup action.', 400);
} catch (DomainException $e) {
    $code = (int) $e->getCode();
    jsonError($e->getMessage(), in_array($code, [403, 404, 409, 422], true) ? $code : 422);
} catch (Throwable $e) {
    error_log('[auth/signup] Error: ' . $e->getMessage());
    jsonError('Registration service is temporarily unavailable.', 503);
}
