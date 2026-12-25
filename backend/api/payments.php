<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/PaymentModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();
    $authUser = requireRole($pdo, ['student']);
    $userId = (int) $authUser['dbId'];

    if ($method === 'GET') {
        $paymentId = cleanString($_GET['id'] ?? '', 40);
        if ($paymentId !== '') {
            $payment = PaymentModel::findByPublicId($pdo, $paymentId, $userId);
            if (!$payment) {
                jsonError('Payment record not found.', 404);
            }
            jsonSuccess('Payment loaded successfully.', ['payment' => $payment]);
        }
        $payments = PaymentModel::listForUser($pdo, $userId);
        jsonSuccess('Payments loaded successfully.', ['payments' => $payments]);
    }

    $input = readJsonBody();
    $appId = cleanString($input['applicationId'] ?? '', 40);
    $methodName = cleanString($input['method'] ?? 'Bank Transfer / UPI Settlement', 120);
    if ($methodName === '') {
        $methodName = 'Bank Transfer / UPI Settlement';
    }

    if ($appId === '') {
        jsonError('Application ID is required.', 422, ['applicationId' => 'Application ID is required.']);
    }

    // Security rule: Ignore client-supplied pricing, amountPaid, baseFee, discount, currency, and simulate values.
    // Authoritative amounts, currency, and pending state are resolved strictly on the server.
    try {
        $result = PaymentModel::initiatePayment($pdo, $userId, $appId, $methodName);
        jsonSuccess(
            'Payment initiated and recorded as pending verification.',
            $result,
            201
        );
    } catch (DomainException | RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus, ['payment' => $e->getMessage()]);
    }
} catch (Throwable $e) {
    error_log('[payments] ' . $e->getMessage());
    jsonError('Payments service is temporarily unavailable.', 503);
}
