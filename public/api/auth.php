<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' && ($_GET['action'] ?? '') === 'state') {
  $user = get_current_user_row($pdo);

  $revRows = $pdo->query(
    'SELECT id, user_id, reviewer_name, area_key, rating, favorite_item, comment, created_at_ms
     FROM reviews ORDER BY created_at_ms DESC'
  )->fetchAll();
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

  $appRecRows = $pdo->query(
    "SELECT recipe_id, user_id, author_name, name, category, cooking_time, servings, image, ingredients_json, steps_json, status, admin_note, created_at_ms, updated_at_ms
     FROM recipes WHERE status = 'approved' ORDER BY created_at_ms DESC"
  )->fetchAll();
  $formatRecipe = fn($r) => [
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
  ];
  $approvedRecipes = array_map($formatRecipe, $appRecRows);

  $catRows = $pdo->query(
    'SELECT item_id, section, name, display_label, price, original_price, badge, unit, category, description, image, locations_json, is_custom, is_deleted, is_public, updated_at_ms
     FROM catalog_items WHERE is_public = 1'
  )->fetchAll();
  $catalogItems = array_map(fn($c) => [
    'itemId' => $c['item_id'],
    'section' => $c['section'],
    'name' => $c['name'],
    'displayLabel' => $c['display_label'],
    'price' => (float) $c['price'],
    'originalPrice' => $c['original_price'] !== null ? (float) $c['original_price'] : null,
    'badge' => $c['badge'],
    'unit' => $c['unit'],
    'category' => $c['category'],
    'description' => $c['description'],
    'image' => $c['image'],
    'locations' => json_decode($c['locations_json'], true) ?: [],
    'isCustom' => (bool) $c['is_custom'],
    'isDeleted' => (bool) $c['is_deleted'],
    'isPublic' => (bool) $c['is_public'],
    'updatedAtMs' => (int) $c['updated_at_ms'],
  ], $catRows);

  $heroRow = $pdo->query(
    "SELECT setting_id, hero_title, hero_subtitle, hero_cta_label, hero_image, updated_at_ms
     FROM site_settings WHERE setting_id = 'hero' LIMIT 1"
  )->fetch();
  $heroSetting = $heroRow ? [
    'settingId' => $heroRow['setting_id'],
    'heroTitle' => $heroRow['hero_title'],
    'heroSubtitle' => $heroRow['hero_subtitle'],
    'heroCtaLabel' => $heroRow['hero_cta_label'],
    'heroImage' => $heroRow['hero_image'],
    'updatedAtMs' => (int) $heroRow['updated_at_ms'],
  ] : null;

  if (!$user) {
    json_ok([
      'user' => null,
      'phoneNumber' => '',
      'addresses' => [],
      'cart' => [],
      'orders' => [],
      'notifications' => [],
      'reviews' => $reviews,
      'approvedRecipes' => $approvedRecipes,
      'myRecipes' => [],
      'catalogItems' => $catalogItems,
      'heroSetting' => $heroSetting,
      'isAdmin' => false,
    ]);
  }

  $uid = $user['uid'];

  $addrStmt = $pdo->prepare('SELECT * FROM user_addresses WHERE user_id = ? ORDER BY created_at_ms DESC');
  $addrStmt->execute([$uid]);
  $addresses = array_map(fn($a) => [
    'id' => $a['id'],
    'label' => $a['label'],
    'areaKey' => $a['area_key'],
    'distanceTierId' => $a['distance_tier_id'],
    'streetAddress' => $a['street_address'],
    'barangay' => $a['barangay'],
    'city' => $a['city'],
    'province' => $a['province'],
    'landmark' => $a['landmark'],
    'fullAddress' => $a['full_address'],
    'createdAtMs' => (int) $a['created_at_ms'],
  ], $addrStmt->fetchAll());

  $cartStmt = $pdo->prepare('SELECT * FROM cart_items WHERE user_id = ? ORDER BY updated_at_ms DESC');
  $cartStmt->execute([$uid]);
  $cart = array_map(fn($c) => [
    'product' => [
      'id' => $c['product_id'],
      'name' => $c['name'],
      'displayLabel' => $c['display_label'],
      'price' => (float) $c['price'],
      'image' => $c['image'],
      'unit' => $c['unit'],
    ],
    'quantity' => (int) $c['quantity'],
  ], $cartStmt->fetchAll());

  $ordStmt = $pdo->prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at_ms DESC');
  $ordStmt->execute([$uid]);
  $orderRows = $ordStmt->fetchAll();
  $orders = [];
  $itemStmt = $pdo->prepare('SELECT product_id, name, quantity, price FROM order_items WHERE order_id = ?');
  foreach ($orderRows as $o) {
    $itemStmt->execute([$o['id']]);
    $items = array_map(fn($it) => [
      'productId' => $it['product_id'],
      'name' => $it['name'],
      'quantity' => (int) $it['quantity'],
      'price' => (float) $it['price'],
    ], $itemStmt->fetchAll());
    $orders[] = [
      'id' => $o['id'],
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

  $notifStmt = $pdo->prepare('SELECT * FROM order_notifications WHERE user_id = ? ORDER BY created_at_ms DESC');
  $notifStmt->execute([$uid]);
  $notifications = array_map(fn($n) => [
    'notificationId' => $n['notification_id'],
    'userId' => $n['user_id'],
    'orderId' => $n['order_id'],
    'status' => $n['status'],
    'title' => $n['title'],
    'message' => $n['message'],
    'isRead' => (bool) $n['is_read'],
    'createdAtMs' => (int) $n['created_at_ms'],
  ], $notifStmt->fetchAll());

  $myRecStmt = $pdo->prepare('SELECT * FROM recipes WHERE user_id = ? ORDER BY created_at_ms DESC');
  $myRecStmt->execute([$uid]);
  $myRecipes = array_map($formatRecipe, $myRecStmt->fetchAll());

  json_ok([
    'user' => $user,
    'phoneNumber' => $user['phoneNumber'],
    'addresses' => $addresses,
    'cart' => $cart,
    'orders' => $orders,
    'notifications' => $notifications,
    'reviews' => $reviews,
    'approvedRecipes' => $approvedRecipes,
    'myRecipes' => $myRecipes,
    'catalogItems' => $catalogItems,
    'heroSetting' => $heroSetting,
    'isAdmin' => $user['role'] === 'admin',
  ]);
}

if ($method !== 'POST') {
  json_error('Method not allowed', 405);
}

$body = read_json_body();
$action = (string) ($body['action'] ?? '');

if ($action === 'logout') {
  $_SESSION = [];
  session_destroy();
  json_ok(['ok' => true]);
}

if ($action === 'update_phone') {
  $user = require_auth($pdo);
  [$ok, $clean, $err] = validate_phone_number((string) ($body['phoneNumber'] ?? ''));
  if (!$ok) {
    json_error($err, 400);
  }
  $stmt = $pdo->prepare('UPDATE users SET phone_number = ?, updated_at_ms = ? WHERE uid = ?');
  $stmt->execute([$clean, now_ms(), $user['uid']]);
  json_ok(['phoneNumber' => $clean]);
}

if ($action === 'signin' || $action === 'login' || $action === 'admin_login') {
  $email = strtolower(trim((string) ($body['email'] ?? '')));
  $name = trim((string) ($body['displayName'] ?? ''));
  $password = (string) ($body['password'] ?? '');

  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_error('Please enter a valid email address.', 400);
  }
  if (strlen($password) < 6) {
    json_error('Password must be at least 6 characters.', 400);
  }

  $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
  $stmt->execute([$email]);
  $existing = $stmt->fetch();
  $now = now_ms();

  if ($action === 'signin') {
    if ($existing) {
      json_error('An account with this email already exists. Please use Log In instead.', 409);
    }
    if ($name === '') {
      json_error('Please enter your name to sign in.', 400);
    }
    $uid = gen_id('user');
    $isPrimary = $email === strtolower(PRIMARY_ADMIN_EMAIL);
    $role = $isPrimary ? 'admin' : 'viewer';
    $hash = password_hash($password, PASSWORD_DEFAULT);

    $ins = $pdo->prepare(
      'INSERT INTO users (uid, display_name, email, password_hash, phone_number, role, account_status, created_at_ms, updated_at_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $ins->execute([$uid, $name, $email, $hash, '', $role, 'active', $now, $now]);
    $_SESSION['uid'] = $uid;
    json_ok(['user' => get_current_user_row($pdo)]);
  }

  // login or admin_login
  if (!$existing) {
    json_error('No account found with that email.', 404);
  }

  $storedHash = (string) $existing['password_hash'];
  if ($storedHash === '') {
    // Claim seeded primary admin password on first login
    $newHash = password_hash($password, PASSWORD_DEFAULT);
    $upd = $pdo->prepare('UPDATE users SET password_hash = ?, updated_at_ms = ? WHERE uid = ?');
    $upd->execute([$newHash, $now, $existing['uid']]);
  } elseif (!password_verify($password, $storedHash)) {
    json_error('Incorrect email or password.', 401);
  }

  $_SESSION['uid'] = $existing['uid'];
  $userRow = get_current_user_row($pdo);
  if ($action === 'admin_login' && $userRow['role'] !== 'admin') {
    json_error('Viewer accounts cannot access the Admin Dashboard.', 403);
  }
  json_ok(['user' => $userRow]);
}

json_error('Unknown auth action.', 400);
