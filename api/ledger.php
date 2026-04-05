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

$sql = "
    SELECT
        c.id,
        c.time,
        c.value,
        c.comment,
        c.docid,
        c.userid,
        d.fullnumber,
        d.number,
        d.cdate,
        d.paytime,
        d.type,
        d.closed
    FROM cash c
    LEFT JOIN documents d ON d.id = c.docid
    WHERE c.customerid = ?
    ORDER BY c.time ASC, c.id ASC
";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode([
        "error" => "Błąd prepare",
        "details" => $conn->error
    ]);
    exit;
}

$stmt->bind_param("i", $customerId);
$stmt->execute();
$result = $stmt->get_result();

$rows = [];
$balance = 0.0;

while ($row = $result->fetch_assoc()) {
    $value = (float)$row['value'];
    $balance += $value;

    $docNumber = $row['fullnumber'] ? $row['fullnumber'] : $row['number'];

    $entryType = 'other';
    $obligation = null;
    $income = null;
    $expense = null;

    if ((int)$row['type'] === 1) {
        $entryType = 'invoice';
        $obligation = abs($value);
    } elseif ((int)$row['type'] === 2) {
        $entryType = 'settlement';
        $income = $value > 0 ? abs($value) : null;
        $expense = $value < 0 ? abs($value) : null;
    } else {
        if ($value > 0) {
            $income = abs($value);
        } elseif ($value < 0) {
            $expense = abs($value);
        }
    }

    $description = $row['comment'];
    if (!$description && $docNumber) {
        $description = 'Dokument Nr ' . $docNumber;
    }
    if (!$description) {
        $description = 'Operacja rozliczeniowa';
    }

    $rows[] = [
        "id" => (int)$row['id'],
        "docid" => $row['docid'] ? (int)$row['docid'] : null,
        "entry_type" => $entryType,
        "date" => date("Y/m/d", $row['time']),
        "payment_date" => ($row['cdate'] && $row['paytime'] !== null)
            ? date("Y/m/d", ((int)$row['cdate'] + ((int)$row['paytime'] * 86400)))
            : null,
        "user" => $row['userid'] ? 'Użytkownik #' . $row['userid'] : '-',
        "obligation" => $obligation,
        "income" => $income,
        "expense" => $expense,
        "balance_after" => round($balance, 2),
        "description" => $description,
        "document_number" => $docNumber,
        "document_type" => $row['type'] !== null ? (int)$row['type'] : null,
        "document_status" => ((int)$row['closed'] === 1 ? "Opłacona" : "Do zapłaty"),
    ];
}

$rows = array_reverse($rows);

echo json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
