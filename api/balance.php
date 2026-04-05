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

$sql = "
    SELECT ROUND(SUM(value), 2) AS balance
    FROM customercash
    WHERE customerid = ?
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
$row = $result->fetch_assoc();

echo json_encode([
    "balance" => $row && $row["balance"] !== null ? (float)$row["balance"] : 0.0
], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
