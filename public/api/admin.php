<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$admin = require_admin($pdo);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' && ($_GET['action'] ?? '') === 'workspace') {
  $accRows = $pdo->query(
    'SELECT uid, display_name, email, phone_number, role, account_status, created_at_ms, updated_at_ms
     FROM users ORDER BY created_at_ms DESC'
  )->fetchAll();
  $accounts = array_map(function ($u) {
    $isPrimary = strtolower((string) $u['email']) === strtolower(PRIMARY_ADMIN_EMAIL);
    return [
      'uid' => $u['uid'],
      'displayName' => $u['display_name'],
      'email' => $u['email'],
      'phoneNumber' => $u['phone_number'],
      'role' => ($isPrimary || $u['role'] === 'admin') ? 'admin' : 'viewer',
      'accountStatus' => $u['account_status'] === 'suspended' ? 'suspended' : 'active',
      'createdAtMs' => (int) $u['created_at_ms'],
      'updatedAtMs' => (int) $u['updated_at_ms'],
    ];
  }, $accRows);

  $ordRows = $pdo->query('SELECT * FROM orders ORDER BY created_at_ms DESC')->fetchAll();
  $itemStmt = $pdo->prepare('SELECT product_id, name, quantity, price FROM order_items WHERE order_id = ?');
  $orders = [];
  foreach ($ordRows as $o) {
    $itemStmt->execute([$o['id']]);
    $items = array_map(fn($it) => [
      'productId' => $it['product_id'],
      'name' => $it['name'],
      'quantity' => (int) $it['quantity'],
      'price' => (float) $it['price'],
    ], $itemStmt->fetchAll());
    $orders[] = [
      'id' => $o['id'],
      'orderId' => $o['id'],
      'userId' => $o['user_id'],
      'subtotal' => (float) $o['subtotal'],
      'deliveryFee' => (float) $o['delivery_fee'],
      'totalAmount' => (float) $o['total_amount'],
      'deliveryArea' => $o['delivery_area'],
      'distanceRange' => $o['distance_range'],
      'status' => $o['status'],
      'itemCount' => (int) $o['item_count'],
      'paymentMethod' => $o['payment_method'],
      'paymentStatus' => $o['payment_status'] ?? 'unpaid',
      'mayaCheckoutId' => $o['maya_checkout_id'] ?? '',
      'mayaRequestRef' => $o['maya_request_ref'] ?? '',
      'mayaPaymentChannel' => $o['maya_payment_channel'] ?? '',
      'deliveryLocation' => $o['delivery_location'],
      'contactPhone' => $o['contact_phone'],
      'createdAtMs' => (int) $o['created_at_ms'],
      'items' => $items,
    ];
  }

  $recRows = $pdo->query(
    "SELECT * FROM recipes ORDER BY (status = 'pending') DESC, created_at_ms DESC"
  )->fetchAll();
  $recipes = array_map(fn($r) => [
    'recipeId' => $r['recipe_id'],
    'userId' => $r['user_id'],
    'authorName' => $r['author_name'],
    'name' => $r['name'],
    'category' => $r['category'],
    'cookingTime' => $r['cooking_time'],
    'servings' => $r['servings'],
    'image' => $r['image'],
    'ingredients' => json_decode($r['ingredients_json'], true) ?: [],
    'steps' => json_decode($r['steps_json'], true) ?: [],
    'status' => $r['status'],
    'adminNote' => $r['admin_note'],
    'createdAtMs' => (int) $r['created_at_ms'],
    'updatedAtMs' => (int) $r['updated_at_ms'],
  ], $recRows);

  $revRows = $pdo->query('SELECT * FROM reviews ORDER BY created_at_ms DESC')->fetchAll();
  $reviews = array_map(fn($r) => [
    'id' => $r['id'],
    'userId' => $r['user_id'],
    'reviewerName' => $r['reviewer_name'],
    'areaKey' => $r['area_key'],
    'rating' => (int) $r['rating'],
    'favoriteItem' => $r['favorite_item'],
    'comment' => $r['comment'],
    'createdAtMs' => (int) $r['created_at_ms'],
  ], $revRows);

  json_ok([
    'accounts' => $accounts,
    'orders' => $orders,
    'recipes' => $recipes,
    'reviews' => $reviews,
  ]);
}

if ($method !== 'POST') {
  json_error('Method not allowed', 405);
}

$body = read_json_body();
$action = (string) ($body['action'] ?? '');
$now = now_ms();

if ($action === 'update_order_status') {
  $orderId = trim((string) ($body['orderId'] ?? ''));
  $userId = trim((string) ($body['userId'] ?? ''));
  $status = trim((string) ($body['status'] ?? ''));
  $validStatuses = ['pending', 'confirmed', 'packing', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'];
  if ($orderId === '' || $userId === '' || !in_array($status, $validStatuses, true)) {
    json_error('Invalid order status update payload.', 400);
  }

  $paymentMethod = trim((string) ($body['paymentMethod'] ?? 'COD'));
  $deliveryArea = trim((string) ($body['deliveryArea'] ?? ''));
  $copy = build_status_notification_copy($orderId, $status, $paymentMethod, $deliveryArea);
  $notifId = gen_id('notif');

  $pdo->beginTransaction();
  try {
    $upd = $pdo->prepare('UPDATE orders SET status = ?, updated_at_ms = ? WHERE id = ? AND user_id = ?');
    $upd->execute([$status, $now, $orderId, $userId]);

    $ins = $pdo->prepare(
      'INSERT INTO order_notifications (notification_id, user_id, order_id, status, title, message, is_read, created_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
    );
    $ins->execute([$notifId, $userId, $orderId, $status, $copy['title'], $copy['message'], $now]);

    $pdo->commit();
  } catch (Throwable $e) {
    $pdo->rollBack();
    json_error('Could not update order status.', 500);
  }
  json_ok(['ok' => true]);
}

if ($action === 'moderate_recipe') {
  $recipeId = trim((string) ($body['recipeId'] ?? ''));
  $status = trim((string) ($body['status'] ?? ''));
  $note = trim((string) ($body['adminNote'] ?? ''));
  if ($recipeId === '' || !in_array($status, ['pending', 'approved', 'declined'], true)) {
    json_error('Invalid moderation payload.', 400);
  }
  $stmt = $pdo->prepare(
    'UPDATE recipes SET status = ?, admin_note = ?, reviewed_by = ?, updated_at_ms = ? WHERE recipe_id = ?'
  );
  $stmt->execute([$status, $note, $admin['uid'], $now, $recipeId]);
  json_ok(['ok' => true]);
}

if ($action === 'delete_recipe') {
  $recipeId = trim((string) ($body['recipeId'] ?? ''));
  $stmt = $pdo->prepare('DELETE FROM recipes WHERE recipe_id = ?');
  $stmt->execute([$recipeId]);
  json_ok(['ok' => true]);
}

if ($action === 'delete_review') {
  $reviewId = trim((string) ($body['reviewId'] ?? ''));
  $stmt = $pdo->prepare('DELETE FROM reviews WHERE id = ?');
  $stmt->execute([$reviewId]);
  json_ok(['ok' => true]);
}

if ($action === 'upsert_catalog_item') {
  $item = $body['item'] ?? [];
  if (!is_array($item) || empty($item['itemId']) || empty($item['name'])) {
    json_error('Invalid catalog item.', 400);
  }
  $stmt = $pdo->prepare(
    'INSERT INTO catalog_items (item_id, section, name, display_label, price, original_price, badge, unit, category, description, image, locations_json, is_custom, is_deleted, is_public, updated_at_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
     ON DUPLICATE KEY UPDATE
       section = VALUES(section),
       name = VALUES(name),
       display_label = VALUES(display_label),
       price = VALUES(price),
       original_price = VALUES(original_price),
       badge = VALUES(badge),
       unit = VALUES(unit),
       category = VALUES(category),
       description = VALUES(description),
       image = VALUES(image),
       locations_json = VALUES(locations_json),
       is_custom = VALUES(is_custom),
       is_deleted = VALUES(is_deleted),
       updated_at_ms = VALUES(updated_at_ms)'
  );
  $stmt->execute([
    (string) $item['itemId'],
    (string) ($item['section'] ?? 'veggie'),
    (string) $item['name'],
    (string) ($item['displayLabel'] ?? $item['name']),
    (float) ($item['price'] ?? 0),
    isset($item['originalPrice']) && $item['originalPrice'] !== null ? (float) $item['originalPrice'] : null,
    isset($item['badge']) ? (string) $item['badge'] : null,
    (string) ($item['unit'] ?? 'per pack'),
    (string) ($item['category'] ?? 'veggie'),
    (string) ($item['description'] ?? ''),
    (string) ($item['image'] ?? './assets/extracted/veg-talong.png'),
    json_encode($item['locations'] ?? []),
    !empty($item['isCustom']) ? 1 : 0,
    !empty($item['isDeleted']) ? 1 : 0,
    $now,
  ]);
  json_ok(['ok' => true]);
}

if ($action === 'delete_catalog_item') {
  $itemId = trim((string) ($body['itemId'] ?? ''));
  $stmt = $pdo->prepare('DELETE FROM catalog_items WHERE item_id = ?');
  $stmt->execute([$itemId]);
  json_ok(['ok' => true]);
}

if ($action === 'save_hero') {
  $hero = $body['hero'] ?? [];
  $stmt = $pdo->prepare(
    "INSERT INTO site_settings (setting_id, hero_title, hero_subtitle, hero_cta_label, hero_image, is_public, updated_at_ms)
     VALUES ('hero', ?, ?, ?, ?, 1, ?)
     ON DUPLICATE KEY UPDATE
       hero_title = VALUES(hero_title),
       hero_subtitle = VALUES(hero_subtitle),
       hero_cta_label = VALUES(hero_cta_label),
       hero_image = VALUES(hero_image),
       updated_at_ms = VALUES(updated_at_ms)"
  );
  $stmt->execute([
    (string) ($hero['heroTitle'] ?? "Freshness\nto your table"),
    (string) ($hero['heroSubtitle'] ?? 'Farm fresh groceries for a healthier you'),
    (string) ($hero['heroCtaLabel'] ?? 'Shop Now'),
    (string) ($hero['heroImage'] ?? './assets/extracted/hero-bag-produce.png'),
    $now,
  ]);
  json_ok(['ok' => true]);
}

if ($action === 'reset_hero') {
  $pdo->exec("DELETE FROM site_settings WHERE setting_id = 'hero'");
  json_ok(['ok' => true]);
}

if ($action === 'set_account_status') {
  $uid = trim((string) ($body['uid'] ?? ''));
  $status = ($body['accountStatus'] ?? 'active') === 'suspended' ? 'suspended' : 'active';
  $stmt = $pdo->prepare('UPDATE users SET account_status = ?, updated_at_ms = ? WHERE uid = ? AND LOWER(email) != ?');
  $stmt->execute([$status, $now, $uid, strtolower(PRIMARY_ADMIN_EMAIL)]);
  json_ok(['ok' => true]);
}

if ($action === 'set_account_role') {
  $uid = trim((string) ($body['uid'] ?? ''));
  $role = !empty($body['makeAdmin']) ? 'admin' : 'viewer';
  $stmt = $pdo->prepare('UPDATE users SET role = ?, updated_at_ms = ? WHERE uid = ? AND LOWER(email) != ?');
  $stmt->execute([$role, $now, $uid, strtolower(PRIMARY_ADMIN_EMAIL)]);
  json_ok(['ok' => true]);
}

json_error('Unknown admin action.', 400);
