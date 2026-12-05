<?php
// Pitasan PHP + MySQL Configuration for InfinityFree
// Replace these placeholder values with your InfinityFree MySQL database details before uploading.

define('DB_HOST', 'sqlXXX.infinityfree.com');
define('DB_NAME', 'if0_XXXXXXXX_pitasan');
define('DB_USER', 'if0_XXXXXXXX');
define('DB_PASS', '');

define('PRIMARY_ADMIN_EMAIL', 'sanchez.zairagrace.sabado@gmail.com');

// Maya (PayMaya) Sandbox Configuration
// Get free sandbox keys from https://developers.maya.ph / Maya Business Manager Sandbox
// Keep these keys empty until you upload to your server; never hardcode live keys in client JS.
define('MAYA_ENV', 'sandbox');
define('MAYA_PUBLIC_KEY', '');
define('MAYA_SECRET_KEY', '');

function maya_is_configured(): bool {
  return trim(MAYA_PUBLIC_KEY) !== '' && trim(MAYA_SECRET_KEY) !== '';
}

function maya_api_base(): string {
  return MAYA_ENV === 'production'
    ? 'https://pg.paymaya.com'
    : 'https://pg-sandbox.paymaya.com';
}

function build_safe_base_url(): string {
  $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
  $host = preg_replace('/[^a-zA-Z0-9.\-:]/', '', (string) ($_SERVER['HTTP_HOST'] ?? 'localhost'));
  if ($host === '') {
    $host = 'localhost';
  }
  $scriptName = str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? '/api/maya.php'));
  $basePath = preg_replace('#/api/[^/]+$#', '', $scriptName);
  $basePath = rtrim($basePath, '/');
  return $scheme . '://' . $host . $basePath . '/';
}

header('Content-Type: application/json; charset=utf-8');

if (session_status() === PHP_SESSION_NONE) {
  $isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
  session_set_cookie_params([
    'lifetime' => 86400 * 14,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => $isHttps,
  ]);
  session_start();
}

function now_ms(): int {
  return (int) round(microtime(true) * 1000);
}

function gen_id(string $prefix): string {
  return $prefix . '_' . bin2hex(random_bytes(8));
}

function json_ok(array $payload = [], int $code = 200): void {
  http_response_code($code);
  echo json_encode($payload, JSON_UNESCAPED_UNICODE);
  exit;
}

function json_error(string $message, int $code = 400): void {
  http_response_code($code);
  echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE);
  exit;
}

function read_json_body(): array {
  $raw = file_get_contents('php://input');
  if ($raw === false || trim($raw) === '') {
    return [];
  }
  $decoded = json_decode($raw, true);
  return is_array($decoded) ? $decoded : [];
}

function get_db(): PDO {
  static $pdo = null;
  if ($pdo instanceof PDO) {
    return $pdo;
  }

  $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
  try {
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
  } catch (Throwable $e) {
    json_error('Database connection is not configured yet.', 500);
  }
}

function get_current_user_row(PDO $pdo): ?array {
  $uid = $_SESSION['uid'] ?? null;
  if (!is_string($uid) || $uid === '') {
    return null;
  }
  $stmt = $pdo->prepare(
    'SELECT uid, display_name, email, phone_number, role, account_status, created_at_ms, updated_at_ms
     FROM users WHERE uid = ? LIMIT 1'
  );
  $stmt->execute([$uid]);
  $row = $stmt->fetch();
  if (!$row) {
    return null;
  }
  $isPrimary = strtolower((string) $row['email']) === strtolower(PRIMARY_ADMIN_EMAIL);
  return [
    'uid' => $row['uid'],
    'displayName' => $row['display_name'],
    'email' => $row['email'],
    'phoneNumber' => $row['phone_number'],
    'role' => ($isPrimary || $row['role'] === 'admin') ? 'admin' : 'viewer',
    'accountStatus' => $row['account_status'] === 'suspended' ? 'suspended' : 'active',
    'createdAtMs' => (int) $row['created_at_ms'],
    'updatedAtMs' => (int) $row['updated_at_ms'],
  ];
}

function require_auth(PDO $pdo): array {
  $user = get_current_user_row($pdo);
  if (!$user) {
    json_error('Please sign in first.', 401);
  }
  return $user;
}

function require_active_user(PDO $pdo): array {
  $user = require_auth($pdo);
  if ($user['accountStatus'] === 'suspended') {
    json_error('Your account is currently suspended.', 403);
  }
  return $user;
}

function require_admin(PDO $pdo): array {
  $user = require_auth($pdo);
  if ($user['role'] !== 'admin') {
    json_error('Administrator access required.', 403);
  }
  return $user;
}

function validate_phone_number(string $raw): array {
  $clean = trim(preg_replace('/\s+/', ' ', $raw));
  $digits = preg_replace('/\D/', '', $clean);
  if ($clean === '') {
    return [false, '', 'Contact number is required so the delivery person can contact you.'];
  }
  if (
    strlen($clean) < 7 ||
    strlen($clean) > 20 ||
    strlen($digits) < 7 ||
    !preg_match('/^[0-9+\-() ]+$/', $clean)
  ) {
    return [false, $clean, 'Please enter a valid contact number (7–20 digits, e.g. 0917 123 4567).'];
  }
  return [true, $clean, null];
}

function build_status_notification_copy(string $orderId, string $status, string $paymentMethod, string $deliveryArea): array {
  $shortId = substr($orderId, -6);
  $isOnline = in_array($paymentMethod, ['Maya Sandbox', 'e-Wallet'], true);
  switch ($status) {
    case 'confirmed':
      return [
        'title' => "Order #{$shortId} Confirmed",
        'message' => $isOnline
          ? "Your {$paymentMethod} payment has been confirmed! Order #{$shortId} is now queued for farm harvest packing."
          : "Your order #{$shortId} (" . ($paymentMethod ?: 'COD') . ") has been confirmed and is now being prepared at Pitasan Farm Hub.",
      ];
    case 'packing':
      return [
        'title' => "Order #{$shortId} is Being Packed",
        'message' => "Fresh harvest alert! Your produce for Order #{$shortId} is currently being quality-checked and packed.",
      ];
    case 'in_transit':
      $areaSuffix = $deliveryArea !== '' ? " toward {$deliveryArea}" : '';
      return [
        'title' => "Order #{$shortId} is On the Way",
        'message' => "Your payment & order #{$shortId} are confirmed, and our delivery rider is now in transit{$areaSuffix}.",
      ];
    case 'out_for_delivery':
      return [
        'title' => "Order #{$shortId} is Out for Delivery",
        'message' => "Heads up! Your Pitasan rider is near your drop-off location with Order #{$shortId}. Please keep your contact number handy.",
      ];
    case 'delivered':
      return [
        'title' => "Order #{$shortId} Delivered",
        'message' => "Order #{$shortId} has been delivered fresh to your doorstep. Salamat for supporting local Pitasan farmers!",
      ];
    case 'cancelled':
      return [
        'title' => "Order #{$shortId} Cancelled",
        'message' => "Order #{$shortId} has been cancelled while pending confirmation.",
      ];
    default:
      return [
        'title' => "Order #{$shortId} Pending Confirmation",
        'message' => "Order #{$shortId} is currently pending admin confirmation.",
      ];
  }
}
