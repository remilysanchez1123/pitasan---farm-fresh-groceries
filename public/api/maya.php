<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = (string) ($_GET['action'] ?? '');

function maya_request(string $method, string $path, string $authKey, ?array $payload = null): array {
  $url = maya_api_base() . $path;
  if (!function_exists('curl_init')) {
    return ['ok' => false, 'status' => 500, 'error' => 'cURL extension is not available on this PHP server.'];
  }
  $ch = curl_init($url);
  $headers = [
    'Accept: application/json',
    'Authorization: Basic ' . base64_encode($authKey . ':'),
  ];
  if ($payload !== null) {
    $headers[] = 'Content-Type: application/json';
  }

  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 20,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_SSL_VERIFYHOST => 2,
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_CUSTOMREQUEST => $method,
  ]);
  if ($payload !== null) {
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload, JSON_UNESCAPED_UNICODE));
  }

  $raw = curl_exec($ch);
  $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
  $curlErr = curl_error($ch);
  curl_close($ch);

  if ($raw === false) {
    return ['ok' => false, 'status' => 502, 'error' => 'Could not reach Maya Sandbox: ' . $curlErr];
  }
  $decoded = json_decode($raw, true);
  if (!is_array($decoded)) {
    $decoded = [];
  }
  return [
    'ok' => $httpCode >= 200 && $httpCode < 300,
    'status' => $httpCode,
    'data' => $decoded,
    'error' => $decoded['message'] ?? $decoded['error'] ?? null,
  ];
}

function is_safe_maya_redirect(string $url): bool {
  $parts = parse_url($url);
  if (!is_array($parts)) return false;
  if (strtolower((string) ($parts['scheme'] ?? '')) !== 'https') return false;
  $host = strtolower((string) ($parts['host'] ?? ''));
  return $host !== '' && (str_ends_with($host, '.paymaya.com') || str_ends_with($host, '.maya.ph'));
}

if ($method === 'GET' && $action === 'status') {
  json_ok([
    'configured' => maya_is_configured(),
    'env' => MAYA_ENV,
  ]);
}

if ($method !== 'POST') {
  json_error('Method not allowed', 405);
}

$body = read_json_body();
if ($action === '') {
  $action = (string) ($body['action'] ?? '');
}

// 1. Create Order + Maya Sandbox Checkout Session
if ($action === 'checkout') {
  $user = require_active_user($pdo);
  [$phoneOk, $cleanPhone, $phoneErr] = validate_phone_number((string) ($body['contactPhone'] ?? ''));
  if (!$phoneOk) {
    json_error($phoneErr, 400);
  }

  $items = $body['items'] ?? [];
  if (!is_array($items) || count($items) === 0) {
    json_error('Your basket is empty.', 400);
  }

  $deliveryLocation = trim((string) ($body['deliveryLocation'] ?? ''));
  $deliveryArea = trim((string) ($body['deliveryArea'] ?? ''));
  $distanceRange = trim((string) ($body['distanceRange'] ?? ''));
  $deliveryFee = max(0, round((float) ($body['deliveryFee'] ?? 0), 2));
  if ($deliveryLocation === '') {
    json_error('Please select a delivery location.', 400);
  }

  $subtotal = 0.0;
  $itemCount = 0;
  $cleanItems = [];
  $mayaItems = [];
  foreach ($items as $it) {
    if (!is_array($it)) continue;
    $qty = max(1, (int) ($it['quantity'] ?? 1));
    $price = max(0, round((float) ($it['price'] ?? 0), 2));
    $name = trim((string) ($it['name'] ?? 'Produce Item'));
    $pid = trim((string) ($it['productId'] ?? 'item'));
    $lineTotal = round($price * $qty, 2);
    $subtotal += $lineTotal;
    $itemCount += $qty;
    $cleanItems[] = [
      'productId' => $pid,
      'name' => $name,
      'quantity' => $qty,
      'price' => $price,
    ];
    $mayaItems[] = [
      'name' => substr($name, 0, 120),
      'quantity' => (string) $qty,
      'code' => substr($pid, 0, 50),
      'amount' => ['value' => $price],
      'totalAmount' => ['value' => $lineTotal],
    ];
  }

  if (count($cleanItems) === 0) {
    json_error('Your basket is empty.', 400);
  }

  if ($deliveryFee > 0) {
    $mayaItems[] = [
      'name' => 'Delivery Fee (' . ($deliveryArea ?: 'Luzon') . ')',
      'quantity' => '1',
      'code' => 'delivery_fee',
      'amount' => ['value' => $deliveryFee],
      'totalAmount' => ['value' => $deliveryFee],
    ];
  }

  $totalAmount = round($subtotal + $deliveryFee, 2);
  $orderId = gen_id('ord');
  $requestRef = 'PTSN-' . strtoupper(substr(bin2hex(random_bytes(5)), 0, 10));
  $now = now_ms();

  $pdo->beginTransaction();
  try {
    // Orders always start pending admin confirmation & awaiting Maya Sandbox payment
    $ordStmt = $pdo->prepare(
      'INSERT INTO orders (id, user_id, subtotal, delivery_fee, total_amount, delivery_area, distance_range, status, item_count, payment_method, payment_status, maya_checkout_id, maya_request_ref, maya_payment_channel, delivery_location, contact_phone, created_at_ms, updated_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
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
      'Maya Sandbox',
      'pending_payment',
      '',
      $requestRef,
      '',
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

    $clrStmt = $pdo->prepare('DELETE FROM cart_items WHERE user_id = ?');
    $clrStmt->execute([$user['uid']]);

    if ($user['phoneNumber'] === '') {
      $phStmt = $pdo->prepare('UPDATE users SET phone_number = ?, updated_at_ms = ? WHERE uid = ?');
      $phStmt->execute([$cleanPhone, $now, $user['uid']]);
    }

    $pdo->commit();
  } catch (Throwable $e) {
    $pdo->rollBack();
    json_error('Could not initialize Maya Sandbox order.', 500);
  }

  $orderObj = [
    'id' => $orderId,
    'userId' => $user['uid'],
    'subtotal' => $subtotal,
    'deliveryFee' => $deliveryFee,
    'totalAmount' => $totalAmount,
    'deliveryArea' => $deliveryArea,
    'distanceRange' => $distanceRange,
    'status' => 'pending',
    'itemCount' => $itemCount,
    'paymentMethod' => 'Maya Sandbox',
    'paymentStatus' => 'pending_payment',
    'mayaCheckoutId' => '',
    'mayaRequestRef' => $requestRef,
    'mayaPaymentChannel' => '',
    'deliveryLocation' => $deliveryLocation,
    'contactPhone' => $cleanPhone,
    'createdAtMs' => $now,
    'items' => $cleanItems,
  ];

  // If live Maya Sandbox keys aren't pasted into config.php yet, use safe in-app Sandbox Simulator
  if (!maya_is_configured()) {
    $simCheckoutId = 'sim_chk_' . bin2hex(random_bytes(8));
    $updSim = $pdo->prepare('UPDATE orders SET maya_checkout_id = ? WHERE id = ?');
    $updSim->execute([$simCheckoutId, $orderId]);
    $orderObj['mayaCheckoutId'] = $simCheckoutId;
    json_ok([
      'mode' => 'simulator',
      'checkoutId' => $simCheckoutId,
      'requestRef' => $requestRef,
      'order' => $orderObj,
    ], 201);
  }

  $baseUrl = build_safe_base_url();
  $nameParts = preg_split('/\s+/', trim((string) $user['displayName'])) ?: ['Shopper'];
  $firstName = $nameParts[0] ?? 'Shopper';
  $lastName = count($nameParts) > 1 ? implode(' ', array_slice($nameParts, 1)) : 'Customer';

  $mayaPayload = [
    'totalAmount' => [
      'value' => $totalAmount,
      'currency' => 'PHP',
      'details' => [
        'subtotal' => $subtotal,
        'shippingFee' => $deliveryFee,
      ],
    ],
    'buyer' => [
      'firstName' => substr($firstName, 0, 50),
      'lastName' => substr($lastName, 0, 50),
      'contact' => [
        'phone' => $cleanPhone,
        'email' => $user['email'],
      ],
    ],
    'items' => $mayaItems,
    'redirectUrl' => [
      'success' => $baseUrl . '?maya_status=success&order_id=' . urlencode($orderId),
      'failure' => $baseUrl . '?maya_status=failed&order_id=' . urlencode($orderId),
      'cancel' => $baseUrl . '?maya_status=cancelled&order_id=' . urlencode($orderId),
    ],
    'requestReferenceNumber' => $requestRef,
  ];

  $res = maya_request('POST', '/checkout/v1/checkouts', MAYA_PUBLIC_KEY, $mayaPayload);
  $redirectUrl = (string) ($res['data']['redirectUrl'] ?? '');
  $checkoutId = (string) ($res['data']['checkoutId'] ?? '');

  if (!$res['ok'] || $checkoutId === '' || !is_safe_maya_redirect($redirectUrl)) {
    json_error($res['error'] ?: 'Maya Sandbox checkout request failed. Double-check MAYA_PUBLIC_KEY in api/config.php.', 502);
  }

  $upd = $pdo->prepare('UPDATE orders SET maya_checkout_id = ?, updated_at_ms = ? WHERE id = ?');
  $upd->execute([$checkoutId, now_ms(), $orderId]);
  $orderObj['mayaCheckoutId'] = $checkoutId;

  json_ok([
    'mode' => 'maya_redirect',
    'checkoutId' => $checkoutId,
    'redirectUrl' => $redirectUrl,
    'requestRef' => $requestRef,
    'order' => $orderObj,
  ], 201);
}

// 2. Verify live Maya Sandbox payment on redirect return (authenticates against Maya API with MAYA_SECRET_KEY)
if ($action === 'verify') {
  $user = require_active_user($pdo);
  if (!maya_is_configured()) {
    json_error('Maya Sandbox API keys are not configured.', 400);
  }

  $orderId = trim((string) ($body['orderId'] ?? ''));
  $hintStatus = trim((string) ($body['hintStatus'] ?? ''));
  if ($orderId === '') {
    json_error('Missing orderId.', 400);
  }

  $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ? AND user_id = ? LIMIT 1');
  $stmt->execute([$orderId, $user['uid']]);
  $order = $stmt->fetch();
  if (!$order) {
    json_error('Order not found.', 404);
  }

  $checkoutId = (string) ($order['maya_checkout_id'] ?? '');
  if ($checkoutId === '') {
    json_error('Order does not have a Maya checkout session.', 400);
  }

  $res = maya_request('GET', '/checkout/v1/checkouts/' . rawurlencode($checkoutId), MAYA_SECRET_KEY, null);
  if (!$res['ok']) {
    json_error($res['error'] ?: 'Could not verify payment with Maya Sandbox.', 502);
  }

  $mayaStatus = strtoupper((string) ($res['data']['paymentStatus'] ?? ''));
  $channel = (string) ($res['data']['paymentDetails']['scheme'] ?? ($res['data']['paymentDetails']['paymentType'] ?? 'Maya Sandbox'));
  $nextPaymentStatus = 'pending_payment';
  if ($mayaStatus === 'PAYMENT_SUCCESS' || $mayaStatus === 'DONE') {
    $nextPaymentStatus = 'paid';
  } elseif ($mayaStatus === 'PAYMENT_FAILED' || $mayaStatus === 'PAYMENT_EXPIRED' || $hintStatus === 'failed') {
    $nextPaymentStatus = 'failed';
  } elseif ($mayaStatus === 'PAYMENT_CANCELLED' || $hintStatus === 'cancelled') {
    $nextPaymentStatus = 'cancelled';
  }

  $now = now_ms();
  $wasPaid = ($order['payment_status'] ?? '') === 'paid';
  $upd = $pdo->prepare(
    'UPDATE orders SET payment_status = ?, maya_payment_channel = ?, updated_at_ms = ? WHERE id = ? AND user_id = ?'
  );
  $upd->execute([$nextPaymentStatus, substr($channel, 0, 60), $now, $orderId, $user['uid']]);

  if ($nextPaymentStatus === 'paid' && !$wasPaid) {
    $shortId = substr($orderId, -6);
    $notifStmt = $pdo->prepare(
      'INSERT INTO order_notifications (notification_id, user_id, order_id, status, title, message, is_read, created_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
    );
    $notifStmt->execute([
      gen_id('notif'),
      $user['uid'],
      $orderId,
      'pending',
      "Maya Sandbox Payment Received (#{$shortId})",
      "Your Maya Sandbox payment via {$channel} succeeded! Order #{$shortId} is now awaiting admin confirmation.",
      $now,
    ]);
  }

  json_ok([
    'paymentStatus' => $nextPaymentStatus,
    'mayaStatus' => $mayaStatus,
    'channel' => $channel,
  ]);
}

// 3. Simulator settlement (ONLY permitted when Maya API keys are NOT configured)
if ($action === 'simulate_result') {
  if (maya_is_configured()) {
    json_error('Simulator is disabled while live Maya Sandbox keys are configured.', 403);
  }
  $user = require_active_user($pdo);
  $orderId = trim((string) ($body['orderId'] ?? ''));
  $outcome = trim((string) ($body['outcome'] ?? ''));
  $channel = trim((string) ($body['channel'] ?? 'Maya Wallet (Sandbox)'));
  if ($orderId === '' || !in_array($outcome, ['paid', 'failed', 'cancelled'], true)) {
    json_error('Invalid simulation parameters.', 400);
  }

  $stmt = $pdo->prepare('SELECT id, payment_status FROM orders WHERE id = ? AND user_id = ? LIMIT 1');
  $stmt->execute([$orderId, $user['uid']]);
  $order = $stmt->fetch();
  if (!$order) {
    json_error('Order not found.', 404);
  }

  $now = now_ms();
  $upd = $pdo->prepare(
    'UPDATE orders SET payment_status = ?, maya_payment_channel = ?, updated_at_ms = ? WHERE id = ? AND user_id = ?'
  );
  $upd->execute([$outcome, substr($channel, 0, 60), $now, $orderId, $user['uid']]);

  if ($outcome === 'paid') {
    $shortId = substr($orderId, -6);
    $notifStmt = $pdo->prepare(
      'INSERT INTO order_notifications (notification_id, user_id, order_id, status, title, message, is_read, created_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
    );
    $notifStmt->execute([
      gen_id('notif'),
      $user['uid'],
      $orderId,
      'pending',
      "Maya Sandbox Payment Received (#{$shortId})",
      "Your Maya Sandbox payment via {$channel} succeeded! Order #{$shortId} is now awaiting admin confirmation.",
      $now,
    ]);
  }

  json_ok(['paymentStatus' => $outcome, 'channel' => $channel]);
}

// 4. Webhook handler (for non-InfinityFree PHP hosts; re-verifies directly with Maya API)
if ($action === 'webhook') {
  if (!maya_is_configured()) {
    json_error('Maya not configured.', 400);
  }
  $checkoutId = trim((string) ($body['id'] ?? ''));
  if ($checkoutId === '') {
    json_error('Missing checkout id.', 400);
  }

  $stmt = $pdo->prepare('SELECT id, user_id, payment_status FROM orders WHERE maya_checkout_id = ? LIMIT 1');
  $stmt->execute([$checkoutId]);
  $order = $stmt->fetch();
  if (!$order) {
    json_ok(['ignored' => true]);
  }

  $res = maya_request('GET', '/checkout/v1/checkouts/' . rawurlencode($checkoutId), MAYA_SECRET_KEY, null);
  if (!$res['ok']) {
    json_error('Could not confirm checkout with Maya.', 502);
  }

  $mayaStatus = strtoupper((string) ($res['data']['paymentStatus'] ?? ''));
  $channel = (string) ($res['data']['paymentDetails']['scheme'] ?? 'Maya Sandbox');
  $nextPaymentStatus = $order['payment_status'];
  if ($mayaStatus === 'PAYMENT_SUCCESS' || $mayaStatus === 'DONE') {
    $nextPaymentStatus = 'paid';
  } elseif ($mayaStatus === 'PAYMENT_FAILED' || $mayaStatus === 'PAYMENT_EXPIRED') {
    $nextPaymentStatus = 'failed';
  } elseif ($mayaStatus === 'PAYMENT_CANCELLED') {
    $nextPaymentStatus = 'cancelled';
  }

  $now = now_ms();
  $upd = $pdo->prepare(
    'UPDATE orders SET payment_status = ?, maya_payment_channel = ?, updated_at_ms = ? WHERE id = ?'
  );
  $upd->execute([$nextPaymentStatus, substr($channel, 0, 60), $now, $order['id']]);

  if ($nextPaymentStatus === 'paid' && $order['payment_status'] !== 'paid') {
    $shortId = substr($order['id'], -6);
    $notifStmt = $pdo->prepare(
      'INSERT INTO order_notifications (notification_id, user_id, order_id, status, title, message, is_read, created_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
    );
    $notifStmt->execute([
      gen_id('notif'),
      $order['user_id'],
      $order['id'],
      'pending',
      "Maya Sandbox Payment Received (#{$shortId})",
      "Your Maya Sandbox payment via {$channel} succeeded! Order #{$shortId} is now awaiting admin confirmation.",
      $now,
    ]);
  }

  json_ok(['ok' => true, 'paymentStatus' => $nextPaymentStatus]);
}

json_error('Unknown Maya action.', 400);
