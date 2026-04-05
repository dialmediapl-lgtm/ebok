<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

include "config.php";
include "auth.php";

$customerId = requireAuth($conn);

/*
DOSTOSUJ TUTAJ MAPOWANIE TYPÓW, jeśli trzeba:
type = 1 -> faktura
type = 2 -> rozliczenie
Jeśli u Ciebie jest odwrotnie, zamień 1 z 2.
*/
$invoiceType = 1;
$settlementType = 2;

// saldo
$balance = 0.0;
$stmt = $conn->prepare("
    SELECT ROUND(COALESCE(SUM(value), 0), 2) AS balance
    FROM customercash
    WHERE customerid = ?
");
$stmt->bind_param("i", $customerId);
$stmt->execute();
$res = $stmt->get_result();
$row = $res->fetch_assoc();
if ($row && $row['balance'] !== null) {
    $balance = (float)$row['balance'];
}

// liczniki dokumentów - TYLKO z documents, bez cash
$stmt = $conn->prepare("
    SELECT
        COUNT(DISTINCT CASE WHEN type = ? THEN id END) AS invoice_total,
        COUNT(DISTINCT CASE WHEN type = ? AND closed = 1 THEN id END) AS invoice_paid,
        COUNT(DISTINCT CASE WHEN type = ? AND closed = 0 THEN id END) AS invoice_unpaid,
        COUNT(DISTINCT CASE WHEN type = ? THEN id END) AS settlement_total
    FROM documents
    WHERE customerid = ?
");
$stmt->bind_param("iiiii", $invoiceType, $invoiceType, $invoiceType, $settlementType, $customerId);
$stmt->execute();
$res = $stmt->get_result();
$counts = $res->fetch_assoc();

// ostatnia faktura z kwotą
$stmt = $conn->prepare("
    SELECT
        d.id,
        d.number,
        d.fullnumber,
        d.cdate,
        d.closed,
        d.type,
        ROUND(COALESCE(SUM(c.value), 0), 2) AS amount
    FROM documents d
    LEFT JOIN cash c ON c.docid = d.id AND c.customerid = d.customerid
    WHERE d.customerid = ? AND d.type = ?
    GROUP BY d.id, d.number, d.fullnumber, d.cdate, d.closed, d.type
    ORDER BY d.cdate DESC
    LIMIT 1
");
$stmt->bind_param("ii", $customerId, $invoiceType);
$stmt->execute();
$res = $stmt->get_result();
$lastInvoice = $res->fetch_assoc();

$out = [
    "balance" => $balance,
    "invoice_total" => (int)($counts["invoice_total"] ?? 0),
    "invoice_paid" => (int)($counts["invoice_paid"] ?? 0),
    "invoice_unpaid" => (int)($counts["invoice_unpaid"] ?? 0),
    "settlement_total" => (int)($counts["settlement_total"] ?? 0),
    "last_invoice" => $lastInvoice ? [
        "id" => (int)$lastInvoice["id"],
        "number" => $lastInvoice["fullnumber"] ? $lastInvoice["fullnumber"] : $lastInvoice["number"],
        "date" => date("d.m.Y", $lastInvoice["cdate"]),
        "status" => ((int)$lastInvoice["closed"] === 1 ? "Opłacona" : "Do zapłaty"),
        "type" => (int)$lastInvoice["type"],
        "amount" => abs((float)$lastInvoice["amount"]),
    ] : null,
];

echo json_encode($out, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
