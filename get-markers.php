<?php
$koneksi = new mysqli("localhost", "root", "", "data_teritori");
if ($koneksi->connect_error) {
    die("Koneksi gagal: " . $koneksi->connect_error);
}

$sql = "SELECT * FROM teritory";
$result = $koneksi->query($sql);

$data = [];
while ($row = $result->fetch_assoc()) {
    $data[] = [
        "id" => $row['id'],
        "nama_marker" => $row['nama_marker'],
        "kategory_utama" => $row['kategory_utama'],
        "latitude" => $row['latitude'],
        "longitude" => $row['longitude'],
        "provinsi" => $row['provinsi'],
        "kabupaten" => $row['kabupaten'],
        "kecamatan" => $row['kecamatan'],
        "kelurahan" => $row['kelurahan'],
        "category" => $row['category'],
        "jam_operasional" => $row['jam_operasional'],
        "keterangan_tempat" => $row['keterangan_tempat']
    ];
}

header('Content-Type: application/json');
echo json_encode($data);
?>
