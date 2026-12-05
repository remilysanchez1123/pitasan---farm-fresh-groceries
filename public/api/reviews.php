<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
  $user = require_active_user($pdo);
  $body = read_json_body();

  $comment = trim((string) ($body['comment'] ?? ''));
  if (strlen($comment) < 5) {
    json_error('Please write at least 5 characters sharing your experience.', 400);
  }

  $reviewerName = trim((string) ($body['reviewerName'] ?? $user['displayName']));
  if ($reviewerName === '') {
    $reviewerName = 'Pitasan Shopper';
  }
  $areaKey = trim((string) ($body['areaKey'] ?? 'quezon-city'));
  $rating = max(1, min(5, (int) ($body['rating'] ?? 5)));
  $favoriteItem = trim((string) ($body['favoriteItem'] ?? ''));
  $id = gen_id('rev');
  $now = now_ms();

  $stmt = $pdo->prepare(
    'INSERT INTO reviews (id, user_id, reviewer_name, area_key, rating, favorite_item, comment, created_at_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  $stmt->execute([$id, $user['uid'], $reviewerName, $areaKey, $rating, $favoriteItem, $comment, $now]);

  json_ok([
    'review' => [
      'id' => $id,
      'userId' => $user['uid'],
      'reviewerName' => $reviewerName,
      'areaKey' => $areaKey,
      'rating' => $rating,
      'favoriteItem' => $favoriteItem,
      'comment' => $comment,
      'createdAtMs' => $now,
    ],
  ], 201);
}

if ($method === 'DELETE') {
  $user = require_auth($pdo);
  $id = trim((string) ($_GET['id'] ?? ''));
  if ($id === '') {
    json_error('Missing review id.', 400);
  }
  if ($user['role'] === 'admin') {
    $stmt = $pdo->prepare('DELETE FROM reviews WHERE id = ?');
    $stmt->execute([$id]);
  } else {
    $stmt = $pdo->prepare('DELETE FROM reviews WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $user['uid']]);
  }
  json_ok(['ok' => true]);
}

json_error('Method not allowed', 405);
