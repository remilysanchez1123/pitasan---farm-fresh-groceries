<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
  $user = require_auth($pdo);
  $body = read_json_body();
  $productId = trim((string) ($body['productId'] ?? ''));
  $name = trim((string) ($body['name'] ?? ''));
  $displayLabel = trim((string) ($body['displayLabel'] ?? $name));
  $price = (float) ($body['price'] ?? 0);
  $image = trim((string) ($body['image'] ?? ''));
  $unit = trim((string) ($body['unit'] ?? 'per pack'));
  $quantity = (int) ($body['quantity'] ?? 1);

  if ($productId === '' || $name === '') {
    json_error('Invalid cart item.', 400);
  }

  if ($quantity <= 0) {
    $del = $pdo->prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?');
    $del->execute([$user['uid'], $productId]);
    json_ok(['ok' => true]);
  }

  $stmt = $pdo->prepare(
    'INSERT INTO cart_items (user_id, product_id, name, display_label, price, image, unit, quantity, updated_at_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       display_label = VALUES(display_label),
       price = VALUES(price),
       image = VALUES(image),
       unit = VALUES(unit),
       quantity = VALUES(quantity),
       updated_at_ms = VALUES(updated_at_ms)'
  );
  $stmt->execute([$user['uid'], $productId, $name, $displayLabel, $price, $image, $unit, $quantity, now_ms()]);
  json_ok(['ok' => true]);
}

if ($method === 'DELETE') {
  $user = require_auth($pdo);
  $productId = trim((string) ($_GET['productId'] ?? ''));
  if ($productId === '') {
    json_error('Missing productId.', 400);
  }
  $stmt = $pdo->prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?');
  $stmt->execute([$user['uid'], $productId]);
  json_ok(['ok' => true]);
}

json_error('Method not allowed', 405);
