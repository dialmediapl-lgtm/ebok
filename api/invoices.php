<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include "config.php";
include "auth.php";

$customerId = requireAuth($conn);

$sql = "SELECT id, number, fullnumber, cdate, paytime, closed, type
        FROM documents
        WHERE customerid = ?
        ORDER BY cdate DESC
        LIMIT 20";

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
$invoices = [];

while ($row = $result->fetch_assoc()) {
    $invoices[] = [
        "id" => (int)$row["id"],
        "number" => $row["fullnumber"] ? $row["fullnumber"] : $row["number"],
        "date" => date("d.m.Y", $row["cdate"]),
        "paytime" => (int)$row["paytime"],
        "closed" => (int)$row["closed"],
        "type" => (int)$row["type"],
        "status" => ((int)$row["closed"] === 1 ? "Opłacona" : "Do zapłaty")
    ];
}

echo json_encode($invoices, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
