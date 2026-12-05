<?php
require_once __DIR__ . '/config.php';

try {
  $pdo = get_db();
  $pdo->query('SELECT 1');
  json_ok([
    'ok' => true,
    'backend' => 'php-mysql',
  ]);
} catch (Throwable $e) {
  json_ok([
    'ok' => false,
    'backend' => 'php-mysql',
  ], 503);
}
