<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method !== 'POST') {
  json_error('Method not allowed', 405);
}

$user = require_auth($pdo);
$body = read_json_body();
$action = (string) ($body['action'] ?? '');

if ($action === 'mark_read') {
  $nid = trim((string) ($body['notificationId'] ?? ''));
  if ($nid === '') {
    json_error('Missing notificationId.', 400);
  }
  $stmt = $pdo->prepare('UPDATE order_notifications SET is_read = 1 WHERE notification_id = ? AND user_id = ?');
  $stmt->execute([$nid, $user['uid']]);
  json_ok(['ok' => true]);
}

if ($action === 'mark_all_read') {
  $stmt = $pdo->prepare('UPDATE order_notifications SET is_read = 1 WHERE user_id = ?');
  $stmt->execute([$user['uid']]);
  json_ok(['ok' => true]);
}

json_error('Unknown notification action.', 400);
