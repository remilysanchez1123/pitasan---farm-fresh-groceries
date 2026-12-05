// Pitasan Backend Adapter
// Automatically uses live PHP + MySQL endpoints on InfinityFree (`./api/*.php`)
// and falls back seamlessly to localStorage when previewed on a static/Node server.

import {
  PRIMARY_ADMIN_EMAIL,
  buildOrderStatusNotificationCopy,
  getDeliveryAreaConfig,
  validatePhoneNumber,
} from './data.js';

const STORAGE_KEYS = {
  users: 'pitasan_db_users',
  activeUid: 'pitasan_db_active_uid',
  knownShoppers: 'pitasan_db_known_shoppers',
  addresses: 'pitasan_db_addresses',
  carts: 'pitasan_db_carts',
  orders: 'pitasan_db_orders',
  notifications: 'pitasan_db_notifications',
  reviews: 'pitasan_db_reviews',
  recipes: 'pitasan_db_recipes',
  catalog: 'pitasan_db_catalog',
  hero: 'pitasan_db_hero',
  subscriptions: 'pitasan_db_subscriptions',
};

let backendMode = 'local'; // 'php' | 'local'

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function genId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`./api/${path}`, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Backend returned a non-JSON response.');
  }
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function detectBackendMode() {
  try {
    const res = await fetch('./api/health.php', {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (data && data.ok === true && data.backend === 'php-mysql') {
        backendMode = 'php';
        return 'php';
      }
    }
  } catch {
    // Static / Vite preview server: fall back to localStorage
  }
  backendMode = 'local';
  return 'local';
}

export function getBackendMode() {
  return backendMode;
}

function ensureLocalSeed() {
  const users = readJson(STORAGE_KEYS.users, []);
  const hasPrimaryAdmin = users.some(
    (u) => String(u.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL
  );
  if (!hasPrimaryAdmin) {
    users.push({
      uid: 'admin_primary',
      displayName: 'Zaira Grace Sanchez',
      email: PRIMARY_ADMIN_EMAIL,
      phoneNumber: '',
      role: 'admin',
      accountStatus: 'active',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    });
    writeJson(STORAGE_KEYS.users, users);
  }
}

export function loadKnownShoppers() {
  if (backendMode === 'php') {
    return readJson(STORAGE_KEYS.knownShoppers, []);
  }
  ensureLocalSeed();
  const known = readJson(STORAGE_KEYS.knownShoppers, []);
  return Array.isArray(known) ? known : [];
}

function rememberShopper(user) {
  const list = readJson(STORAGE_KEYS.knownShoppers, []);
  const next = [
    {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email || '',
      lastSignedInMs: Date.now(),
    },
    ...list.filter((k) => k.uid !== user.uid),
  ].slice(0, 8);
  writeJson(STORAGE_KEYS.knownShoppers, next);
}

export function forgetKnownShopper(uid) {
  const list = readJson(STORAGE_KEYS.knownShoppers, []);
  const next = list.filter((k) => k.uid !== uid);
  writeJson(STORAGE_KEYS.knownShoppers, next);
  return next;
}

function getLocalActiveUser() {
  ensureLocalSeed();
  const uid = localStorage.getItem(STORAGE_KEYS.activeUid);
  if (!uid) return null;
  const users = readJson(STORAGE_KEYS.users, []);
  const found = users.find((u) => u.uid === uid);
  if (!found) return null;
  const isPrimary = String(found.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
  return {
    ...found,
    role: isPrimary || found.role === 'admin' ? 'admin' : 'viewer',
  };
}

export async function fetchStorefrontState() {
  if (backendMode === 'php') {
    return await apiFetch('auth.php?action=state');
  }

  ensureLocalSeed();
  const user = getLocalActiveUser();
  const allReviews = readJson(STORAGE_KEYS.reviews, []).sort((a, b) => b.createdAtMs - a.createdAtMs);
  const allRecipes = readJson(STORAGE_KEYS.recipes, []).sort((a, b) => b.createdAtMs - a.createdAtMs);
  const catalogItems = readJson(STORAGE_KEYS.catalog, []);
  const heroSetting = readJson(STORAGE_KEYS.hero, null);

  if (!user) {
    return {
      user: null,
      phoneNumber: '',
      addresses: [],
      cart: [],
      orders: [],
      notifications: [],
      reviews: allReviews,
      approvedRecipes: allRecipes.filter((r) => r.status === 'approved'),
      myRecipes: [],
      catalogItems,
      heroSetting,
      isAdmin: false,
    };
  }

  const allAddresses = readJson(STORAGE_KEYS.addresses, {});
  const allCarts = readJson(STORAGE_KEYS.carts, {});
  const allOrders = readJson(STORAGE_KEYS.orders, {});
  const allNotifs = readJson(STORAGE_KEYS.notifications, {});

  return {
    user,
    phoneNumber: user.phoneNumber || '',
    addresses: Array.isArray(allAddresses[user.uid]) ? allAddresses[user.uid] : [],
    cart: Array.isArray(allCarts[user.uid]) ? allCarts[user.uid] : [],
    orders: (Array.isArray(allOrders[user.uid]) ? allOrders[user.uid] : []).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
    ),
    notifications: (Array.isArray(allNotifs[user.uid]) ? allNotifs[user.uid] : []).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
    ),
    reviews: allReviews,
    approvedRecipes: allRecipes.filter((r) => r.status === 'approved'),
    myRecipes: allRecipes.filter((r) => r.userId === user.uid),
    catalogItems,
    heroSetting,
    isAdmin: user.role === 'admin',
  };
}

export async function authSubmit({ mode, name, email, password }) {
  if (backendMode === 'php') {
    const res = await apiFetch('auth.php', {
      method: 'POST',
      body: JSON.stringify({
        action: mode === 'login' ? 'login' : 'signin',
        displayName: name,
        email,
        password: password || '',
      }),
    });
    if (res.user) rememberShopper(res.user);
    return res.user;
  }

  ensureLocalSeed();
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanName && mode === 'signin') {
    throw new Error('Please enter your name to sign in.');
  }
  if (!cleanName && !cleanEmail) {
    throw new Error('Please enter your name or email to log in.');
  }

  const users = readJson(STORAGE_KEYS.users, []);
  let existing = null;
  if (cleanEmail) {
    existing = users.find((u) => String(u.email || '').toLowerCase() === cleanEmail);
  } else if (cleanName) {
    existing = users.find(
      (u) => String(u.displayName || '').toLowerCase() === cleanName.toLowerCase()
    );
  }

  const now = Date.now();
  let nextUser;
  if (existing) {
    if (cleanName && mode === 'signin') {
      existing.displayName = cleanName;
    }
    existing.updatedAtMs = now;
    nextUser = existing;
    writeJson(STORAGE_KEYS.users, users);
  } else {
    const isPrimary = cleanEmail === PRIMARY_ADMIN_EMAIL;
    nextUser = {
      uid: genId('user'),
      displayName: cleanName || cleanEmail.split('@')[0] || 'Pitasan Shopper',
      email: cleanEmail,
      phoneNumber: '',
      role: isPrimary ? 'admin' : 'viewer',
      accountStatus: 'active',
      createdAtMs: now,
      updatedAtMs: now,
    };
    users.push(nextUser);
    writeJson(STORAGE_KEYS.users, users);
  }

  localStorage.setItem(STORAGE_KEYS.activeUid, nextUser.uid);
  rememberShopper(nextUser);
  return nextUser;
}

export async function authResumeShopper(uid) {
  if (backendMode === 'php') {
    throw new Error('Please enter your email and password to log in on the server.');
  }
  const users = readJson(STORAGE_KEYS.users, []);
  const found = users.find((u) => u.uid === uid);
  if (!found) {
    forgetKnownShopper(uid);
    throw new Error('Saved account could not be found.');
  }
  localStorage.setItem(STORAGE_KEYS.activeUid, found.uid);
  rememberShopper(found);
  return found;
}

export async function authSignOut() {
  if (backendMode === 'php') {
    await apiFetch('auth.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'logout' }),
    });
    return;
  }
  localStorage.removeItem(STORAGE_KEYS.activeUid);
}

export async function savePhoneNumber(rawPhone) {
  const check = validatePhoneNumber(rawPhone);
  if (!check.ok) {
    throw new Error(check.error);
  }

  if (backendMode === 'php') {
    const res = await apiFetch('auth.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'update_phone', phoneNumber: check.clean }),
    });
    return res.phoneNumber || check.clean;
  }

  const active = getLocalActiveUser();
  if (!active) throw new Error('Please sign in first.');
  const users = readJson(STORAGE_KEYS.users, []);
  const idx = users.findIndex((u) => u.uid === active.uid);
  if (idx >= 0) {
    users[idx].phoneNumber = check.clean;
    users[idx].updatedAtMs = Date.now();
    writeJson(STORAGE_KEYS.users, users);
  }
  return check.clean;
}

export async function saveAddress(input) {
  const label = String(input.label || '').trim();
  const streetAddress = String(input.streetAddress || '').trim();
  const barangay = String(input.barangay || '').trim();
  const city = String(input.city || '').trim();
  const province = String(input.province || '').trim();
  const landmark = String(input.landmark || '').trim();

  if (!label || !streetAddress || !barangay || !city || !province) {
    throw new Error('Please fill in Label, House/Street, Barangay, City, and Province.');
  }

  const area = getDeliveryAreaConfig(input.areaKey);
  const tier = area.tiers.find((t) => t.id === input.distanceTierId) || area.tiers[0];
  const fullAddress = `${streetAddress}, Brgy. ${barangay}, ${city}, ${province}${
    landmark ? ` (${landmark})` : ''
  }`;

  if (backendMode === 'php') {
    const res = await apiFetch('addresses.php', {
      method: 'POST',
      body: JSON.stringify({
        label,
        areaKey: area.key,
        distanceTierId: tier.id,
        streetAddress,
        barangay,
        city,
        province,
        landmark,
        fullAddress,
      }),
    });
    return res.addressId;
  }

  const active = getLocalActiveUser();
  if (!active) throw new Error('Please sign in first.');
  const all = readJson(STORAGE_KEYS.addresses, {});
  const list = Array.isArray(all[active.uid]) ? all[active.uid] : [];
  const addressId = genId('addr');
  list.unshift({
    id: addressId,
    label,
    areaKey: area.key,
    distanceTierId: tier.id,
    streetAddress,
    barangay,
    city,
    province,
    landmark,
    fullAddress,
    createdAtMs: Date.now(),
  });
  all[active.uid] = list;
  writeJson(STORAGE_KEYS.addresses, all);
  return addressId;
}

export async function deleteAddress(addressId) {
  if (backendMode === 'php') {
    await apiFetch(`addresses.php?id=${encodeURIComponent(addressId)}`, {
      method: 'DELETE',
    });
    return;
  }
  const active = getLocalActiveUser();
  if (!active) return;
  const all = readJson(STORAGE_KEYS.addresses, {});
  all[active.uid] = (all[active.uid] || []).filter((a) => a.id !== addressId);
  writeJson(STORAGE_KEYS.addresses, all);
}

export async function upsertCartItem(product, quantity) {
  if (backendMode === 'php') {
    await apiFetch('cart.php', {
      method: 'POST',
      body: JSON.stringify({
        productId: product.id,
        name: product.name,
        displayLabel: product.displayLabel || product.name,
        price: Number(product.price),
        image: product.image,
        unit: product.unit,
        quantity: Number(quantity),
      }),
    });
    return;
  }

  const active = getLocalActiveUser();
  if (!active) return;
  const all = readJson(STORAGE_KEYS.carts, {});
  const list = Array.isArray(all[active.uid]) ? all[active.uid] : [];
  const idx = list.findIndex((c) => c.product.id === product.id);
  if (quantity <= 0) {
    all[active.uid] = list.filter((c) => c.product.id !== product.id);
  } else if (idx >= 0) {
    list[idx] = { product, quantity };
    all[active.uid] = list;
  } else {
    list.push({ product, quantity });
    all[active.uid] = list;
  }
  writeJson(STORAGE_KEYS.carts, all);
}

export async function deleteCartItem(productId) {
  if (backendMode === 'php') {
    await apiFetch(`cart.php?productId=${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
    return;
  }
  const active = getLocalActiveUser();
  if (!active) return;
  const all = readJson(STORAGE_KEYS.carts, {});
  all[active.uid] = (all[active.uid] || []).filter((c) => c.product.id !== productId);
  writeJson(STORAGE_KEYS.carts, all);
}

export async function placeOrder(details, cartItems) {
  const phoneCheck = validatePhoneNumber(details.contactPhone);
  if (!phoneCheck.ok) {
    throw new Error(phoneCheck.error);
  }
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error('Your basket is empty.');
  }

  if (backendMode === 'php') {
    const res = await apiFetch('orders.php', {
      method: 'POST',
      body: JSON.stringify({
        paymentMethod: details.paymentMethod,
        deliveryLocation: details.deliveryLocation,
        deliveryArea: details.deliveryArea,
        distanceRange: details.distanceRange,
        deliveryFee: Number(details.deliveryFee || 0),
        contactPhone: phoneCheck.clean,
        items: cartItems.map((it) => ({
          productId: it.product.id,
          name: it.product.name,
          price: Number(it.product.price),
          quantity: Number(it.quantity),
        })),
      }),
    });
    return res.order;
  }

  const active = getLocalActiveUser();
  if (!active) throw new Error('Please sign in first.');

  const subtotal = cartItems.reduce((sum, it) => sum + Number(it.product.price) * Number(it.quantity), 0);
  const deliveryFee = Number(details.deliveryFee || 0);
  const totalAmount = subtotal + deliveryFee;
  const orderId = genId('ord');
  const now = Date.now();

  const order = {
    id: orderId,
    userId: active.uid,
    subtotal,
    deliveryFee,
    totalAmount,
    deliveryArea: details.deliveryArea,
    distanceRange: details.distanceRange,
    status: 'pending',
    itemCount: cartItems.reduce((sum, it) => sum + Number(it.quantity), 0),
    paymentMethod: details.paymentMethod,
    paymentStatus: 'unpaid',
    mayaCheckoutId: '',
    mayaRequestRef: '',
    mayaPaymentChannel: '',
    deliveryLocation: details.deliveryLocation,
    contactPhone: phoneCheck.clean,
    createdAtMs: now,
    items: cartItems.map((it) => ({
      productId: it.product.id,
      name: it.product.name,
      quantity: Number(it.quantity),
      price: Number(it.product.price),
    })),
  };

  const allOrders = readJson(STORAGE_KEYS.orders, {});
  const userOrders = Array.isArray(allOrders[active.uid]) ? allOrders[active.uid] : [];
  userOrders.unshift(order);
  allOrders[active.uid] = userOrders;
  writeJson(STORAGE_KEYS.orders, allOrders);

  // Clear cart & sync contact phone back to profile if needed
  const allCarts = readJson(STORAGE_KEYS.carts, {});
  allCarts[active.uid] = [];
  writeJson(STORAGE_KEYS.carts, allCarts);

  if (!active.phoneNumber) {
    await savePhoneNumber(phoneCheck.clean);
  }

  return order;
}

export async function createMayaSandboxCheckout(details, cartItems) {
  const phoneCheck = validatePhoneNumber(details.contactPhone);
  if (!phoneCheck.ok) {
    throw new Error(phoneCheck.error);
  }
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error('Your basket is empty.');
  }

  if (backendMode === 'php') {
    return apiFetch('maya.php?action=checkout', {
      method: 'POST',
      body: JSON.stringify({
        deliveryLocation: details.deliveryLocation,
        deliveryArea: details.deliveryArea,
        distanceRange: details.distanceRange,
        deliveryFee: Number(details.deliveryFee || 0),
        contactPhone: phoneCheck.clean,
        items: cartItems.map((it) => ({
          productId: it.product.id,
          name: it.product.name,
          price: Number(it.product.price),
          quantity: Number(it.quantity),
        })),
      }),
    });
  }

  const active = getLocalActiveUser();
  if (!active) throw new Error('Please sign in first.');

  const subtotal = cartItems.reduce((sum, it) => sum + Number(it.product.price) * Number(it.quantity), 0);
  const deliveryFee = Number(details.deliveryFee || 0);
  const totalAmount = subtotal + deliveryFee;
  const orderId = genId('ord');
  const checkoutId = genId('sim_chk');
  const requestRef = `PTSN-${Math.random().toString(36).slice(2, 8).toUpperCase()}${Date.now().toString(36).slice(-4).toUpperCase()}`;
  const now = Date.now();

  const order = {
    id: orderId,
    userId: active.uid,
    subtotal,
    deliveryFee,
    totalAmount,
    deliveryArea: details.deliveryArea,
    distanceRange: details.distanceRange,
    status: 'pending',
    itemCount: cartItems.reduce((sum, it) => sum + Number(it.quantity), 0),
    paymentMethod: 'Maya Sandbox',
    paymentStatus: 'pending_payment',
    mayaCheckoutId: checkoutId,
    mayaRequestRef: requestRef,
    mayaPaymentChannel: '',
    deliveryLocation: details.deliveryLocation,
    contactPhone: phoneCheck.clean,
    createdAtMs: now,
    items: cartItems.map((it) => ({
      productId: it.product.id,
      name: it.product.name,
      quantity: Number(it.quantity),
      price: Number(it.product.price),
    })),
  };

  const allOrders = readJson(STORAGE_KEYS.orders, {});
  const userOrders = Array.isArray(allOrders[active.uid]) ? allOrders[active.uid] : [];
  userOrders.unshift(order);
  allOrders[active.uid] = userOrders;
  writeJson(STORAGE_KEYS.orders, allOrders);

  const allCarts = readJson(STORAGE_KEYS.carts, {});
  allCarts[active.uid] = [];
  writeJson(STORAGE_KEYS.carts, allCarts);

  if (!active.phoneNumber) {
    await savePhoneNumber(phoneCheck.clean);
  }

  return {
    mode: 'simulator',
    checkoutId,
    requestRef,
    order,
  };
}

export async function settleMayaSandboxSimulation({ orderId, outcome, channel }) {
  if (backendMode === 'php') {
    return apiFetch('maya.php?action=simulate_result', {
      method: 'POST',
      body: JSON.stringify({ orderId, outcome, channel }),
    });
  }

  const active = getLocalActiveUser();
  if (!active) throw new Error('Please sign in first.');

  const allOrders = readJson(STORAGE_KEYS.orders, {});
  const userOrders = Array.isArray(allOrders[active.uid]) ? allOrders[active.uid] : [];
  let updatedOrder = null;
  allOrders[active.uid] = userOrders.map((o) => {
    if (o.id !== orderId) return o;
    updatedOrder = {
      ...o,
      paymentStatus: outcome,
      mayaPaymentChannel: channel || 'Maya Wallet (Sandbox)',
    };
    return updatedOrder;
  });
  writeJson(STORAGE_KEYS.orders, allOrders);

  if (outcome === 'paid' && updatedOrder) {
    const shortId = String(orderId).slice(-6);
    const allNotifs = readJson(STORAGE_KEYS.notifications, {});
    const list = Array.isArray(allNotifs[active.uid]) ? allNotifs[active.uid] : [];
    list.unshift({
      notificationId: genId('notif'),
      userId: active.uid,
      orderId,
      status: 'pending',
      title: `Maya Sandbox Payment Received (#${shortId})`,
      message: `Your Maya Sandbox payment via ${channel || 'Maya Wallet (Sandbox)'} succeeded! Order #${shortId} is now awaiting admin confirmation.`,
      isRead: false,
      createdAtMs: Date.now(),
    });
    allNotifs[active.uid] = list;
    writeJson(STORAGE_KEYS.notifications, allNotifs);
  }

  return { paymentStatus: outcome, channel: channel || 'Maya Wallet (Sandbox)' };
}

export async function verifyMayaSandboxReturn(orderId, hintStatus = '') {
  if (backendMode !== 'php') {
    return null;
  }
  return apiFetch('maya.php?action=verify', {
    method: 'POST',
    body: JSON.stringify({ orderId, hintStatus }),
  });
}

export async function cancelPendingOrder(orderId) {
  if (!orderId) throw new Error('Missing order ID.');
  if (backendMode === 'php') {
    return apiFetch('orders.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'cancel', orderId }),
    });
  }

  const active = getLocalActiveUser();
  if (!active) throw new Error('Please sign in first.');

  const allOrders = readJson(STORAGE_KEYS.orders, {});
  const userOrders = Array.isArray(allOrders[active.uid]) ? allOrders[active.uid] : [];
  const target = userOrders.find((o) => o.id === orderId);
  if (!target) {
    throw new Error('Order not found.');
  }
  if ((target.status || 'pending') !== 'pending') {
    throw new Error('Only pending orders can be cancelled.');
  }

  const nextPaymentStatus =
    target.paymentStatus === 'pending_payment' ? 'cancelled' : target.paymentStatus || 'unpaid';

  allOrders[active.uid] = userOrders.map((o) =>
    o.id === orderId
      ? {
          ...o,
          status: 'cancelled',
          paymentStatus: nextPaymentStatus,
          updatedAtMs: Date.now(),
        }
      : o
  );
  writeJson(STORAGE_KEYS.orders, allOrders);

  const shortId = String(orderId).slice(-6);
  const allNotifs = readJson(STORAGE_KEYS.notifications, {});
  const list = Array.isArray(allNotifs[active.uid]) ? allNotifs[active.uid] : [];
  list.unshift({
    notificationId: genId('notif'),
    userId: active.uid,
    orderId,
    status: 'cancelled',
    title: `Order #${shortId} Cancelled`,
    message: `Your pending order #${shortId} has been cancelled.`,
    isRead: false,
    createdAtMs: Date.now(),
  });
  allNotifs[active.uid] = list;
  writeJson(STORAGE_KEYS.notifications, allNotifs);

  return { ok: true, status: 'cancelled', paymentStatus: nextPaymentStatus };
}

export async function markNotificationRead(notificationId) {
  if (backendMode === 'php') {
    await apiFetch('notifications.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'mark_read', notificationId }),
    });
    return;
  }
  const active = getLocalActiveUser();
  if (!active) return;
  const all = readJson(STORAGE_KEYS.notifications, {});
  all[active.uid] = (all[active.uid] || []).map((n) =>
    n.notificationId === notificationId ? { ...n, isRead: true } : n
  );
  writeJson(STORAGE_KEYS.notifications, all);
}

export async function markAllNotificationsRead() {
  if (backendMode === 'php') {
    await apiFetch('notifications.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'mark_all_read' }),
    });
    return;
  }
  const active = getLocalActiveUser();
  if (!active) return;
  const all = readJson(STORAGE_KEYS.notifications, {});
  all[active.uid] = (all[active.uid] || []).map((n) => ({ ...n, isRead: true }));
  writeJson(STORAGE_KEYS.notifications, all);
}

export async function submitReview(input) {
  const comment = String(input.comment || '').trim();
  if (comment.length < 5) {
    throw new Error('Please write at least 5 characters sharing your experience.');
  }

  if (backendMode === 'php') {
    const res = await apiFetch('reviews.php', {
      method: 'POST',
      body: JSON.stringify({
        reviewerName: input.reviewerName,
        areaKey: input.areaKey,
        rating: Number(input.rating),
        favoriteItem: String(input.favoriteItem || '').trim(),
        comment,
      }),
    });
    return res.review;
  }

  const active = getLocalActiveUser();
  if (!active) throw new Error('Please sign in first.');
  const list = readJson(STORAGE_KEYS.reviews, []);
  const review = {
    id: genId('rev'),
    userId: active.uid,
    reviewerName: input.reviewerName || active.displayName || 'Pitasan Shopper',
    areaKey: input.areaKey || 'quezon-city',
    rating: Math.max(1, Math.min(5, Math.round(Number(input.rating || 5)))),
    favoriteItem: String(input.favoriteItem || '').trim(),
    comment,
    createdAtMs: Date.now(),
  };
  list.unshift(review);
  writeJson(STORAGE_KEYS.reviews, list);
  return review;
}

export async function deleteReview(reviewId) {
  if (backendMode === 'php') {
    await apiFetch(`reviews.php?id=${encodeURIComponent(reviewId)}`, {
      method: 'DELETE',
    });
    return;
  }
  const list = readJson(STORAGE_KEYS.reviews, []);
  writeJson(
    STORAGE_KEYS.reviews,
    list.filter((r) => r.id !== reviewId)
  );
}

export async function submitCommunityRecipe(input) {
  if (!String(input.name || '').trim()) {
    throw new Error('Please enter a recipe title.');
  }

  if (backendMode === 'php') {
    const res = await apiFetch('recipes.php', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return res.recipe;
  }

  const active = getLocalActiveUser();
  if (!active) throw new Error('Please sign in to submit a recipe.');
  const now = Date.now();
  const recipe = {
    recipeId: genId('rec'),
    userId: active.uid,
    authorName: active.displayName || 'Pitasan Home Cook',
    name: String(input.name).trim(),
    category: input.category || 'quick-and-easy',
    cookingTime: String(input.cookingTime || '20–25 minutes').trim(),
    servings: String(input.servings || '4 servings').trim(),
    image: input.image || './assets/extracted/dish-ginisang-kangkong.png',
    ingredients: input.ingredients || [],
    steps: input.steps || [],
    status: 'pending',
    createdAtMs: now,
    updatedAtMs: now,
  };
  const list = readJson(STORAGE_KEYS.recipes, []);
  list.unshift(recipe);
  writeJson(STORAGE_KEYS.recipes, list);
  return recipe;
}

export async function deleteCommunityRecipe(recipeId) {
  if (backendMode === 'php') {
    await apiFetch(`recipes.php?id=${encodeURIComponent(recipeId)}`, {
      method: 'DELETE',
    });
    return;
  }
  const list = readJson(STORAGE_KEYS.recipes, []);
  writeJson(
    STORAGE_KEYS.recipes,
    list.filter((r) => r.recipeId !== recipeId)
  );
}

export async function subscribeNewsletter(email) {
  const clean = String(email || '').trim();
  if (!clean) throw new Error('Please enter a valid email address.');
  if (backendMode === 'php') {
    await apiFetch('subscribe.php', {
      method: 'POST',
      body: JSON.stringify({ email: clean }),
    });
    return;
  }
  const list = readJson(STORAGE_KEYS.subscriptions, []);
  if (!list.some((s) => s.email === clean)) {
    list.push({ email: clean, createdAtMs: Date.now() });
    writeJson(STORAGE_KEYS.subscriptions, list);
  }
}

// ==================== ADMIN API ====================

export async function adminSignIn({ email, password }) {
  if (backendMode === 'php') {
    const res = await apiFetch('auth.php', {
      method: 'POST',
      body: JSON.stringify({
        action: 'admin_login',
        email,
        password,
      }),
    });
    return res.user;
  }

  ensureLocalSeed();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Please enter your admin email address.');
  }
  const users = readJson(STORAGE_KEYS.users, []);
  const matched = users.find((u) => String(u.email || '').toLowerCase() === cleanEmail);
  if (!matched) {
    throw new Error('Account not found. Sign in with the primary Admin email.');
  }
  localStorage.setItem(STORAGE_KEYS.activeUid, matched.uid);
  return matched;
}

export async function adminFetchWorkspaceData() {
  if (backendMode === 'php') {
    return await apiFetch('admin.php?action=workspace');
  }

  ensureLocalSeed();
  const users = readJson(STORAGE_KEYS.users, []).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  const ordersByUser = readJson(STORAGE_KEYS.orders, {});
  const orders = [];
  for (const [uid, list] of Object.entries(ordersByUser)) {
    if (Array.isArray(list)) {
      for (const ord of list) {
        orders.push({ ...ord, orderId: ord.id, userId: ord.userId || uid });
      }
    }
  }
  orders.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

  const recipes = readJson(STORAGE_KEYS.recipes, []).sort((a, b) => {
    if (a.status === 'pending' && b.status !== 'pending') return -1;
    if (b.status === 'pending' && a.status !== 'pending') return 1;
    return (b.createdAtMs || 0) - (a.createdAtMs || 0);
  });

  const reviews = readJson(STORAGE_KEYS.reviews, []).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );

  return { accounts: users, orders, recipes, reviews };
}

export async function adminUpdateOrderStatus({ userId, orderId, status, paymentMethod, deliveryArea }) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({
        action: 'update_order_status',
        userId,
        orderId,
        status,
        paymentMethod,
        deliveryArea,
      }),
    });
    return;
  }

  const allOrders = readJson(STORAGE_KEYS.orders, {});
  const userList = Array.isArray(allOrders[userId]) ? allOrders[userId] : [];
  allOrders[userId] = userList.map((o) =>
    o.id === orderId ? { ...o, status, updatedAtMs: Date.now() } : o
  );
  writeJson(STORAGE_KEYS.orders, allOrders);

  const copy = buildOrderStatusNotificationCopy(orderId, status, {
    paymentMethod,
    deliveryArea,
  });
  const allNotifs = readJson(STORAGE_KEYS.notifications, {});
  const userNotifs = Array.isArray(allNotifs[userId]) ? allNotifs[userId] : [];
  userNotifs.unshift({
    notificationId: genId('notif'),
    userId,
    orderId,
    status,
    title: copy.title,
    message: copy.message,
    isRead: false,
    createdAtMs: Date.now(),
  });
  allNotifs[userId] = userNotifs;
  writeJson(STORAGE_KEYS.notifications, allNotifs);
}

export async function adminModerateRecipe({ recipeId, status, adminNote }) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({
        action: 'moderate_recipe',
        recipeId,
        status,
        adminNote: adminNote || '',
      }),
    });
    return;
  }

  const list = readJson(STORAGE_KEYS.recipes, []);
  const next = list.map((r) =>
    r.recipeId === recipeId
      ? { ...r, status, adminNote: String(adminNote || '').trim(), updatedAtMs: Date.now() }
      : r
  );
  writeJson(STORAGE_KEYS.recipes, next);
}

export async function adminDeleteRecipe(recipeId) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete_recipe', recipeId }),
    });
    return;
  }
  await deleteCommunityRecipe(recipeId);
}

export async function adminDeleteReview(reviewId) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete_review', reviewId }),
    });
    return;
  }
  await deleteReview(reviewId);
}

export async function adminUpsertCatalogItem(item) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'upsert_catalog_item', item }),
    });
    return;
  }

  const list = readJson(STORAGE_KEYS.catalog, []);
  const idx = list.findIndex((c) => c.itemId === item.itemId);
  const record = { ...item, updatedAtMs: Date.now(), isPublic: true };
  if (idx >= 0) list[idx] = record;
  else list.push(record);
  writeJson(STORAGE_KEYS.catalog, list);
}

export async function adminDeleteCatalogItem(itemId) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'delete_catalog_item', itemId }),
    });
    return;
  }
  const list = readJson(STORAGE_KEYS.catalog, []);
  writeJson(
    STORAGE_KEYS.catalog,
    list.filter((c) => c.itemId !== itemId)
  );
}

export async function adminSaveHero(hero) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'save_hero', hero }),
    });
    return;
  }
  writeJson(STORAGE_KEYS.hero, { ...hero, settingId: 'hero', updatedAtMs: Date.now() });
}

export async function adminResetHero() {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'reset_hero' }),
    });
    return;
  }
  localStorage.removeItem(STORAGE_KEYS.hero);
}

export async function adminSetAccountStatus(uid, accountStatus) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'set_account_status', uid, accountStatus }),
    });
    return;
  }
  const users = readJson(STORAGE_KEYS.users, []);
  writeJson(
    STORAGE_KEYS.users,
    users.map((u) => (u.uid === uid ? { ...u, accountStatus, updatedAtMs: Date.now() } : u))
  );
}

export async function adminSetAccountRole(uid, makeAdmin) {
  if (backendMode === 'php') {
    await apiFetch('admin.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'set_account_role', uid, makeAdmin }),
    });
    return;
  }
  const users = readJson(STORAGE_KEYS.users, []);
  writeJson(
    STORAGE_KEYS.users,
    users.map((u) =>
      u.uid === uid ? { ...u, role: makeAdmin ? 'admin' : 'viewer', updatedAtMs: Date.now() } : u
    )
  );
}
