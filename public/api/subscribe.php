<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
  json_error('Method not allowed', 405);
}

$user = get_current_user_row($pdo);
$body = read_json_body();
$email = strtolower(trim((string) ($body['email'] ?? '')));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
  json_error('Please enter a valid email address.', 400);
}

$stmt = $pdo->prepare(
  'INSERT IGNORE INTO newsletter_subscribers (user_id, email, created_at_ms) VALUES (?, ?, ?)'
);
$stmt->execute([$user ? $user['uid'] : null, $email, now_ms()]);
json_ok(['ok' => true]);
