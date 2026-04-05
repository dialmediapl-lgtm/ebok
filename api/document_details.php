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

if (!isset($_GET['docid'])) {
    http_response_code(400);
    echo json_encode(["error" => "Brak parametru docid"]);
    exit;
}

$docid = (int) $_GET['docid'];

$sql = "
    SELECT
        d.id,
        d.number,
        d.fullnumber,
        d.cdate,
        d.paytime,
        d.closed,
        d.type,
        d.name,
        d.address,
        d.zip,
        d.city,
        ROUND(COALESCE(SUM(c.value), 0), 2) AS amount
    FROM documents d
    LEFT JOIN cash c ON c.docid = d.id AND c.customerid = d.customerid
    WHERE d.id = ? AND d.customerid = ?
    GROUP BY d.id, d.number, d.fullnumber, d.cdate, d.paytime, d.closed, d.type,
             d.name, d.address, d.zip, d.city
    LIMIT 1
";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(["error" => "Błąd prepare", "details" => $conn->error]);
    exit;
}

$stmt->bind_param("ii", $docid, $customerId);
$stmt->execute();
$result = $stmt->get_result();
$doc = $result->fetch_assoc();

if (!$doc) {
    http_response_code(404);
    echo json_encode(["error" => "Nie znaleziono dokumentu"]);
    exit;
}

$docNumber = $doc['fullnumber'] ? $doc['fullnumber'] : $doc['number'];

$cashSql = "
    SELECT id, time, value, comment, userid
    FROM cash
    WHERE customerid = ? AND docid = ?
    ORDER BY time ASC, id ASC
";

$stmt2 = $conn->prepare($cashSql);
$stmt2->bind_param("ii", $customerId, $docid);
$stmt2->execute();
$cashResult = $stmt2->get_result();

$entries = [];
while ($row = $cashResult->fetch_assoc()) {
    $entries[] = [
        "id" => (int)$row["id"],
        "date" => date("Y/m/d", $row["time"]),
        "value" => (float)$row["value"],
        "comment" => $row["comment"],
        "user" => $row["userid"] ? 'Użytkownik #' . $row["userid"] : '-',
    ];
}

echo json_encode([
    "id" => (int)$doc["id"],
    "number" => $docNumber,
    "date" => date("Y/m/d", $doc["cdate"]),
    "payment_date" => date("Y/m/d", ((int)$doc["cdate"] + ((int)$doc["paytime"] * 86400))),
    "status" => ((int)$doc["closed"] === 1 ? "Opłacona" : "Do zapłaty"),
    "type" => (int)$doc["type"],
    "amount" => abs((float)$doc["amount"]),
    "customer_name" => $doc["name"],
    "address" => trim($doc["address"] . ', ' . $doc["zip"] . ' ' . $doc["city"]),
    "entries" => $entries
], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
