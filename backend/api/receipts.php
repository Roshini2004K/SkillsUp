<?php

declare(strict_types=1);

$rootDir = dirname(__DIR__);
require_once $rootDir . '/config/cors.php';
require_once $rootDir . '/config/database.php';
require_once $rootDir . '/helpers/response.php';
require_once $rootDir . '/helpers/validation.php';
require_once $rootDir . '/middleware/auth.php';
require_once $rootDir . '/models/ReceiptModel.php';

applyCorsHeaders();
requireMethod('GET');

try {
    $pdo = getDbConnection();
    $candidate = requireRole($pdo, ['student']);
    $userId = (int) $candidate['dbId'];

    $receiptId = cleanString($_GET['id'] ?? '', 40);
    $format = strtolower(cleanString($_GET['format'] ?? 'json', 20));

    if ($receiptId !== '') {
        $receipt = ReceiptModel::findByPublicId($pdo, $receiptId, $userId);
        if (!$receipt) {
            jsonError('Official payment receipt not found.', 404);
        }
        if ($format === 'html') {
            header('Content-Type: text/html; charset=utf-8');
            header('Content-Disposition: inline; filename="' . preg_replace('/[^A-Za-z0-9\-]/', '', $receipt['receiptNumber']) . '.html"');
            echo ReceiptModel::renderPrintableHtml($receipt);
            exit;
        }
        jsonSuccess('Official payment receipt loaded successfully.', [
            'receipt' => $receipt,
        ]);
    }

    $receipts = ReceiptModel::listForUser($pdo, $userId);
    jsonSuccess('Official payment receipts loaded successfully.', [
        'receipts' => $receipts,
        'count' => count($receipts),
    ]);
} catch (Throwable $e) {
    error_log('[receipts] ' . $e->getMessage());
    jsonError('Receipts service is temporarily unavailable.', 503);
}
