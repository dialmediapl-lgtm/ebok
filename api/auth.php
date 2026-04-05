<?php

function getBearerToken() {
    $headers = [];

    if (function_exists('getallheaders')) {
        $headers = getallheaders();
    }

    $authHeader = '';

    if (isset($headers['Authorization'])) {
        $authHeader = $headers['Authorization'];
    } elseif (isset($headers['authorization'])) {
        $authHeader = $headers['authorization'];
    } elseif (isset($_SERVER['HTTP_AUTHORIZATION'])) {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'];
    }

    if (!$authHeader) {
        return null;
    }

    if (preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
        return trim($matches[1]);
    }

    return null;
}

function requireAuth($conn) {
    $token = getBearerToken();

    if (!$token) {
        http_response_code(401);
        echo json_encode(["error" => "Brak tokenu"]);
        exit;
    }

    $sql = "SELECT customerid, expires_at
            FROM ebok_sessions
            WHERE token = ?
            LIMIT 1";

    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["error" => "Błąd prepare", "details" => $conn->error]);
        exit;
    }

    $stmt->bind_param("s", $token);
    $stmt->execute();
    $result = $stmt->get_result();
    $session = $result->fetch_assoc();

    if (!$session) {
        http_response_code(401);
        echo json_encode(["error" => "Nieprawidłowy token"]);
        exit;
    }

    if ((int)$session['expires_at'] < time()) {
        http_response_code(401);
        echo json_encode(["error" => "Sesja wygasła"]);
        exit;
    }

    return (int)$session['customerid'];
}
