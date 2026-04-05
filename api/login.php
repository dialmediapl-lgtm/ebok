<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

include "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$login = trim($data['login'] ?? '');
$password = trim($data['password'] ?? '');

if ($login === '' || $password === '') {
    http_response_code(400);
    echo json_encode(["error" => "Brak loginu lub hasła"]);
    exit;
}

$customerId = (int)$login;

$sql = "SELECT id, name, lastname, email, pin
        FROM customers
        WHERE id = ?
        LIMIT 1";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(["error" => "Błąd prepare", "details" => $conn->error]);
    exit;
}

$stmt->bind_param("i", $customerId);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();

if (!$user) {
    http_response_code(401);
    echo json_encode(["error" => "Nie znaleziono klienta"]);
    exit;
}

if ((string)$user['pin'] !== (string)$password) {
    http_response_code(401);
    echo json_encode(["error" => "Nieprawidłowy PIN"]);
    exit;
}

$token = bin2hex(random_bytes(32));
$createdAt = time();
$expiresAt = time() + (60 * 60 * 24);
$ip = $_SERVER['REMOTE_ADDR'] ?? '';
$userAgent = $_SERVER['HTTP_USER_AGENT'] ?? '';

$insert = $conn->prepare("
    INSERT INTO ebok_sessions (customerid, token, ip_address, user_agent, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
");

if (!$insert) {
    http_response_code(500);
    echo json_encode(["error" => "Błąd prepare sesji", "details" => $conn->error]);
    exit;
}

$insert->bind_param("isssii", $customerId, $token, $ip, $userAgent, $expiresAt, $createdAt);
$insert->execute();

echo json_encode([
    "token" => $token,
    "user" => [
        "id" => (int)$user["id"],
        "name" => $user["name"],
        "lastname" => $user["lastname"],
        "email" => $user["email"]
    ]
], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
