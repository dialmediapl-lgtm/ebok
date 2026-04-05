<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include "config.php";
include "auth.php";

$token = getBearerToken();

if (!$token) {
    http_response_code(400);
    echo json_encode(["error" => "Brak tokenu"]);
    exit;
}

$stmt = $conn->prepare("DELETE FROM ebok_sessions WHERE token = ?");

if (!$stmt) {
    http_response_code(500);
    echo json_encode(["error" => "Błąd prepare", "details" => $conn->error]);
    exit;
}

$stmt->bind_param("s", $token);
$stmt->execute();

echo json_encode(["success" => true]);
