// Pitasan Operations — Admin Login Portal & 7-Tab Admin Dashboard (Pure Vanilla JS)
import {
  BUILTIN_IMAGE_PRESETS,
  DEFAULT_HERO_SETTINGS,
  DELIVERY_AREAS,
  LOCATION_OPTIONS,
  ORDER_STATUS_META,
  ORDER_STATUS_STEPS,
  PRIMARY_ADMIN_EMAIL,
  RECIPE_CATEGORIES,
  escapeHtml,
  getDeliveryAreaConfig,
  safeImageUrl,
} from './data.js';

const SECTION_LABELS = {
  'best-seller': 'Best Sellers',
  veggie: 'Vegetables',
  fruit: 'Fruits',
  'weekly-deal': 'Weekly Deals',
  'healthy-pick': 'Healthy Picks',
};

function formatDateTime(ms) {
  if (!ms) return '—';
  try {
    return new Intl.DateTimeFormat('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '—';
  }
}

function renderAdminLogin(state) {
  const { user, admin, backendMode } = state;
  const isViewerOnly = Boolean(user && !state.isAdmin);

  return `
    <div class="admin-login-screen">
      <div style="width:100%;max-width:460px;">
        <button type="button" style="background:none;border:none;padding:0;margin-bottom:18px;font-size:13px;font-weight:700;color:var(--text-muted);" data-action="admin-back-store">
          ← Back to Pitasan Storefront
        </button>

        <div class="admin-login-card" style="display:flex;flex-direction:column;gap:20px;">
          <div style="display:flex;align-items:flex-start;gap:14px;">
            <img src="./assets/extracted/logo-header.png" alt="Pitasan" style="width:44px;height:44px;object-fit:contain;flex-shrink:0;" />
            <div>
              <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:var(--text-muted);">PITASAN OPERATIONS</div>
              <h1 class="font-serif-display" style="margin:2px 0 0;font-size:24px;color:var(--green-dark);">Admin Portal Login</h1>
            </div>
          </div>

          <div style="border-top:1px solid #e9efe6;padding-top:18px;display:flex;flex-direction:column;gap:14px;">
            ${
              isViewerOnly
                ? `
                <div class="admin-alert-amber">
                  <span style="font-size:18px;line-height:1;">🛡️</span>
                  <div>
                    <strong style="color:var(--green-dark);display:block;margin-bottom:4px;">Viewer Account — Admin Access Required</strong>
                    Signed in as <strong style="color:var(--green-dark);">${escapeHtml(user.email || user.displayName)}</strong>.
                    Viewer accounts can browse and shop on Pitasan, but only authorized Admin accounts can modify storefront content or manage users.
                  </div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;">
                  <button type="button" class="btn-primary" style="flex:1;border-radius:10px;" data-action="admin-switch-account">Switch Account</button>
                  <button type="button" class="btn-outline" style="border-radius:10px;" data-action="admin-signout">↪ Sign Out</button>
                </div>
                `
                : `
                <p style="margin:0;font-size:13.5px;color:var(--text-body);line-height:1.5;">
                  Sign in with an authorized Admin account to manage customer orders, reviews, community recipes, storefront products, and shopper accounts.
                </p>

                <div style="border:1px solid #e5ebe2;background:#f8faf7;border-radius:10px;padding:12px;font-size:12px;color:var(--text-body);">
                  <div style="font-weight:800;color:var(--green-dark);margin-bottom:4px;">✔ Role Enforcement Active</div>
                  <div>Primary Owner: <strong>${escapeHtml(PRIMARY_ADMIN_EMAIL)}</strong></div>
                  <div>Viewer-only sessions cannot access the Admin Dashboard.</div>
                </div>

                <form data-form="admin-login" style="display:flex;flex-direction:column;gap:10px;">
                  <div>
                    <label class="field-label">Admin Email Address *</label>
                    <input
                      type="email"
                      required
                      class="pitasan-input"
                      data-admin-field="loginEmail"
                      value="${escapeHtml(admin.loginEmail)}"
                      placeholder="${escapeHtml(PRIMARY_ADMIN_EMAIL)}"
                    />
                  </div>
                  ${
                    backendMode === 'php'
                      ? `
                      <div>
                        <label class="field-label">Admin Password *</label>
                        <input
                          type="password"
                          required
                          minlength="6"
                          class="pitasan-input"
                          data-admin-field="loginPassword"
                          value="${escapeHtml(admin.loginPassword)}"
                          placeholder="Enter admin password (first login sets password)"
                        />
                      </div>`
                      : ''
                  }
                  <button type="submit" class="btn-primary" style="border-radius:10px;padding:12px;font-size:14px;" ${admin.loginBusy ? 'disabled' : ''}>
                    ${admin.loginBusy ? 'Authenticating...' : '🔒 Sign In to Admin Portal'}
                  </button>
                </form>
                `
            }

            ${admin.loginError ? `<div class="alert-error">${escapeHtml(admin.loginError)}</div>` : ''}
          </div>
        </div>

        <p style="text-align:center;font-size:11.5px;color:#6d7f65;margin-top:24px;">
          Pitasan Farm Fresh Groceries · Admin Portal
        </p>
      </div>
    </div>
  `;
}

function renderProductEditorModal(state) {
  const { editor, editorError, editorBusy, imageProcessing } = state.admin;
  if (!editor) return '';

  return `
    <div class="modal-backdrop" data-backdrop="admin-editor">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Product Editor">
        <div class="modal-dark-header">
          <h3 class="font-serif-display" style="margin:0;font-size:19px;">
            ${editor.mode === 'create' ? 'Add New Product' : `Edit ${escapeHtml(editor.name)}`}
          </h3>
          <button type="button" class="modal-close-btn" data-action="admin-close-editor" aria-label="Close">✕</button>
        </div>
        <form class="modal-body" data-form="admin-product-editor">
          <div class="grid-2">
            <div>
              <label class="field-label">Catalog Section *</label>
              <select class="pitasan-select" data-editor-field="section" ${editor.mode === 'edit' ? 'disabled' : ''}>
                ${Object.entries(SECTION_LABELS)
                  .map(([k, lbl]) => `<option value="${k}" ${editor.section === k ? 'selected' : ''}>${escapeHtml(lbl)}</option>`)
                  .join('')}
              </select>
            </div>
            <div>
              <label class="field-label">Category *</label>
              <select class="pitasan-select" data-editor-field="category">
                <option value="veggie" ${editor.category === 'veggie' ? 'selected' : ''}>Vegetables</option>
                <option value="fruit" ${editor.category === 'fruit' ? 'selected' : ''}>Fruits</option>
                <option value="wholesome" ${editor.category === 'wholesome' ? 'selected' : ''}>Wholesome / Bundles</option>
              </select>
            </div>
          </div>

          <div class="grid-2">
            <div>
              <label class="field-label">Product Name *</label>
              <input type="text" required class="pitasan-input" data-editor-field="name" value="${escapeHtml(editor.name)}" placeholder="e.g., Fresh Talong" />
            </div>
            <div>
              <label class="field-label">Display Label</label>
              <input type="text" class="pitasan-input" data-editor-field="displayLabel" value="${escapeHtml(editor.displayLabel)}" placeholder="Card title" />
            </div>
          </div>

          <div class="grid-2">
            <div>
              <label class="field-label">Price (₱) *</label>
              <input type="number" step="0.01" min="0" required class="pitasan-input" data-editor-field="price" value="${escapeHtml(editor.price)}" />
            </div>
            <div>
              <label class="field-label">Unit Label *</label>
              <input type="text" required class="pitasan-input" data-editor-field="unit" value="${escapeHtml(editor.unit)}" placeholder="e.g., per pack, per bundle" />
            </div>
          </div>

          ${
            editor.section === 'weekly-deal'
              ? `<div class="grid-2">
                  <div>
                    <label class="field-label">Original Price (₱)</label>
                    <input type="number" step="0.01" min="0" class="pitasan-input" data-editor-field="originalPrice" value="${escapeHtml(editor.originalPrice || '')}" />
                  </div>
                  <div>
                    <label class="field-label">Promo Badge</label>
                    <input type="text" class="pitasan-input" data-editor-field="badge" value="${escapeHtml(editor.badge || '')}" placeholder="e.g., 20% OFF" />
                  </div>
                </div>`
              : ''
          }

          <div>
            <label class="field-label">Description</label>
            <textarea rows="2" class="pitasan-textarea" data-editor-field="description">${escapeHtml(editor.description)}</textarea>
          </div>

          <div class="mint-card" style="display:flex;flex-direction:column;gap:8px;">
            <label class="field-label" style="margin:0;">Product Image</label>
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
              <img src="${safeImageUrl(editor.image)}" alt="Preview" style="width:64px;height:64px;object-fit:contain;background:#fff;border-radius:10px;border:1px solid var(--border-soft);padding:4px;" />
              <div style="flex:1;min-width:190px;display:flex;flex-direction:column;gap:6px;">
                <select class="pitasan-select" data-action="admin-editor-preset">
                  <option value="">Choose built-in produce image...</option>
                  ${BUILTIN_IMAGE_PRESETS.map(
                    (p) => `<option value="${escapeHtml(p.url)}" ${editor.image === p.url ? 'selected' : ''}>${escapeHtml(p.label)}</option>`
                  ).join('')}
                </select>
                <label class="btn-outline btn-sm" style="display:inline-flex;align-items:center;gap:6px;width:fit-content;cursor:pointer;">
                  <span>${imageProcessing ? 'Compressing...' : '⬆ Upload Custom Photo'}</span>
                  <input type="file" accept="image/*" style="display:none;" data-file-upload="admin-product" />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label class="field-label">Available Delivery Locations</label>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${LOCATION_OPTIONS.map((loc) => {
                const checked = (editor.locations || []).includes(loc.key);
                return `<label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;cursor:pointer;">
                  <input type="checkbox" ${checked ? 'checked' : ''} data-action="admin-editor-loc" data-value="${loc.key}" />
                  ${escapeHtml(loc.label)}
                </label>`;
              }).join('')}
            </div>
          </div>

          ${editorError ? `<div class="alert-error">${escapeHtml(editorError)}</div>` : ''}

          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-outline btn-sm" data-action="admin-close-editor">Cancel</button>
            <button type="submit" class="btn-primary btn-sm" ${editorBusy || imageProcessing ? 'disabled' : ''}>
              ${editorBusy ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderAdminPortal(state) {
  if (!state.user || !state.isAdmin) {
    return renderAdminLogin(state);
  }

  const { admin, mergedCatalog } = state;
  const { workspace } = admin;
  const orders = workspace.orders || [];
  const reviews = workspace.reviews || [];
  const recipes = workspace.recipes || [];
  const accounts = workspace.accounts || [];

  const pendingOrdersCount = orders.filter((o) => (o.status || 'pending') === 'pending').length;
  const pendingRecipesCount = recipes.filter((r) => r.status === 'pending').length;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) / reviews.length).toFixed(1)
      : '—';

  const navItems = [
    { key: 'overview', label: 'Overview', badge: '' },
    { key: 'orders', label: 'Customer Orders', badge: pendingOrdersCount > 0 ? String(pendingOrdersCount) : '' },
    { key: 'reviews', label: 'Customer Reviews', badge: reviews.length > 0 ? String(reviews.length) : '' },
    { key: 'recipes', label: 'User Recipes', badge: pendingRecipesCount > 0 ? String(pendingRecipesCount) : '' },
    { key: 'products', label: 'Content & Products', badge: String(mergedCatalog.adminEntries.filter((p) => !p.isDeleted).length) },
    { key: 'hero', label: 'Hero & Banners', badge: '' },
    { key: 'accounts', label: 'Accounts', badge: String(accounts.length) },
  ];

  let mainBody = '';

  if (admin.tab === 'overview') {
    mainBody = `
      <div class="admin-kpi-grid">
        <div class="surface-card">
          <div style="font-size:12px;font-weight:700;color:var(--text-muted);">Pending Orders</div>
          <div style="font-size:28px;font-weight:900;color:var(--green-dark);margin-top:4px;">${pendingOrdersCount}</div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;">${orders.length} total orders</div>
        </div>
        <div class="surface-card">
          <div style="font-size:12px;font-weight:700;color:var(--text-muted);">Customer Reviews</div>
          <div style="font-size:28px;font-weight:900;color:var(--green-dark);margin-top:4px;">${avgRating} ★</div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;">${reviews.length} shopper review${reviews.length === 1 ? '' : 's'}</div>
        </div>
        <div class="surface-card">
          <div style="font-size:12px;font-weight:700;color:var(--text-muted);">Pending User Recipes</div>
          <div style="font-size:28px;font-weight:900;color:var(--green-dark);margin-top:4px;">${pendingRecipesCount}</div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;">${recipes.length} community submissions</div>
        </div>
        <div class="surface-card">
          <div style="font-size:12px;font-weight:700;color:var(--text-muted);">Active Storefront Products</div>
          <div style="font-size:28px;font-weight:900;color:var(--green-dark);margin-top:4px;">${mergedCatalog.adminEntries.filter((p) => !p.isDeleted).length}</div>
          <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px;">${accounts.length} registered accounts</div>
        </div>
      </div>

      <div class="admin-panel">
        <div class="admin-panel-head">
          <strong style="font-size:15px;">Quick Operations</strong>
        </div>
        <div class="admin-panel-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="btn-primary btn-sm" data-action="admin-tab" data-tab="orders">Manage Orders (${pendingOrdersCount} pending)</button>
            <button type="button" class="btn-outline btn-sm" data-action="admin-tab" data-tab="reviews">View Customer Reviews (${reviews.length})</button>
            <button type="button" class="btn-outline btn-sm" data-action="admin-tab" data-tab="recipes">Moderate Recipes (${pendingRecipesCount} pending)</button>
            <button type="button" class="btn-yellow btn-sm" data-action="admin-open-create">+ Add New Product</button>
          </div>
        </div>
      </div>
    `;
  } else if (admin.tab === 'orders') {
    const q = (admin.orderSearch || '').trim().toLowerCase();
    const filteredOrders = orders.filter((o) => {
      if (admin.orderFilter !== 'all' && (o.status || 'pending') !== admin.orderFilter) return false;
      if (!q) return true;
      return (
        String(o.orderId || o.id).toLowerCase().includes(q) ||
        String(o.userId || '').toLowerCase().includes(q) ||
        String(o.contactPhone || '').toLowerCase().includes(q) ||
        String(o.deliveryLocation || '').toLowerCase().includes(q)
      );
    });

    mainBody = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div class="filter-pill-row">
            ${['all', ...ORDER_STATUS_STEPS, 'cancelled']
              .map(
                (st) => `<button type="button" class="filter-pill-btn ${admin.orderFilter === st ? 'active' : ''}" data-action="admin-order-filter" data-value="${st}">${st === 'all' ? 'All Orders' : escapeHtml((ORDER_STATUS_META[st] || { label: st }).label)}</button>`
              )
              .join('')}
          </div>
          <input type="text" class="pitasan-input" style="max-width:260px;" data-admin-field="orderSearch" value="${escapeHtml(admin.orderSearch)}" placeholder="Search order ID, phone, address..." />
        </div>
        <div class="admin-panel-body">
          ${
            filteredOrders.length === 0
              ? `<p style="margin:0;color:var(--text-muted);font-size:13px;">No orders match this filter.</p>`
              : filteredOrders
                  .map((ord) => {
                    const oid = ord.orderId || ord.id;
                    const curStatus = ord.status || 'pending';
                    const curIdx = ORDER_STATUS_STEPS.indexOf(curStatus);
                    const busy = admin.busyOrderId === oid;
                    return `
                    <div class="surface-card" style="display:flex;flex-direction:column;gap:10px;">
                      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
                        <div>
                          <strong>Order #${escapeHtml(String(oid).slice(-6))}</strong>
                          <span style="font-size:12px;color:var(--text-muted);"> • ${formatDateTime(ord.createdAtMs)}</span>
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          <span class="pill-badge" style="${
                            ord.paymentStatus === 'paid'
                              ? 'background:#dcfce7;color:#166534;'
                              : ord.paymentStatus === 'failed' || ord.paymentStatus === 'cancelled'
                                ? 'background:#fee2e2;color:#991b1b;'
                                : 'background:var(--yellow-brand);color:var(--green-dark);'
                          }">${escapeHtml(ord.paymentMethod || 'COD')}${
                            ord.paymentMethod === 'Maya Sandbox'
                              ? ` • ${
                                  ord.paymentStatus === 'paid'
                                    ? 'Paid'
                                    : ord.paymentStatus === 'failed'
                                      ? 'Failed'
                                      : ord.paymentStatus === 'cancelled'
                                        ? 'Cancelled'
                                        : 'Awaiting Payment'
                                }`
                              : ''
                          }</span>
                          <span class="pill-badge ${escapeHtml(curStatus)}">${escapeHtml((ORDER_STATUS_META[curStatus] || ORDER_STATUS_META.pending).label)}</span>
                          <strong>₱${Number(ord.totalAmount || 0).toFixed(2)}</strong>
                        </div>
                      </div>

                      <div class="mint-card" style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
                        <div><strong>Contact Number:</strong> ${escapeHtml(ord.contactPhone || 'Not provided')}</div>
                        <div><strong>Delivery Address:</strong> ${escapeHtml(ord.deliveryLocation || '—')}</div>
                        ${
                          ord.mayaRequestRef
                            ? `<div><strong>Maya Ref:</strong> <span class="tabular-nums">${escapeHtml(ord.mayaRequestRef)}</span>${ord.mayaPaymentChannel ? ` (${escapeHtml(ord.mayaPaymentChannel)})` : ''}</div>`
                            : ''
                        }
                        ${
                          ord.items && ord.items.length > 0
                            ? `<div><strong>Items:</strong> ${ord.items.map((i) => `${i.quantity}× ${escapeHtml(i.name)}`).join(', ')}</div>`
                            : ''
                        }
                      </div>

                      <div>
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                          <span style="font-size:11px;font-weight:800;color:var(--text-muted);text-transform:uppercase;">
                            Update Order Status (Sends Customer Notification)
                          </span>
                          ${
                            curStatus === 'pending'
                              ? `<button type="button" class="btn-danger-outline" ${busy ? 'disabled' : ''} data-action="admin-set-order-status" data-order-id="${escapeHtml(oid)}" data-user-id="${escapeHtml(ord.userId)}" data-status="cancelled" data-payment="${escapeHtml(ord.paymentMethod || 'COD')}" data-area="${escapeHtml(ord.deliveryArea || '')}">✕ Cancel Pending Order</button>`
                              : ''
                          }
                        </div>
                        <div class="admin-status-grid">
                          ${ORDER_STATUS_STEPS.map((st, idx) => {
                            const cls = curStatus === 'cancelled' ? '' : idx === curIdx ? 'current' : idx < curIdx ? 'completed' : '';
                            return `<button type="button" class="admin-status-step-btn ${cls}" ${busy ? 'disabled' : ''} data-action="admin-set-order-status" data-order-id="${escapeHtml(oid)}" data-user-id="${escapeHtml(ord.userId)}" data-status="${st}" data-payment="${escapeHtml(ord.paymentMethod || 'COD')}" data-area="${escapeHtml(ord.deliveryArea || '')}">${escapeHtml(ORDER_STATUS_META[st].label)}</button>`;
                          }).join('')}
                        </div>
                      </div>
                    </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  } else if (admin.tab === 'reviews') {
    const q = (admin.reviewSearch || '').trim().toLowerCase();
    const filteredReviews = reviews.filter((r) => {
      if (admin.reviewRatingFilter !== 'all' && Number(r.rating) !== Number(admin.reviewRatingFilter)) return false;
      if (admin.reviewAreaFilter !== 'all' && r.areaKey !== admin.reviewAreaFilter) return false;
      if (!q) return true;
      return (
        String(r.reviewerName || '').toLowerCase().includes(q) ||
        String(r.comment || '').toLowerCase().includes(q) ||
        String(r.favoriteItem || '').toLowerCase().includes(q)
      );
    });

    mainBody = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div>
            <strong style="font-size:15px;">Customer Reviews (${reviews.length})</strong>
            <span style="margin-left:8px;font-size:12.5px;color:var(--text-muted);">Average Rating: ${avgRating} ★</span>
          </div>
          <input type="text" class="pitasan-input" style="max-width:250px;" data-admin-field="reviewSearch" value="${escapeHtml(admin.reviewSearch)}" placeholder="Search reviewer, produce, or comment..." />
        </div>
        <div class="admin-panel-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <div class="filter-pill-row">
              ${['all', 5, 4, 3, 2, 1]
                .map(
                  (r) => `<button type="button" class="filter-pill-btn ${String(admin.reviewRatingFilter) === String(r) ? 'active' : ''}" data-action="admin-rev-rating" data-value="${r}">${r === 'all' ? 'All Stars' : `${r} ★`}</button>`
                )
                .join('')}
            </div>
            <select class="pitasan-select" style="max-width:210px;" data-admin-field="reviewAreaFilter">
              <option value="all" ${admin.reviewAreaFilter === 'all' ? 'selected' : ''}>All Delivery Areas</option>
              ${DELIVERY_AREAS.map(
                (a) => `<option value="${a.key}" ${admin.reviewAreaFilter === a.key ? 'selected' : ''}>${escapeHtml(a.name)}</option>`
              ).join('')}
            </select>
          </div>

          ${
            filteredReviews.length === 0
              ? `<p style="margin:0;color:var(--text-muted);font-size:13px;">No customer reviews found.</p>`
              : filteredReviews
                  .map((r) => {
                    const isConfirming = admin.confirmDeleteReviewId === r.id;
                    return `
                    <div class="surface-card" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
                      <div style="flex:1;min-width:220px;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          <strong>${escapeHtml(r.reviewerName)}</strong>
                          <span style="color:#eab308;">${'★'.repeat(Number(r.rating || 5))}</span>
                          <span class="pill-badge confirmed">${escapeHtml(getDeliveryAreaConfig(r.areaKey).name)}</span>
                          <span style="font-size:11px;color:var(--text-muted);">${formatDateTime(r.createdAtMs)}</span>
                        </div>
                        ${r.favoriteItem ? `<div style="font-size:11.5px;margin-top:4px;"><strong>Favorite:</strong> ${escapeHtml(r.favoriteItem)}</div>` : ''}
                        <p style="margin:6px 0 0;font-size:13px;color:var(--text-body);">“${escapeHtml(r.comment)}”</p>
                      </div>
                      <div style="display:flex;gap:6px;">
                        ${
                          isConfirming
                            ? `<button type="button" class="btn-danger-outline" data-action="admin-delete-review-confirm" data-id="${escapeHtml(r.id)}">Confirm Delete</button>
                               <button type="button" class="btn-outline btn-sm" data-action="admin-delete-review-cancel">Cancel</button>`
                            : `<button type="button" class="btn-danger-outline" data-action="admin-delete-review-ask" data-id="${escapeHtml(r.id)}">Delete</button>`
                        }
                      </div>
                    </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  } else if (admin.tab === 'recipes') {
    const q = (admin.recipeSearch || '').trim().toLowerCase();
    const filteredRecipes = recipes.filter((r) => {
      if (admin.recipeFilter !== 'all' && r.status !== admin.recipeFilter) return false;
      if (!q) return true;
      return (
        String(r.name || '').toLowerCase().includes(q) ||
        String(r.authorName || '').toLowerCase().includes(q)
      );
    });

    mainBody = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div class="filter-pill-row">
            ${['all', 'pending', 'approved', 'declined']
              .map(
                (st) => `<button type="button" class="filter-pill-btn ${admin.recipeFilter === st ? 'active' : ''}" data-action="admin-recipe-filter" data-value="${st}">${st === 'all' ? 'All Submissions' : st.charAt(0).toUpperCase() + st.slice(1)}</button>`
              )
              .join('')}
          </div>
          <input type="text" class="pitasan-input" style="max-width:240px;" data-admin-field="recipeSearch" value="${escapeHtml(admin.recipeSearch)}" placeholder="Search recipe or author..." />
        </div>
        <div class="admin-panel-body">
          ${
            filteredRecipes.length === 0
              ? `<p style="margin:0;color:var(--text-muted);font-size:13px;">No user-submitted recipes match this filter.</p>`
              : filteredRecipes
                  .map((r) => {
                    const noteVal = admin.recipeNotes[r.recipeId] ?? r.adminNote ?? '';
                    const isConf = admin.confirmDeleteRecipeId === r.recipeId;
                    return `
                    <div class="surface-card" style="display:flex;flex-direction:column;gap:10px;">
                      <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;">
                        <div style="display:flex;gap:12px;align-items:center;">
                          <img src="${safeImageUrl(r.image, './assets/extracted/dish-ginisang-kangkong.png')}" alt="${escapeHtml(r.name)}" style="width:68px;height:68px;object-fit:cover;border-radius:12px;" />
                          <div>
                            <strong style="font-size:15px;">${escapeHtml(r.name)}</strong>
                            <div style="font-size:12px;color:var(--text-muted);">By ${escapeHtml(r.authorName)} • ${escapeHtml(r.cookingTime)} • ${escapeHtml(r.servings)}</div>
                            <span class="pill-badge ${escapeHtml(r.status)}" style="margin-top:4px;">${escapeHtml(r.status.toUpperCase())}</span>
                          </div>
                        </div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                          <button type="button" class="btn-leaf btn-sm" data-action="admin-moderate-recipe" data-id="${escapeHtml(r.recipeId)}" data-status="approved">Approve</button>
                          <button type="button" class="btn-outline btn-sm" data-action="admin-moderate-recipe" data-id="${escapeHtml(r.recipeId)}" data-status="declined">Decline</button>
                          ${
                            isConf
                              ? `<button type="button" class="btn-danger-outline" data-action="admin-delete-recipe-confirm" data-id="${escapeHtml(r.recipeId)}">Confirm Delete</button>
                                 <button type="button" class="btn-outline btn-sm" data-action="admin-delete-recipe-cancel">Cancel</button>`
                              : `<button type="button" class="btn-danger-outline" data-action="admin-delete-recipe-ask" data-id="${escapeHtml(r.recipeId)}">Delete</button>`
                          }
                        </div>
                      </div>

                      <div class="grid-2" style="font-size:12px;">
                        <div class="mint-card"><strong>Ingredients:</strong><br/>${(r.ingredients || []).map(escapeHtml).join('<br/>')}</div>
                        <div class="mint-card"><strong>Steps:</strong><br/>${(r.steps || []).map((s, idx) => `${idx + 1}. ${escapeHtml(s)}`).join('<br/>')}</div>
                      </div>

                      <input type="text" class="pitasan-input" data-recipe-note="${escapeHtml(r.recipeId)}" value="${escapeHtml(noteVal)}" placeholder="Optional moderation note for the author..." />
                    </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  } else if (admin.tab === 'products') {
    const q = (admin.productSearch || '').trim().toLowerCase();
    const filteredProducts = mergedCatalog.adminEntries.filter((p) => {
      if (admin.productFilter === 'hidden') {
        if (!p.isDeleted) return false;
      } else {
        if (p.isDeleted) return false;
        if (admin.productFilter !== 'all' && p.section !== admin.productFilter) return false;
      }
      if (!q) return true;
      return String(p.name).toLowerCase().includes(q) || String(p.description || '').toLowerCase().includes(q);
    });

    mainBody = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div class="filter-pill-row">
            ${[
              ['all', 'All Active'],
              ['best-seller', 'Best Sellers'],
              ['veggie', 'Vegetables'],
              ['fruit', 'Fruits'],
              ['weekly-deal', 'Weekly Deals'],
              ['healthy-pick', 'Healthy Picks'],
              ['hidden', 'Hidden'],
            ]
              .map(
                ([k, lbl]) => `<button type="button" class="filter-pill-btn ${admin.productFilter === k ? 'active' : ''}" data-action="admin-product-filter" data-value="${k}">${lbl}</button>`
              )
              .join('')}
          </div>
          <input type="text" class="pitasan-input" style="max-width:240px;" data-admin-field="productSearch" value="${escapeHtml(admin.productSearch)}" placeholder="Search products..." />
        </div>
        <div>
          ${
            filteredProducts.length === 0
              ? `<div style="padding:18px;color:var(--text-muted);font-size:13px;">No products match this filter.</div>`
              : filteredProducts
                  .map((p) => {
                    const isConf = admin.confirmDeleteProductId === p.itemId;
                    return `
                    <div class="admin-list-row">
                      <div style="display:flex;align-items:center;gap:12px;">
                        <img src="${safeImageUrl(p.image)}" alt="${escapeHtml(p.name)}" style="width:48px;height:48px;object-fit:contain;background:#f7fcf4;border-radius:10px;padding:4px;" />
                        <div>
                          <div style="font-weight:800;font-size:14px;">${escapeHtml(p.name)} <span class="pill-badge confirmed">${escapeHtml(SECTION_LABELS[p.section] || p.section)}</span></div>
                          <div style="font-size:12px;color:var(--text-muted);">₱${Number(p.price).toFixed(2)} • ${escapeHtml(p.unit)} ${p.isCustom ? '• Custom' : ''}</div>
                        </div>
                      </div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn-outline btn-sm" data-action="admin-open-edit" data-id="${escapeHtml(p.itemId)}">Edit</button>
                        <button type="button" class="btn-outline btn-sm" data-action="admin-toggle-hide-product" data-id="${escapeHtml(p.itemId)}">
                          ${p.isDeleted ? 'Restore' : 'Hide'}
                        </button>
                        ${
                          p.isCustom || p.isEdited
                            ? isConf
                              ? `<button type="button" class="btn-danger-outline" data-action="admin-delete-product-confirm" data-id="${escapeHtml(p.itemId)}">Confirm</button>
                                 <button type="button" class="btn-outline btn-sm" data-action="admin-delete-product-cancel">Cancel</button>`
                              : `<button type="button" class="btn-danger-outline" data-action="admin-delete-product-ask" data-id="${escapeHtml(p.itemId)}">${p.isCustom ? 'Delete' : 'Reset'}</button>`
                            : ''
                        }
                      </div>
                    </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  } else if (admin.tab === 'hero') {
    mainBody = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <strong style="font-size:15px;">Hero Banner &amp; Storefront Copy</strong>
          <button type="button" class="btn-outline btn-sm" data-action="admin-reset-hero" ${admin.heroBusy ? 'disabled' : ''}>Reset to Defaults</button>
        </div>
        <form class="admin-panel-body" data-form="admin-hero">
          <div>
            <label class="field-label">Hero Headline (use Enter for line break)</label>
            <textarea rows="2" class="pitasan-textarea" data-admin-field="heroTitle">${escapeHtml(admin.heroTitle)}</textarea>
          </div>
          <div>
            <label class="field-label">Hero Subtitle</label>
            <input type="text" class="pitasan-input" data-admin-field="heroSubtitle" value="${escapeHtml(admin.heroSubtitle)}" />
          </div>
          <div>
            <label class="field-label">CTA Button Label</label>
            <input type="text" class="pitasan-input" data-admin-field="heroCtaLabel" value="${escapeHtml(admin.heroCtaLabel)}" />
          </div>
          <div class="mint-card" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
            <img src="${safeImageUrl(admin.heroImage, DEFAULT_HERO_SETTINGS.heroImage)}" alt="Hero visual" style="width:96px;height:96px;object-fit:contain;background:#fff;border-radius:12px;padding:6px;" />
            <div style="flex:1;min-width:210px;display:flex;flex-direction:column;gap:8px;">
              <select class="pitasan-select" data-action="admin-hero-preset">
                <option value="">Pick preset hero graphic...</option>
                ${BUILTIN_IMAGE_PRESETS.map(
                  (p) => `<option value="${escapeHtml(p.url)}" ${admin.heroImage === p.url ? 'selected' : ''}>${escapeHtml(p.label)}</option>`
                ).join('')}
              </select>
              <label class="btn-outline btn-sm" style="width:fit-content;cursor:pointer;">
                <span>⬆ Upload Custom Hero Graphic</span>
                <input type="file" accept="image/*" style="display:none;" data-file-upload="admin-hero" />
              </label>
            </div>
          </div>
          ${admin.heroError ? `<div class="alert-error">${escapeHtml(admin.heroError)}</div>` : ''}
          ${admin.heroSaved ? `<div class="alert-success">${escapeHtml(admin.heroSaved)}</div>` : ''}
          <div>
            <button type="submit" class="btn-primary" ${admin.heroBusy ? 'disabled' : ''}>
              ${admin.heroBusy ? 'Saving...' : 'Save Hero Settings'}
            </button>
          </div>
        </form>
      </div>
    `;
  } else if (admin.tab === 'accounts') {
    const q = (admin.accountSearch || '').trim().toLowerCase();
    const list = accounts.filter((a) => {
      const isAccAdmin = a.role === 'admin' || String(a.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
      if (admin.accountCategory === 'admins' && !isAccAdmin) return false;
      if (admin.accountCategory === 'viewers' && isAccAdmin) return false;
      if (!q) return true;
      return (
        String(a.displayName || '').toLowerCase().includes(q) ||
        String(a.email || '').toLowerCase().includes(q)
      );
    });

    mainBody = `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div class="filter-pill-row">
            <button type="button" class="filter-pill-btn ${admin.accountCategory === 'viewers' ? 'active' : ''}" data-action="admin-account-cat" data-value="viewers">Shopper Viewers</button>
            <button type="button" class="filter-pill-btn ${admin.accountCategory === 'admins' ? 'active' : ''}" data-action="admin-account-cat" data-value="admins">Administrators</button>
          </div>
          <input type="text" class="pitasan-input" style="max-width:250px;" data-admin-field="accountSearch" value="${escapeHtml(admin.accountSearch)}" placeholder="Search name or email..." />
        </div>
        <div>
          ${
            list.length === 0
              ? `<div style="padding:18px;color:var(--text-muted);font-size:13px;">No accounts in this category.</div>`
              : list
                  .map((acc) => {
                    const isPrimary = String(acc.email || '').toLowerCase() === PRIMARY_ADMIN_EMAIL;
                    const isAccAdmin = acc.role === 'admin' || isPrimary;
                    const isSusp = acc.accountStatus === 'suspended';
                    return `
                    <div class="admin-list-row">
                      <div>
                        <div style="font-weight:800;font-size:14px;">
                          ${escapeHtml(acc.displayName || 'Shopper')}
                          ${isPrimary ? `<span class="pill-badge confirmed" style="margin-left:4px;">Primary Owner</span>` : ''}
                          ${isSusp ? `<span class="pill-badge suspended" style="margin-left:4px;">Suspended</span>` : ''}
                        </div>
                        <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(acc.email || '—')} ${acc.phoneNumber ? `• 📞 ${escapeHtml(acc.phoneNumber)}` : ''}</div>
                      </div>
                      ${
                        !isPrimary
                          ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">
                              <button type="button" class="btn-outline btn-sm" data-action="admin-toggle-status" data-uid="${escapeHtml(acc.uid)}" data-next="${isSusp ? 'active' : 'suspended'}">
                                ${isSusp ? 'Activate' : 'Suspend'}
                              </button>
                              <button type="button" class="btn-outline btn-sm" data-action="admin-toggle-role" data-uid="${escapeHtml(acc.uid)}" data-make="${isAccAdmin ? 'false' : 'true'}">
                                ${isAccAdmin ? 'Revoke Admin' : 'Make Admin'}
                              </button>
                            </div>`
                          : `<span style="font-size:11.5px;color:var(--text-muted);">Protected Primary Account</span>`
                      }
                    </div>`;
                  })
                  .join('')
          }
        </div>
      </div>
    `;
  }

  return `
    <div class="admin-shell">
      <aside class="admin-sidebar">
        <div>
          <div class="admin-mobile-nav-bar">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="./assets/extracted/logo-header.png" alt="Pitasan" style="width:36px;height:36px;object-fit:contain;" />
              <div>
                <div style="font-weight:800;font-size:14px;color:var(--green-dark);">Pitasan Admin</div>
                <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(state.user.email || state.user.displayName)}</div>
              </div>
            </div>
            <button type="button" class="btn-outline btn-sm admin-menu-toggle" data-action="admin-toggle-mobile-nav">☰ Menu</button>
          </div>

          <nav class="admin-nav-list ${admin.mobileNavOpen ? '' : 'collapsed'}">
            ${navItems
              .map(
                (item) => `
                <button type="button" class="admin-nav-btn ${admin.tab === item.key ? 'active' : ''}" data-action="admin-tab" data-tab="${item.key}">
                  <span>${escapeHtml(item.label)}</span>
                  ${item.badge ? `<span class="pill-badge" style="background:${admin.tab === item.key ? 'var(--yellow-brand)' : '#eaf4e6'};color:var(--green-dark);">${escapeHtml(item.badge)}</span>` : ''}
                </button>`
              )
              .join('')}
          </nav>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;margin-top:16px;padding-top:12px;border-top:1px solid #e9efe6;">
          <button type="button" class="btn-outline btn-sm" data-action="admin-back-store">← Back to Storefront</button>
          <button type="button" class="btn-danger-outline" data-action="admin-signout">↪ Sign Out</button>
        </div>
      </aside>

      <div class="admin-main">
        <header class="admin-topbar">
          <div>
            <h1 class="font-serif-display" style="margin:0;font-size:22px;color:var(--green-dark);">
              ${escapeHtml((navItems.find((n) => n.key === admin.tab) || navItems[0]).label)}
            </h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-outline btn-sm" data-action="admin-refresh">${admin.loading ? 'Refreshing...' : '↻ Refresh'}</button>
            <button type="button" class="btn-primary btn-sm" data-action="admin-open-create">+ Add Product</button>
          </div>
        </header>

        <div class="admin-content">
          ${admin.feedback ? `<div class="alert-success">${escapeHtml(admin.feedback)}</div>` : ''}
          ${mainBody}
        </div>
      </div>

      ${renderProductEditorModal(state)}
    </div>
  `;
}

export function handleAdminClick(action, el, state, actions) {
  switch (action) {
    case 'admin-back-store':
      actions.goHome();
      return true;
    case 'admin-signout':
      actions.signOut();
      return true;
    case 'admin-switch-account':
      actions.signOut().then(() => {
        state.page = 'admin';
        actions.render();
      });
      return true;
    case 'admin-toggle-mobile-nav':
      state.admin.mobileNavOpen = !state.admin.mobileNavOpen;
      actions.render();
      return true;
    case 'admin-tab':
      state.admin.tab = el.dataset.tab || 'overview';
      state.admin.mobileNavOpen = false;
      actions.render();
      return true;
    case 'admin-refresh':
      actions.loadAdminWorkspace();
      return true;

    case 'admin-order-filter':
      state.admin.orderFilter = el.dataset.value || 'all';
      actions.render();
      return true;
    case 'admin-set-order-status':
      actions.adminUpdateOrderStatus({
        userId: el.dataset.userId,
        orderId: el.dataset.orderId,
        status: el.dataset.status,
        paymentMethod: el.dataset.payment,
        deliveryArea: el.dataset.area,
      });
      return true;

    case 'admin-rev-rating':
      state.admin.reviewRatingFilter = el.dataset.value || 'all';
      actions.render();
      return true;
    case 'admin-delete-review-ask':
      state.admin.confirmDeleteReviewId = el.dataset.id;
      actions.render();
      return true;
    case 'admin-delete-review-cancel':
      state.admin.confirmDeleteReviewId = null;
      actions.render();
      return true;
    case 'admin-delete-review-confirm':
      actions.adminDeleteReview(el.dataset.id);
      return true;

    case 'admin-recipe-filter':
      state.admin.recipeFilter = el.dataset.value || 'all';
      actions.render();
      return true;
    case 'admin-moderate-recipe':
      actions.adminModerateRecipe(el.dataset.id, el.dataset.status);
      return true;
    case 'admin-delete-recipe-ask':
      state.admin.confirmDeleteRecipeId = el.dataset.id;
      actions.render();
      return true;
    case 'admin-delete-recipe-cancel':
      state.admin.confirmDeleteRecipeId = null;
      actions.render();
      return true;
    case 'admin-delete-recipe-confirm':
      actions.adminDeleteRecipe(el.dataset.id);
      return true;

    case 'admin-product-filter':
      state.admin.productFilter = el.dataset.value || 'all';
      actions.render();
      return true;
    case 'admin-open-create':
      state.admin.editor = {
        mode: 'create',
        itemId: `custom_${Date.now().toString(36)}`,
        section: 'veggie',
        name: '',
        displayLabel: '',
        price: '25',
        originalPrice: '',
        badge: '',
        unit: 'per pack',
        category: 'veggie',
        description: '',
        image: BUILTIN_IMAGE_PRESETS[2].url,
        locations: LOCATION_OPTIONS.map((l) => l.key),
        isCustom: true,
        isDeleted: false,
      };
      state.admin.editorError = null;
      actions.render();
      return true;
    case 'admin-open-edit': {
      const entry = state.mergedCatalog.adminEntries.find((e) => e.itemId === el.dataset.id);
      if (entry) {
        state.admin.editor = {
          mode: 'edit',
          itemId: entry.itemId,
          section: entry.section,
          name: entry.name,
          displayLabel: entry.displayLabel,
          price: String(entry.price),
          originalPrice: entry.originalPrice ? String(entry.originalPrice) : '',
          badge: entry.badge || '',
          unit: entry.unit,
          category: entry.category,
          description: entry.description || '',
          image: entry.image,
          locations: [...(entry.locations || [])],
          isCustom: entry.isCustom,
          isDeleted: entry.isDeleted,
        };
        state.admin.editorError = null;
        actions.render();
      }
      return true;
    }
    case 'admin-close-editor':
      state.admin.editor = null;
      actions.render();
      return true;
    case 'admin-editor-loc':
      if (state.admin.editor) {
        const val = el.dataset.value;
        const locs = new Set(state.admin.editor.locations || []);
        if (locs.has(val)) locs.delete(val);
        else locs.add(val);
        state.admin.editor.locations = Array.from(locs);
      }
      return true;
    case 'admin-toggle-hide-product':
      actions.adminToggleHideProduct(el.dataset.id);
      return true;
    case 'admin-delete-product-ask':
      state.admin.confirmDeleteProductId = el.dataset.id;
      actions.render();
      return true;
    case 'admin-delete-product-cancel':
      state.admin.confirmDeleteProductId = null;
      actions.render();
      return true;
    case 'admin-delete-product-confirm':
      actions.adminDeleteProduct(el.dataset.id);
      return true;

    case 'admin-reset-hero':
      actions.adminResetHero();
      return true;

    case 'admin-account-cat':
      state.admin.accountCategory = el.dataset.value === 'admins' ? 'admins' : 'viewers';
      actions.render();
      return true;
    case 'admin-toggle-status':
      actions.adminSetAccountStatus(el.dataset.uid, el.dataset.next);
      return true;
    case 'admin-toggle-role':
      actions.adminSetAccountRole(el.dataset.uid, el.dataset.make === 'true');
      return true;
    default:
      return false;
  }
}
