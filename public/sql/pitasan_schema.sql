-- Pitasan Farm Fresh Groceries — MySQL / MariaDB Schema for InfinityFree
-- Import this file into your InfinityFree phpMyAdmin database.

SET NAMES utf8mb4;
SET time_zone = '+08:00';

CREATE TABLE IF NOT EXISTS users (
  uid VARCHAR(64) NOT NULL PRIMARY KEY,
  display_name VARCHAR(100) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL DEFAULT '',
  phone_number VARCHAR(32) NOT NULL DEFAULT '',
  role ENUM('viewer', 'admin') NOT NULL DEFAULT 'viewer',
  account_status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_addresses (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  label VARCHAR(60) NOT NULL,
  area_key VARCHAR(40) NOT NULL,
  distance_tier_id VARCHAR(20) NOT NULL,
  street_address VARCHAR(160) NOT NULL,
  barangay VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  province VARCHAR(100) NOT NULL,
  landmark VARCHAR(160) NOT NULL DEFAULT '',
  full_address VARCHAR(500) NOT NULL,
  created_at_ms BIGINT NOT NULL,
  INDEX idx_addresses_user (user_id),
  CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cart_items (
  user_id VARCHAR(64) NOT NULL,
  product_id VARCHAR(100) NOT NULL,
  name VARCHAR(160) NOT NULL,
  display_label VARCHAR(160) NOT NULL,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  image MEDIUMTEXT NOT NULL,
  unit VARCHAR(60) NOT NULL DEFAULT 'per pack',
  quantity INT NOT NULL DEFAULT 1,
  updated_at_ms BIGINT NOT NULL,
  PRIMARY KEY (user_id, product_id),
  CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  delivery_area VARCHAR(100) NOT NULL DEFAULT '',
  distance_range VARCHAR(40) NOT NULL DEFAULT '',
  status ENUM('pending', 'confirmed', 'packing', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  item_count INT NOT NULL DEFAULT 0,
  payment_method VARCHAR(32) NOT NULL DEFAULT 'COD',
  payment_status ENUM('unpaid', 'pending_payment', 'paid', 'failed', 'cancelled') NOT NULL DEFAULT 'unpaid',
  maya_checkout_id VARCHAR(120) NOT NULL DEFAULT '',
  maya_request_ref VARCHAR(80) NOT NULL DEFAULT '',
  maya_payment_channel VARCHAR(60) NOT NULL DEFAULT '',
  delivery_location VARCHAR(500) NOT NULL DEFAULT '',
  contact_phone VARCHAR(32) NOT NULL DEFAULT '',
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL,
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_created (created_at_ms),
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(64) NOT NULL,
  product_id VARCHAR(100) NOT NULL,
  name VARCHAR(160) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  INDEX idx_order_items_order (order_id),
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_notifications (
  notification_id VARCHAR(64) NOT NULL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  order_id VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at_ms BIGINT NOT NULL,
  INDEX idx_notif_user (user_id),
  INDEX idx_notif_created (created_at_ms),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reviews (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  reviewer_name VARCHAR(100) NOT NULL,
  area_key VARCHAR(40) NOT NULL,
  rating TINYINT NOT NULL DEFAULT 5,
  favorite_item VARCHAR(120) NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  created_at_ms BIGINT NOT NULL,
  INDEX idx_reviews_created (created_at_ms),
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS recipes (
  recipe_id VARCHAR(64) NOT NULL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'quick-and-easy',
  cooking_time VARCHAR(60) NOT NULL DEFAULT '20–25 minutes',
  servings VARCHAR(60) NOT NULL DEFAULT '4 servings',
  image MEDIUMTEXT NOT NULL,
  ingredients_json MEDIUMTEXT NOT NULL,
  steps_json MEDIUMTEXT NOT NULL,
  status ENUM('pending', 'approved', 'declined') NOT NULL DEFAULT 'pending',
  admin_note VARCHAR(300) NOT NULL DEFAULT '',
  reviewed_by VARCHAR(64) NOT NULL DEFAULT '',
  created_at_ms BIGINT NOT NULL,
  updated_at_ms BIGINT NOT NULL,
  INDEX idx_recipes_status (status),
  INDEX idx_recipes_user (user_id),
  CONSTRAINT fk_recipes_user FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS catalog_items (
  item_id VARCHAR(100) NOT NULL PRIMARY KEY,
  section VARCHAR(40) NOT NULL,
  name VARCHAR(160) NOT NULL,
  display_label VARCHAR(160) NOT NULL,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  original_price DECIMAL(10, 2) NULL,
  badge VARCHAR(60) NULL,
  unit VARCHAR(60) NOT NULL DEFAULT 'per pack',
  category VARCHAR(40) NOT NULL DEFAULT 'veggie',
  description TEXT NOT NULL,
  image MEDIUMTEXT NOT NULL,
  locations_json TEXT NOT NULL,
  is_custom TINYINT(1) NOT NULL DEFAULT 0,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  is_public TINYINT(1) NOT NULL DEFAULT 1,
  updated_at_ms BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  setting_id VARCHAR(64) NOT NULL PRIMARY KEY,
  hero_title VARCHAR(180) NOT NULL,
  hero_subtitle VARCHAR(255) NOT NULL,
  hero_cta_label VARCHAR(80) NOT NULL,
  hero_image MEDIUMTEXT NOT NULL,
  is_public TINYINT(1) NOT NULL DEFAULT 1,
  updated_at_ms BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(64) NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  created_at_ms BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Primary Admin Account (password is set securely on first Admin Portal login)
INSERT IGNORE INTO users (uid, display_name, email, password_hash, phone_number, role, account_status, created_at_ms, updated_at_ms)
VALUES (
  'admin_primary',
  'Zaira Grace Sanchez',
  'sanchez.zairagrace.sabado@gmail.com',
  '',
  '',
  'admin',
  'active',
  UNIX_TIMESTAMP() * 1000,
  UNIX_TIMESTAMP() * 1000
);
