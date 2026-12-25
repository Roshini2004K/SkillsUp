<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/env.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/mailer.php';
require_once $rootDir . '/helpers/sms.php';
require_once $rootDir . '/helpers/phone.php';

applyCorsHeaders();
requireMethod('GET');

$googleClientId = trim((string) envValue('GOOGLE_CLIENT_ID', ''));

jsonSuccess('Authentication capabilities loaded.', [
    'googleConfigured' => $googleClientId !== '',
    'googleReady' => $googleClientId !== '',
    'googleClientId' => $googleClientId !== '' ? $googleClientId : null,
    'smtpConfigured' => Mailer::isConfigured(),
    'emailOtpReady' => Mailer::isConfigured(),
    'smsConfigured' => SmsProvider::isConfigured(),
    'mobileOtpReady' => SmsProvider::isConfigured(),
    'smsProvider' => SmsProvider::config()['provider'],
    'dialCodes' => getCountryDialCodeMap(),
]);
