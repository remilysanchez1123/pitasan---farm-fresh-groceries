<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
  $user = require_auth($pdo);
  $body = read_json_body();
  $label = trim((string) ($body['label'] ?? ''));
  $areaKey = trim((string) ($body['areaKey'] ?? 'victoria-tarlac'));
  $tierId = trim((string) ($body['distanceTierId'] ?? '0-3'));
  $street = trim((string) ($body['streetAddress'] ?? ''));
  $barangay = trim((string) ($body['barangay'] ?? ''));
  $city = trim((string) ($body['city'] ?? ''));
  $province = trim((string) ($body['province'] ?? ''));
  $landmark = trim((string) ($body['landmark'] ?? ''));
  $fullAddress = trim((string) ($body['fullAddress'] ?? ''));

  if ($label === '' || $street === '' || $barangay === '' || $city === '' || $province === '') {
    json_error('Please fill in Label, Street, Barangay, City, and Province.', 400);
  }
  if ($fullAddress === '') {
    $fullAddress = "{$street}, Brgy. {$barangay}, {$city}, {$province}" . ($landmark !== '' ? " ({$landmark})" : '');
  }

  $id = gen_id('addr');
  $stmt = $pdo->prepare(
    'INSERT INTO user_addresses (id, user_id, label, area_key, distance_tier_id, street_address, barangay, city, province, landmark, full_address, created_at_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  $stmt->execute([$id, $user['uid'], $label, $areaKey, $tierId, $street, $barangay, $city, $province, $landmark, $fullAddress, now_ms()]);
  json_ok(['addressId' => $id], 201);
}

if ($method === 'DELETE') {
  $user = require_auth($pdo);
  $id = trim((string) ($_GET['id'] ?? ''));
  if ($id === '') {
    json_error('Missing address id.', 400);
  }
  $stmt = $pdo->prepare('DELETE FROM user_addresses WHERE id = ? AND user_id = ?');
  $stmt->execute([$id, $user['uid']]);
  json_ok(['ok' => true]);
}

json_error('Method not allowed', 405);
