# Pitasan Farm Fresh Groceries — InfinityFree PHP + MySQL Setup Guide

Your entire Pitasan storefront is now pure **HTML, CSS, and Vanilla JavaScript** backed by **PHP (`api/*.php`)** and **MySQL (`sql/pitasan_schema.sql`)** for InfinityFree hosting.

## 1. Create Your MySQL Database on InfinityFree
1. Log into your **InfinityFree Client Area** -> **Control Panel (cPanel / VistaPanel)**.
2. Open **MySQL Databases** and create a new database (for example, `pitasan`).
3. Note your **MySQL Hostname** (e.g., `sql302.infinityfree.com`), **Database Name** (e.g., `if0_12345678_pitasan`), **Username** (`if0_12345678`), and **Database Password**.
4. Open **phpMyAdmin** for that database, click **Import**, and upload **`sql/pitasan_schema.sql`**.

## 2. Configure `api/config.php`
Open `api/config.php` (inside `dist/api/config.php` or `public/api/config.php`) and update the 4 database constants at the top:

```php
define('DB_HOST', 'sqlXXX.infinityfree.com');
define('DB_NAME', 'if0_XXXXXXXX_pitasan');
define('DB_USER', 'if0_XXXXXXXX');
define('DB_PASS', 'YOUR_VISTAPANEL_PASSWORD');
```

## 3. Upload Files to `htdocs/`
1. Run `npm run build` (if working locally) or upload the built `dist/` folder contents directly into your InfinityFree **`htdocs/`** directory via File Manager or FileZilla FTP.
2. Confirm `htdocs/` contains:
   - `index.html`
   - `css/styles.css`
   - `js/` (`app.js`, `data.js`, `api.js`, `modals.js`, `admin.js`)
   - `assets/`
   - `api/` (`config.php`, `health.php`, `auth.php`, `addresses.php`, `cart.php`, `orders.php`, `notifications.php`, `reviews.php`, `recipes.php`, `subscribe.php`, `admin.php`)

## 4. First Admin Login (`#admin`)
- Visit `https://your-domain.infinityfreeapp.com/#admin`.
- Enter the primary admin email (`sanchez.zairagrace.sabado@gmail.com`) and choose your new Admin password (minimum 6 characters).
- On your very first Admin Portal login, PHP hashes and saves that password securely in the `users` table (`password_hash`). All future logins verify against it.

## 5. Enable Live Maya (PayMaya) Sandbox Checkout (Optional)
1. Get free Sandbox keys (`pk-sandbox-...` and `sk-sandbox-...`) from Maya Business Manager / Maya Developer Portal.
2. Open `api/config.php` and fill in `MAYA_PUBLIC_KEY` and `MAYA_SECRET_KEY`.
3. Upload `api/maya.php` and the updated `sql/pitasan_schema.sql`. Until keys are entered, shoppers can still test the built-in in-app Maya Sandbox Checkout Simulator.

