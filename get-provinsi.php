<?php
header('Content-Type: application/json');
$mysqli = new mysqli("localhost", "root", "", "data_teritori");

// cek koneksi
if ($mysqli->connect_error) {
    echo json_encode(["error" => $mysqli->connect_error]);
    exit;
}

// ambil provinsi unik dari tabel marker
$sql = "SELECT DISTINCT provinsi FROM teritory ORDER BY provinsi ASC";
$result = $mysqli->query($sql);

$provinsi = [];
while ($row = $result->fetch_assoc()) {
    $provinsi[] = $row['provinsi'];
}

echo json_encode($provinsi);
$mysqli->close();
