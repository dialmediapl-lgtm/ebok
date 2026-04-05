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

$statusFilter = isset($_GET['status']) ? $_GET['status'] : 'all';
$kindFilter = isset($_GET['kind']) ? $_GET['kind'] : 'invoice';

$where = " WHERE d.customerid = ? ";

// status
if ($statusFilter === 'paid') {
    $where .= " AND d.closed = 1 ";
} elseif ($statusFilter === 'unpaid') {
    $where .= " AND d.closed = 0 ";
}

// rodzaj dokumentu
// DOSTOSUJ TYLKO TUTAJ, jeśli typy są odwrotnie:
// type=1 -> faktury
// type=2 -> rozliczenia
if ($kindFilter === 'invoice') {
    $where .= " AND d.type = 1 ";
} elseif ($kindFilter === 'settlement') {
    $where .= " AND d.type = 2 ";
}

$sql = "
    SELECT
        d.id,
        d.number,
        d.fullnumber,
        d.cdate,
        d.paytime,
        d.closed,
        d.type,
        ROUND(COALESCE(SUM(c.value), 0), 2) AS amount
    FROM documents d
    LEFT JOIN cash c ON c.docid = d.id AND c.customerid = d.customerid
    $where
    GROUP BY d.id, d.number, d.fullnumber, d.cdate, d.paytime, d.closed, d.type
    ORDER BY d.cdate DESC
    LIMIT 100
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

if (!$stmt->execute()) {
    http_response_code(500);
    echo json_encode([
        "error" => "Błąd execute",
        "details" => $stmt->error
    ]);
    exit;
}

$result = $stmt->get_result();
$rows = [];

while ($row = $result->fetch_assoc()) {
    $amount = $row["amount"] !== null ? (float)$row["amount"] : 0.0;

    $rows[] = [
        "id" => (int)$row["id"],
        "number" => $row["fullnumber"] ? $row["fullnumber"] : $row["number"],
        "date" => date("d.m.Y", $row["cdate"]),
        "paytime" => (int)$row["paytime"],
        "closed" => (int)$row["closed"],
        "type" => (int)$row["type"],
        "status" => ((int)$row["closed"] === 1 ? "Opłacona" : "Do zapłaty"),
        "amount" => abs($amount)
    ];
}

echo json_encode($rows, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
