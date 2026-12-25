<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__, 2);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/ReceiptModel.php';
require_once $rootDir . '/models/PaymentVerificationHistoryModel.php';

applyCorsHeaders();
$method = requireMethod('GET', 'POST', 'PATCH');

try {
    $pdo = getDbConnection();
    $superAdmin = requireSuperAdmin($pdo);

    if ($method === 'GET') {
        $receiptId = cleanString($_GET['id'] ?? '', 40);
        $format = strtolower(cleanString($_GET['format'] ?? 'json', 20));

        if ($receiptId !== '') {
            $receipt = ReceiptModel::findByPublicId($pdo, $receiptId);
            if (!$receipt) {
                jsonError('Official payment receipt not found.', 404);
            }
            if ($format === 'html') {
                header('Content-Type: text/html; charset=utf-8');
                header('Content-Disposition: inline; filename="' . preg_replace('/[^A-Za-z0-9\-]/', '', $receipt['receiptNumber']) . '.html"');
                echo ReceiptModel::renderPrintableHtml($receipt);
                exit;
            }
            $history = !empty($receipt['paymentId'])
                ? PaymentVerificationHistoryModel::listForPaymentPublicId($pdo, (string) $receipt['paymentId'])
                : [];
            jsonSuccess('Official payment receipt loaded.', [
                'receipt' => $receipt,
                'verificationHistory' => $history,
            ]);
        }

        $status = strtolower(cleanString($_GET['status'] ?? '', 20));
        $universityId = cleanString($_GET['universityId'] ?? '', 40);
        $receipts = ReceiptModel::listAllForAdmin($pdo, [
            'status' => $status,
            'universityId' => $universityId,
        ]);

        jsonSuccess('Official payment receipts loaded.', [
            'receipts' => $receipts,
            'count' => count($receipts),
        ]);
    }

    $input = readJsonBody();
    $action = strtolower(cleanString($input['action'] ?? 'adjust_status', 40));
    if ($action !== 'adjust_status') {
        jsonError('Unsupported receipt management action.', 400);
    }

    $receiptId = cleanString($input['receiptId'] ?? '', 40);
    $newStatus = strtolower(cleanString($input['status'] ?? '', 30));
    $note = cleanString($input['adjustmentNote'] ?? ($input['note'] ?? ($input['reason'] ?? '')), 500);
    $adjType = strtolower(cleanString($input['adjustmentType'] ?? 'administrative_adjustment', 60));
    $idempotencyKey = cleanString($input['idempotencyKey'] ?? '', 80);

    if ($receiptId === '' || $newStatus === '') {
        jsonError('Receipt ID and target status are required.', 422);
    }

    try {
        $updated = ReceiptModel::updateAdjustmentStatus(
            $pdo,
            $receiptId,
            $newStatus,
            (int) $superAdmin['dbId'],
            $note,
            $adjType,
            $idempotencyKey !== '' ? $idempotencyKey : null
        );
        jsonSuccess("Receipt status updated to {$newStatus}.", ['receipt' => $updated]);
    } catch (RuntimeException $e) {
        $code = (int) $e->getCode();
        $httpStatus = in_array($code, [403, 404, 409, 422], true) ? $code : 422;
        jsonError($e->getMessage(), $httpStatus);
    }
} catch (Throwable $e) {
    error_log('[admin/receipts] ' . $e->getMessage());
    jsonError('Receipts administration service is temporarily unavailable.', 503);
}
