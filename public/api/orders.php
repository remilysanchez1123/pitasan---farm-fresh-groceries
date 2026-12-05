<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'POST') {
  json_error('Method not allowed', 405);
}

$user = require_active_user($pdo);
$body = read_json_body();

if (($body['action'] ?? '') === 'cancel') {
  $orderId = trim((string) ($body['orderId'] ?? ''));
  if ($orderId === '') {
    json_error('Missing orderId.', 400);
  }

  $sel = $pdo->prepare('SELECT id, status, payment_status FROM orders WHERE id = ? AND user_id = ? LIMIT 1');
  $sel->execute([$orderId, $user['uid']]);
  $ord = $sel->fetch();
  if (!$ord) {
    json_error('Order not found.', 404);
  }
  if (($ord['status'] ?? '') !== 'pending') {
    json_error('Only pending orders can be cancelled.', 400);
  }

  $now = now_ms();
  $nextPaymentStatus = ($ord['payment_status'] ?? '') === 'pending_payment'
    ? 'cancelled'
    : (string) ($ord['payment_status'] ?? 'unpaid');
  $shortId = substr($orderId, -6);

  $pdo->beginTransaction();
  try {
    $upd = $pdo->prepare(
      'UPDATE orders SET status = ?, payment_status = ?, updated_at_ms = ? WHERE id = ? AND user_id = ? AND status = ?'
    );
    $upd->execute(['cancelled', $nextPaymentStatus, $now, $orderId, $user['uid'], 'pending']);
    if ($upd->rowCount() === 0) {
      $pdo->rollBack();
      json_error('Only pending orders can be cancelled.', 400);
    }

    $notif = $pdo->prepare(
      'INSERT INTO order_notifications (notification_id, user_id, order_id, status, title, message, is_read, created_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
    );
    $notif->execute([
      gen_id('notif'),
      $user['uid'],
      $orderId,
      'cancelled',
      "Order #{$shortId} Cancelled",
      "Your pending order #{$shortId} has been cancelled.",
      $now,
    ]);

    $pdo->commit();
  } catch (Throwable $e) {
    $pdo->rollBack();
    json_error('Could not cancel order right now.', 500);
  }

  json_ok(['ok' => true, 'status' => 'cancelled', 'paymentStatus' => $nextPaymentStatus]);
}

[$phoneOk, $cleanPhone, $phoneErr] = validate_phone_number((string) ($body['contactPhone'] ?? ''));
if (!$phoneOk) {
  json_error($phoneErr, 400);
}

$items = $body['items'] ?? [];
if (!is_array($items) || count($items) === 0) {
  json_error('Your basket is empty.', 400);
}

$paymentMethod = ($body['paymentMethod'] ?? 'COD') === 'e-Wallet' ? 'e-Wallet' : 'COD';
$deliveryLocation = trim((string) ($body['deliveryLocation'] ?? ''));
$deliveryArea = trim((string) ($body['deliveryArea'] ?? ''));
$distanceRange = trim((string) ($body['distanceRange'] ?? ''));
$deliveryFee = max(0, (float) ($body['deliveryFee'] ?? 0));

if ($deliveryLocation === '') {
  json_error('Please select a delivery location.', 400);
}

$subtotal = 0.0;
$itemCount = 0;
$cleanItems = [];
foreach ($items as $it) {
  if (!is_array($it)) continue;
  $qty = max(1, (int) ($it['quantity'] ?? 1));
  $price = max(0, (float) ($it['price'] ?? 0));
  $name = trim((string) ($it['name'] ?? 'Produce Item'));
  $pid = trim((string) ($it['productId'] ?? 'item'));
  $subtotal += $price * $qty;
  $itemCount += $qty;
  $cleanItems[] = [
    'productId' => $pid,
    'name' => $name,
    'quantity' => $qty,
    'price' => $price,
  ];
}

if (count($cleanItems) === 0) {
  json_error('Your basket is empty.', 400);
}

$totalAmount = $subtotal + $deliveryFee;
$orderId = gen_id('ord');
$now = now_ms();

$pdo->beginTransaction();
try {
  // Orders always start as 'pending' and wait for Admin confirmation
  $ordStmt = $pdo->prepare(
    'INSERT INTO orders (id, user_id, subtotal, delivery_fee, total_amount, delivery_area, distance_range, status, item_count, payment_method, delivery_location, contact_phone, created_at_ms, updated_at_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  $ordStmt->execute([
    $orderId,
    $user['uid'],
    $subtotal,
    $deliveryFee,
    $totalAmount,
    $deliveryArea,
    $distanceRange,
    'pending',
    $itemCount,
    $paymentMethod,
    $deliveryLocation,
    $cleanPhone,
    $now,
    $now,
  ]);

  $itemStmt = $pdo->prepare(
    'INSERT INTO order_items (order_id, product_id, name, quantity, price) VALUES (?, ?, ?, ?, ?)'
  );
  foreach ($cleanItems as $ci) {
    $itemStmt->execute([$orderId, $ci['productId'], $ci['name'], $ci['quantity'], $ci['price']]);
  }

  // Clear shopper cart
  $clrStmt = $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?');
  $clrStmt->execute([$user['uid']]);

  // Save contact phone back to user profile if empty
  if ($user['phoneNumber'] === '') {
    $phStmt = $pdo->prepare('UPDATE users SET phone_number = ?, updated_at_ms = ? WHERE uid = ?');
    $phStmt->execute([$cleanPhone, $now, $user['uid']]);
  }

  $pdo->commit();
} catch (Throwable $e) {
  $pdo->rollBack();
  json_error('Could not place order right now.', 500);
}

json_ok([
  'order' => [
    'id' => $orderId,
    'userId' => $user['uid'],
    'subtotal' => $subtotal,
    'deliveryFee' => $deliveryFee,
    'totalAmount' => $totalAmount,
    'deliveryArea' => $deliveryArea,
    'distanceRange' => $distanceRange,
    'status' => 'pending',
    'itemCount' => $itemCount,
    'paymentMethod' => $paymentMethod,
    'paymentStatus' => 'unpaid',
    'mayaCheckoutId' => '',
    'mayaRequestRef' => '',
    'mayaPaymentChannel' => '',
    'deliveryLocation' => $deliveryLocation,
    'contactPhone' => $cleanPhone,
    'createdAtMs' => $now,
    'items' => $cleanItems,
  ],
], 201);
