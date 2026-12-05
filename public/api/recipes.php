<?php
require_once __DIR__ . '/config.php';

$pdo = get_db();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
  $user = require_active_user($pdo);
  $body = read_json_body();

  $name = trim((string) ($body['name'] ?? ''));
  if ($name === '') {
    json_error('Please enter a recipe title.', 400);
  }
  $category = trim((string) ($body['category'] ?? 'quick-and-easy'));
  if (!in_array($category, ['quick-and-easy', 'everyday-ulam', 'handaan-specials'], true)) {
    $category = 'quick-and-easy';
  }
  $cookingTime = trim((string) ($body['cookingTime'] ?? '20–25 minutes'));
  $servings = trim((string) ($body['servings'] ?? '4 servings'));
  $image = trim((string) ($body['image'] ?? './assets/extracted/dish-ginisang-kangkong.png'));
  $ingredients = is_array($body['ingredients'] ?? null) ? array_values($body['ingredients']) : [];
  $steps = is_array($body['steps'] ?? null) ? array_values($body['steps']) : [];

  $recipeId = gen_id('rec');
  $now = now_ms();

  $stmt = $pdo->prepare(
    'INSERT INTO recipes (recipe_id, user_id, author_name, name, category, cooking_time, servings, image, ingredients_json, steps_json, status, created_at_ms, updated_at_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  $stmt->execute([
    $recipeId,
    $user['uid'],
    $user['displayName'] ?: 'Pitasan Home Cook',
    $name,
    $category,
    $cookingTime,
    $servings,
    $image,
    json_encode($ingredients, JSON_UNESCAPED_UNICODE),
    json_encode($steps, JSON_UNESCAPED_UNICODE),
    'pending',
    $now,
    $now,
  ]);

  json_ok([
    'recipe' => [
      'recipeId' => $recipeId,
      'userId' => $user['uid'],
      'authorName' => $user['displayName'] ?: 'Pitasan Home Cook',
      'name' => $name,
      'category' => $category,
      'cookingTime' => $cookingTime,
      'servings' => $servings,
      'image' => $image,
      'ingredients' => $ingredients,
      'steps' => $steps,
      'status' => 'pending',
      'createdAtMs' => $now,
      'updatedAtMs' => $now,
    ],
  ], 201);
}

if ($method === 'DELETE') {
  $user = require_auth($pdo);
  $id = trim((string) ($_GET['id'] ?? ''));
  if ($id === '') {
    json_error('Missing recipe id.', 400);
  }
  if ($user['role'] === 'admin') {
    $stmt = $pdo->prepare('DELETE FROM recipes WHERE recipe_id = ?');
    $stmt->execute([$id]);
  } else {
    $stmt = $pdo->prepare('DELETE FROM recipes WHERE recipe_id = ? AND user_id = ?');
    $stmt->execute([$id, $user['uid']]);
  }
  json_ok(['ok' => true]);
}

json_error('Method not allowed', 405);
