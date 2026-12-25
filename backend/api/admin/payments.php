<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/PaymentModel.php';
require_once $rootDir . '/models/PaymentVerificationHistoryModel.php';
require_once $rootDir . '/models/ReceiptModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST');

try {
    $pdo = getDbConnection();
    $superAdmin = requireSuperAdmin($pdo);

    if ($method === 'GET') {
        $report = strtolower(cleanString($_GET['report'] ?? '', 30));
        if ($report === 'summary') {
            jsonSuccess('Financial report loaded.', [
                'financialSummary' => PaymentModel::getFinancialSummaryForAdmin($pdo),
            ]);
        }

        $paymentId = cleanString($_GET['id'] ?? '', 40);
        if ($paymentId !== '') {
            $payment = PaymentModel::findByPublicId($pdo, $paymentId);
            if (!$payment) {
                jsonError('Payment record not found.', 404);
            }
            $history = PaymentVerificationHistoryModel::listForPaymentPublicId($pdo, $paymentId);
            $receipt = !empty($payment['receiptId'])
                ? ReceiptModel::findByPublicId($pdo, (string) $payment['receiptId'])
                : null;
            jsonSuccess('Payment detail loaded.', [
                'payment' => $payment,
                'verificationHistory' => $history,
                'receipt' => $receipt,
            ]);
        }

        jsonSuccess('Payments administration data loaded.', [
            'payments' => PaymentModel::listAllForAdmin($pdo),
            'unpaidApprovedApplications' => PaymentModel::listUnpaidApprovedForAdmin($pdo),
            'verificationHistory' => PaymentVerificationHistoryModel::listAllForAdmin($pdo, 100),
            'financialSummary' => PaymentModel::getFinancialSummaryForAdmin($pdo),
        ]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? '', 40));
    $paymentId = cleanString($input['paymentId'] ?? '', 40);
    $note = cleanString($input['verificationNote'] ?? ($input['note'] ?? ''), 255);

    if ($paymentId === '') {
        jsonError('Payment ID is required.', 422, ['paymentId' => 'Missing payment ID.']);
    }

    try {
        if ($action === 'verify_payment') {
            $verified = PaymentModel::verifyPayment(
                $pdo,
                $paymentId,
                (int) $superAdmin['dbId'],
                (string) ($superAdmin['fullName'] ?? 'SkillsPath Super Admin'),
                $note
            );
            jsonSuccess('Payment verified and enrollment activated.', $verified);
        }

        if ($action === 'reject_payment') {
            $rejected = PaymentModel::rejectPayment(
                $pdo,
                $paymentId,
                (int) $superAdmin['dbId'],
                (string) ($superAdmin['fullName'] ?? 'SkillsPath Super Admin'),
                $note
            );
            jsonSuccess('Payment marked as failed.', $rejected);
        }

        if ($action === 'refund_payment') {
            $refunded = PaymentModel::refundPayment(
                $pdo,
                $paymentId,
                (int) $superAdmin['dbId'],
                (string) ($superAdmin['fullName'] ?? 'SkillsPath Super Admin'),
                $note
            );
            jsonSuccess('Payment refunded and access revoked.', $refunded);
        }

        jsonError('Unsupported payment administration action.', 400);
    } catch (DomainException | RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus);
    }
} catch (Throwable $e) {
    error_log('[admin/payments] ' . $e->getMessage());
    jsonError('Payments administration service is temporarily unavailable.', 503);
}
