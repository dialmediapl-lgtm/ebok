<?php
header("Content-Type: application/json");
include "config.php";

$customerId = $_GET['id'];

$sql = "SELECT id, subject, cdate FROM rtickets WHERE customerid = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $customerId);
$stmt->execute();

$result = $stmt->get_result();

$tickets = [];

while ($row = $result->fetch_assoc()) {
    $tickets[] = $row;
}

echo json_encode($tickets);
