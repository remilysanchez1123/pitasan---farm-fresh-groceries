// Pitasan Modals, Cart Drawer, Login Prompt & Info Overlays (Pure Vanilla JS)
import {
  ALL_RECIPES_CATALOG,
  DELIVERY_AREAS,
  FAQ_SECTIONS,
  WEEKLY_DEALS,
  HEALTHY_PICKS,
  RECIPES,
  TRACKING_STEPS,
  detectDeliveryAreaFromText,
  escapeHtml,
  formatPeso,
  getAvailableShopIngredients,
  getDeliveryAreaConfig,
  getOrderTrackingInfo,
  safeImageUrl,
} from './data.js';

function renderAddressFormHtml(draft, { title, submitLabel, canCancel }) {
  const activeArea = getDeliveryAreaConfig(draft.areaKey);
  const activeTier =
    activeArea.tiers.find((t) => t.id === draft.distanceTierId) || activeArea.tiers[0];

  return `
    <form class="mint-card" data-form="address" style="display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span style="font-size:12px;font-weight:800;color:var(--green-dark);">📍 ${escapeHtml(title)}</span>
        <span class="pill-badge" style="background:var(--yellow-brand);color:var(--green-dark);">Fee: ₱${activeTier.fee}</span>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${['Home', 'Work', 'School', 'Family House']
          .map((preset) => {
            const active = draft.label.trim().toLowerCase() === preset.toLowerCase();
            return `<button type="button" class="filter-pill-btn ${active ? 'active' : ''}" style="padding:3px 10px;font-size:11px;" data-action="addr-preset" data-value="${escapeHtml(preset)}">${escapeHtml(preset)}</button>`;
          })
          .join('')}
      </div>

      <input
        type="text"
        class="pitasan-input"
        data-addr-field="label"
        maxlength="40"
        value="${escapeHtml(draft.label)}"
        placeholder="Address Label (e.g. Home, Office) *"
        required
      />

      <div style="font-size:11px;font-weight:700;color:var(--green-dark);">
        Service Area (Starting point: ${escapeHtml(activeArea.startingPoint)})
      </div>

      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;">
        ${DELIVERY_AREAS.map((area) => {
          const active = area.key === draft.areaKey;
          return `<button type="button" class="radio-option-card ${active ? 'selected' : ''}" style="padding:6px 8px;font-size:11px;font-weight:700;" data-action="addr-area" data-value="${area.key}">${escapeHtml(area.name)}</button>`;
        }).join('')}
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${activeArea.tiers
          .map((tier) => {
            const active = tier.id === activeTier.id;
            return `<button type="button" class="filter-pill-btn ${active ? 'active' : ''}" style="padding:4px 9px;font-size:11px;" data-action="addr-tier" data-value="${tier.id}">${escapeHtml(tier.rangeLabel)} • ₱${tier.fee}</button>`;
          })
          .join('')}
      </div>

      <input
        type="text"
        class="pitasan-input"
        data-addr-field="streetAddress"
        maxlength="100"
        value="${escapeHtml(draft.streetAddress)}"
        placeholder="House No., Street / Purok *"
        required
      />

      <div class="grid-2" style="gap:8px;">
        <input
          type="text"
          class="pitasan-input"
          data-addr-field="barangay"
          maxlength="60"
          value="${escapeHtml(draft.barangay)}"
          placeholder="Barangay *"
          required
        />
        <input
          type="text"
          class="pitasan-input"
          data-addr-field="city"
          maxlength="60"
          value="${escapeHtml(draft.city)}"
          placeholder="City / Municipality *"
          required
        />
      </div>

      <div class="grid-2" style="gap:8px;">
        <input
          type="text"
          class="pitasan-input"
          data-addr-field="province"
          maxlength="60"
          value="${escapeHtml(draft.province)}"
          placeholder="Province *"
          required
        />
        <input
          type="text"
          class="pitasan-input"
          data-addr-field="landmark"
          maxlength="80"
          value="${escapeHtml(draft.landmark)}"
          placeholder="Landmark (optional)"
        />
      </div>

      ${draft.error ? `<div class="alert-error">${escapeHtml(draft.error)}</div>` : ''}

      <div style="display:flex;justify-content:flex-end;gap:8px;">
        ${canCancel ? `<button type="button" class="btn-outline btn-sm" data-action="addr-cancel">Cancel</button>` : ''}
        <button type="submit" class="btn-primary btn-sm" ${draft.saving ? 'disabled' : ''}>
          ${draft.saving ? 'Saving...' : escapeHtml(submitLabel)}
        </button>
      </div>
    </form>
  `;
}

function renderCartDrawer(state) {
  if (!state.isCartOpen) return '';
  const { cart, addresses, phoneNumber, cartUI, addressFormDraft } = state;

  const selectedAddress =
    addresses.find((a) => a.id === cartUI.selectedAddressId) || addresses[0] || null;
  const activeArea = selectedAddress ? getDeliveryAreaConfig(selectedAddress.areaKey) : null;
  const activeTier =
    activeArea && selectedAddress
      ? activeArea.tiers.find((t) => t.id === selectedAddress.distanceTierId) || activeArea.tiers[0]
      : null;

  const deliveryFee = activeTier ? activeTier.fee : 0;
  const subtotal = cart.reduce((sum, it) => sum + Number(it.product.price) * Number(it.quantity), 0);
  const grandTotal = subtotal + deliveryFee;

  let bodyHtml = '';
  if (cartUI.checkedOut && cartUI.lastPlacedSummary) {
    const s = cartUI.lastPlacedSummary;
    const isMaya = s.paymentMethod === 'Maya Sandbox';
    const ordStatus = s.status || 'pending';
    const isPending = ordStatus === 'pending';
    const pStatus = s.paymentStatus || (isMaya ? 'pending_payment' : 'unpaid');
    const pLabel =
      pStatus === 'paid'
        ? 'Paid (Maya Sandbox)'
        : pStatus === 'failed'
          ? 'Payment Failed'
          : pStatus === 'cancelled'
            ? 'Payment Cancelled'
            : isMaya
              ? 'Awaiting Payment'
              : 'Pay on Delivery';
    const pColor =
      pStatus === 'paid'
        ? '#dcfce7;color:#166534'
        : pStatus === 'failed' || pStatus === 'cancelled'
          ? '#fee2e2;color:#991b1b'
          : 'var(--yellow-brand);color:var(--green-dark)';
    const cancellingCart = state.modalUI.cancellingOrderId === s.orderId;
    bodyHtml = `
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px 14px;gap:10px;">
        <div style="font-size:44px;">${ordStatus === 'cancelled' ? '✕' : pStatus === 'paid' ? '💚' : pStatus === 'failed' ? '⚠️' : '⏳'}</div>
        <h3 class="font-serif-display" style="margin:0;font-size:24px;color:var(--green-dark);">
          ${ordStatus === 'cancelled' ? 'Order Cancelled' : pStatus === 'paid' ? 'Order Placed &amp; Paid!' : 'Order Placed!'}
        </h3>
        <p style="margin:0;font-size:13px;color:var(--text-muted);max-width:290px;">
          ${
            ordStatus === 'cancelled'
              ? 'Your pending order has been cancelled before confirmation.'
              : pStatus === 'paid'
                ? 'Your Maya Sandbox payment succeeded! Your order is awaiting admin confirmation and you will be notified once confirmed.'
                : 'Your order has been received and is awaiting admin confirmation. You&apos;ll get a notification as soon as it&apos;s confirmed.'
          }
        </p>
        <div class="surface-card" style="width:100%;text-align:left;font-size:12px;display:flex;flex-direction:column;gap:8px;margin-top:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>Order Status</strong>
            <span class="pill-badge ${escapeHtml(ordStatus)}">${ordStatus === 'cancelled' ? 'Cancelled' : 'Pending Confirmation'}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong>Payment Method</strong>
            <span class="pill-badge" style="background:${pColor};">${escapeHtml(s.paymentMethod)} • ${escapeHtml(pLabel)}</span>
          </div>
          ${s.channel ? `<div><strong>Maya Channel:</strong> <span>${escapeHtml(s.channel)}</span></div>` : ''}
          ${s.requestRef ? `<div><strong>Sandbox Reference:</strong> <span class="tabular-nums">${escapeHtml(s.requestRef)}</span></div>` : ''}
          <div>
            <strong>Delivery Route:</strong>
            <div>${escapeHtml(s.deliveryArea)} (${escapeHtml(s.distanceRange)})</div>
          </div>
          <div>
            <strong>Complete Location:</strong>
            <div>${escapeHtml(s.deliveryLocation)}</div>
          </div>
          ${s.contactPhone ? `<div><strong>Contact Number:</strong> <span>${escapeHtml(s.contactPhone)}</span></div>` : ''}
          <div style="border-top:1px solid #e5f2dc;padding-top:8px;display:flex;flex-direction:column;gap:4px;">
            <div style="display:flex;justify-content:space-between;"><span>Items Subtotal</span><span>₱${s.subtotal.toFixed(2)}</span></div>
            <div style="display:flex;justify-content:space-between;"><span>Delivery Fee</span><span>₱${s.deliveryFee.toFixed(2)}</span></div>
            <div style="display:flex;justify-content:space-between;font-weight:800;font-size:14px;color:var(--green-dark);"><span>Total</span><span>₱${s.total.toFixed(2)}</span></div>
          </div>
        </div>
        ${
          isPending && isMaya && pStatus !== 'paid' && s.orderId
            ? `<button type="button" class="btn-yellow" style="width:100%;margin-top:4px;" data-action="maya-retry" data-id="${escapeHtml(s.orderId)}">Open Maya Sandbox Payment →</button>`
            : ''
        }
        ${
          isPending && s.orderId
            ? cartUI.confirmCancel
              ? `<div style="display:flex;gap:8px;width:100%;">
                  <button type="button" class="btn-danger-outline" style="flex:1;" ${cancellingCart ? 'disabled' : ''} data-action="order-cancel-confirm" data-id="${escapeHtml(s.orderId)}">
                    ${cancellingCart ? 'Cancelling...' : 'Confirm Cancel'}
                  </button>
                  <button type="button" class="btn-outline" style="flex:1;" ${cancellingCart ? 'disabled' : ''} data-action="cart-cancel-abort">Keep Order</button>
                </div>`
              : `<button type="button" class="btn-danger-outline" style="width:100%;" data-action="cart-cancel-ask">Cancel Pending Order</button>`
            : ''
        }
        <button type="button" class="btn-primary" style="margin-top:4px;" data-action="close-cart">Done</button>
      </div>
    `;
  } else if (cart.length === 0) {
    bodyHtml = `
      <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:36px 20px;color:var(--text-muted);">
        <div style="font-size:40px;margin-bottom:8px;">🛒</div>
        <p style="margin:0;font-weight:700;font-size:16px;color:var(--green-dark);">Your basket is empty</p>
        <p style="margin:6px 0 0;font-size:13px;">Add fresh produce from Best Sellers or the Shop to get started.</p>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="cart-items-scroll">
        ${cart
          .map(
            ({ product, quantity }) => `
            <div class="cart-item-row">
              <div class="cart-item-thumb">
                <img src="${safeImageUrl(product.image)}" alt="${escapeHtml(product.displayLabel || product.name)}" />
              </div>
              <div style="flex:1;min-width:0;">
                <div style="font-weight:800;font-size:13.5px;color:var(--green-dark);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(product.name)}
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);">
                  ₱${Number(product.price).toFixed(2)} ${escapeHtml(product.unit || '')}
                </div>
                <div style="display:flex;align-items:center;gap:8px;margin-top:6px;">
                  <button type="button" class="qty-pill-btn" data-action="cart-qty" data-id="${escapeHtml(product.id)}" data-delta="-1" aria-label="Decrease quantity">−</button>
                  <span style="font-size:13px;font-weight:800;min-width:20px;text-align:center;">${quantity}</span>
                  <button type="button" class="qty-pill-btn" data-action="cart-qty" data-id="${escapeHtml(product.id)}" data-delta="1" aria-label="Increase quantity">+</button>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between;align-self:stretch;">
                <button type="button" class="modal-close-btn" style="color:#b91c1c;padding:2px 6px;font-size:12px;" data-action="cart-remove" data-id="${escapeHtml(product.id)}" aria-label="Remove item">✕</button>
                <span style="font-weight:800;font-size:13.5px;color:var(--green-dark);">₱${(Number(product.price) * Number(quantity)).toFixed(2)}</span>
              </div>
            </div>`
          )
          .join('')}
      </div>

      <div class="cart-footer-scroll">
        ${
          addresses.length === 0
            ? `
            <div class="beige-card" style="font-size:12px;display:flex;flex-direction:column;gap:8px;">
              <div>
                <strong style="color:var(--green-dark);font-size:13px;">Add your address in Profile first</strong>
                <p style="margin:4px 0 0;color:var(--text-body);">
                  Save your delivery location inside your Profile before placing an order. Next time, you will simply pick the saved location you're in.
                </p>
              </div>
              <button type="button" class="btn-primary" style="width:100%;" data-action="cart-go-profile-addr">
                Open Profile &amp; Put Address →
              </button>
            </div>
            `
            : `
            <div class="mint-card" style="display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span style="font-size:12px;font-weight:800;color:var(--green-dark);">📍 Select Location You're In</span>
                ${
                  !cartUI.showAddAddress
                    ? `<button type="button" style="background:none;border:none;font-size:11px;font-weight:800;text-decoration:underline;color:var(--green-dark);" data-action="cart-toggle-add-addr">+ Add other address</button>`
                    : ''
                }
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;">
                ${addresses
                  .map((addr) => {
                    const area = getDeliveryAreaConfig(addr.areaKey);
                    const tier = area.tiers.find((t) => t.id === addr.distanceTierId) || area.tiers[0];
                    const isSel = selectedAddress && selectedAddress.id === addr.id;
                    return `
                    <button type="button" class="radio-option-card ${isSel ? 'selected' : ''}" data-action="cart-select-addr" data-id="${escapeHtml(addr.id)}">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                        <span style="font-size:12px;font-weight:800;">${isSel ? '● ' : '○ '}${escapeHtml(addr.label)}</span>
                        <span class="pill-badge" style="background:var(--yellow-brand);color:var(--green-dark);font-size:10px;">
                          ${escapeHtml(area.name)} • ${escapeHtml(tier.rangeLabel)} (₱${tier.fee})
                        </span>
                      </div>
                      <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">${escapeHtml(addr.fullAddress)}</div>
                    </button>`;
                  })
                  .join('')}
              </div>
              ${
                cartUI.showAddAddress
                  ? renderAddressFormHtml(addressFormDraft, {
                      title: 'Add Other Address to Profile',
                      submitLabel: 'Save & Select',
                      canCancel: true,
                    })
                  : ''
              }
            </div>
            `
        }

        <div class="mint-card" style="display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:12px;font-weight:800;color:var(--green-dark);">
              📞 Contact Number *
              ${
                !String(cartUI.contactPhone || '').trim()
                  ? `<span class="pill-badge" style="background:var(--yellow-brand);color:var(--green-dark);font-size:10px;margin-left:4px;">Required</span>`
                  : ''
              }
            </span>
            <button type="button" style="background:none;border:none;font-size:11px;font-weight:800;text-decoration:underline;color:var(--green-dark);" data-action="cart-go-profile-phone">
              ${phoneNumber ? 'Update in Profile' : 'Add Number in Profile →'}
            </button>
          </div>
          <input
            type="tel"
            inputmode="tel"
            required
            maxlength="20"
            class="pitasan-input"
            data-input="cart-phone"
            value="${escapeHtml(cartUI.contactPhone)}"
            placeholder="Required: e.g. 0917 123 4567"
            aria-label="Delivery contact number"
          />
          <div style="font-size:10.5px;color:var(--text-muted);">
            ${
              phoneNumber && cartUI.contactPhone === phoneNumber
                ? 'Prefilled from your saved Account contact number for rider delivery calls.'
                : 'Required — this is how the delivery person will contact you on arrival.'
            }
          </div>
        </div>

        ${cartUI.error ? `<div class="alert-error">${escapeHtml(cartUI.error)}</div>` : ''}

        <div style="font-size:12px;color:var(--text-body);display:flex;flex-direction:column;gap:3px;">
          <div style="display:flex;justify-content:space-between;">
            <span>Items Subtotal</span>
            <strong>₱${subtotal.toFixed(2)}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span>${activeArea && activeTier ? `Delivery (${escapeHtml(activeArea.name)} • ${escapeHtml(activeTier.rangeLabel)})` : 'Delivery Fee'}</span>
            <strong>${activeTier ? `₱${deliveryFee.toFixed(2)}` : 'Select profile address'}</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:15px;font-weight:800;color:var(--green-dark);border-top:1px solid #e5f2dc;padding-top:6px;margin-top:2px;">
            <span>Total (${escapeHtml(cartUI.paymentMethod)})</span>
            <span class="tabular-nums" style="font-size:18px;">₱${grandTotal.toFixed(2)}</span>
          </div>
        </div>

        <button
          type="button"
          class="btn-primary"
          style="width:100%;padding:12px 16px;font-size:15px;"
          data-action="cart-place-order"
          ${cartUI.submitting || !selectedAddress ? 'disabled' : ''}
        >
          ${
            cartUI.submitting
              ? cartUI.paymentMethod === 'Maya Sandbox'
                ? 'Opening Maya Sandbox...'
                : 'Placing Order...'
              : !selectedAddress
                ? 'Put Address in Profile to Order'
                : cartUI.paymentMethod === 'Maya Sandbox'
                  ? 'Pay with Maya Sandbox →'
                  : `Place Fresh Order • ${escapeHtml(cartUI.paymentMethod)}`
          }
        </button>

        <div style="border-top:1px solid #e5f2dc;padding-top:8px;">
          <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:var(--text-muted);margin-bottom:6px;text-transform:uppercase;">
            <span>Payment Option</span>
            <span style="text-transform:none;color:var(--green-dark);">Selected: ${escapeHtml(cartUI.paymentMethod)}</span>
          </div>
          <div class="grid-2" style="gap:8px;">
            <button type="button" class="radio-option-card ${cartUI.paymentMethod === 'COD' ? 'selected' : ''}" data-action="cart-payment" data-value="COD">
              <div style="font-size:12px;font-weight:800;">💵 COD</div>
              <div style="font-size:10.5px;color:var(--text-muted);">Cash on Delivery</div>
            </button>
            <button type="button" class="radio-option-card ${cartUI.paymentMethod === 'Maya Sandbox' ? 'selected' : ''}" data-action="cart-payment" data-value="Maya Sandbox">
              <div style="font-size:12px;font-weight:800;">💚 Maya Sandbox</div>
              <div style="font-size:10.5px;color:var(--text-muted);">Wallet / Test Card</div>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="drawer-backdrop" data-backdrop="cart">
      <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Your Basket">
        <div class="modal-dark-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:18px;">🛍️</span>
            <h2 class="font-serif-display" style="margin:0;font-size:20px;font-weight:700;">Your Basket</h2>
          </div>
          <button type="button" class="modal-close-btn" data-action="close-cart" aria-label="Close cart">✕</button>
        </div>
        ${bodyHtml}
      </div>
    </div>
  `;
}

function renderLoginModal(state) {
  const { loginPrompt, backendMode } = state;
  if (!loginPrompt.open) return '';

  const mode = loginPrompt.mode;
  const known = loginPrompt.knownShoppers || [];

  return `
    <div class="modal-backdrop" data-backdrop="login">
      <div class="modal-card narrow" role="dialog" aria-modal="true" aria-label="Sign In or Log In">
        <div class="modal-dark-header">
          <h3 class="font-serif-display" style="margin:0;font-size:19px;">
            ${mode === 'signin' ? 'Sign In to Pitasan' : mode === 'login' ? 'Log In to Pitasan' : 'Sign In or Log In'}
          </h3>
          <button type="button" class="modal-close-btn" data-action="close-login" aria-label="Close login modal">✕</button>
        </div>

        <div class="modal-body">
          <div style="display:flex;justify-content:center;">
            <img src="./assets/extracted/logo-header.png" alt="Pitasan" style="width:54px;height:54px;object-fit:contain;" />
          </div>

          ${
            mode === null
              ? `
              <div style="text-align:center;">
                <h4 class="font-serif-display" style="margin:0;font-size:20px;color:var(--green-dark);">Welcome to Pitasan</h4>
                <p style="margin:6px 0 0;font-size:13px;color:var(--text-body);">
                  ${
                    loginPrompt.actionLabel
                      ? `Choose Sign In or Log In to ${escapeHtml(loginPrompt.actionLabel)}.`
                      : 'Choose whether you want to Sign In or Log In to your shopper account.'
                  }
                </p>
              </div>
              ${loginPrompt.error ? `<div class="alert-error">${escapeHtml(loginPrompt.error)}</div>` : ''}
              <div class="grid-2" style="gap:10px;">
                <button type="button" class="btn-primary" style="border-radius:16px;padding:16px 12px;display:flex;flex-direction:column;align-items:center;gap:4px;" data-action="login-mode" data-mode="signin">
                  <span style="font-size:16px;font-weight:800;">Sign In</span>
                  <span style="font-size:11px;opacity:0.9;font-weight:500;">Create or start shopper session</span>
                </button>
                <button type="button" class="btn-outline" style="border-radius:16px;border-width:2px;border-color:var(--green-dark);padding:16px 12px;display:flex;flex-direction:column;align-items:center;gap:4px;" data-action="login-mode" data-mode="login">
                  <span style="font-size:16px;font-weight:800;">Log In</span>
                  <span style="font-size:11px;color:var(--text-muted);font-weight:500;">
                    ${known.length > 0 ? `${known.length} saved account${known.length > 1 ? 's' : ''}` : 'Returning shopper'}
                  </span>
                </button>
              </div>
              `
              : `
              <div class="tab-strip cols-2">
                <button type="button" class="tab-btn ${mode === 'signin' ? 'active' : ''}" data-action="login-mode" data-mode="signin">Sign In</button>
                <button type="button" class="tab-btn ${mode === 'login' ? 'active' : ''}" data-action="login-mode" data-mode="login">Log In</button>
              </div>

              <div style="text-align:center;">
                <h4 class="font-serif-display" style="margin:0;font-size:19px;color:var(--green-dark);">
                  ${
                    mode === 'signin'
                      ? 'Sign In as a Shopper'
                      : known.length > 0
                        ? 'Welcome Back to Pitasan'
                        : 'Log In to Your Account'
                  }
                </h4>
                <p style="margin:4px 0 0;font-size:12.5px;color:var(--text-body);">
                  ${
                    loginPrompt.actionLabel
                      ? `${mode === 'signin' ? 'Enter your details to sign in and' : 'Log in to your account to'} ${escapeHtml(loginPrompt.actionLabel)}.`
                      : mode === 'signin'
                        ? 'Enter your details to start shopping with Pitasan.'
                        : 'Select a saved account or enter your credentials to restore your cart and orders.'
                  }
                </p>
              </div>

              ${loginPrompt.error ? `<div class="alert-error">${escapeHtml(loginPrompt.error)}</div>` : ''}

              ${
                mode === 'login' && known.length > 0
                  ? `
                  <div style="display:flex;flex-direction:column;gap:8px;">
                    <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:var(--text-muted);text-transform:uppercase;">
                      <span>Saved Shopper Accounts</span>
                      <span style="text-transform:none;font-weight:600;">${backendMode === 'php' ? 'Tap to fill email' : 'Tap to restore'}</span>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:6px;max-height:170px;overflow-y:auto;">
                      ${known
                        .map(
                          (k) => `
                          <div class="surface-card" style="padding:8px 10px;display:flex;align-items:center;gap:8px;">
                            <button type="button" style="flex:1;min-width:0;background:none;border:none;text-align:left;display:flex;align-items:center;gap:10px;padding:0;" data-action="login-resume" data-uid="${escapeHtml(k.uid)}" data-email="${escapeHtml(k.email || '')}" data-name="${escapeHtml(k.displayName || '')}">
                              <span style="width:32px;height:32px;border-radius:9999px;background:#eaf8e3;border:1px solid var(--border-soft);display:inline-flex;align-items:center;justify-content:center;font-weight:800;color:var(--green-dark);flex-shrink:0;">
                                ${escapeHtml((k.displayName || 'P')[0].toUpperCase())}
                              </span>
                              <span style="min-width:0;flex:1;">
                                <div style="font-size:13px;font-weight:800;color:var(--green-dark);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(k.displayName)}</div>
                                <div style="font-size:11px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(k.email || 'Saved shopper account')}</div>
                              </span>
                              <span style="font-size:11.5px;font-weight:800;color:var(--green-dark);">Log In →</span>
                            </button>
                            <button type="button" class="modal-close-btn" style="color:#7c9271;font-size:12px;" data-action="login-forget" data-uid="${escapeHtml(k.uid)}" aria-label="Forget saved account">✕</button>
                          </div>`
                        )
                        .join('')}
                    </div>
                  </div>
                  `
                  : ''
              }

              <form data-form="login-auth" style="display:flex;flex-direction:column;gap:10px;">
                ${
                  mode === 'signin' || backendMode !== 'php'
                    ? `
                    <div>
                      <label class="field-label">Your Name ${mode === 'signin' ? '*' : '(optional)'}</label>
                      <input type="text" class="pitasan-input" data-login-field="name" maxlength="80" ${mode === 'signin' ? 'required' : ''} value="${escapeHtml(loginPrompt.name)}" placeholder="e.g., Juan Dela Cruz" />
                    </div>
                    `
                    : ''
                }
                <div>
                  <label class="field-label">Email Address ${backendMode === 'php' ? '*' : '(recommended — matches your saved history)'}</label>
                  <input type="email" class="pitasan-input" data-login-field="email" maxlength="120" ${backendMode === 'php' ? 'required' : ''} value="${escapeHtml(loginPrompt.email)}" placeholder="e.g., juan@example.com" />
                </div>
                ${
                  backendMode === 'php'
                    ? `
                    <div>
                      <label class="field-label">Password *</label>
                      <input type="password" class="pitasan-input" data-login-field="password" minlength="6" maxlength="120" required value="${escapeHtml(loginPrompt.password)}" placeholder="Minimum 6 characters" />
                    </div>
                    `
                    : ''
                }
                <button type="submit" class="btn-primary" style="width:100%;padding:12px 16px;font-size:15px;" ${loginPrompt.loading ? 'disabled' : ''}>
                  ${loginPrompt.loading ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Log In'}
                </button>
              </form>
              `
          }
        </div>
      </div>
    </div>
  `;
}

function renderActiveModal(state) {
  const { modal, modalUI, user, isAdmin, phoneNumber, addresses, orders, notifications, addressFormDraft } = state;
  if (!modal) return '';

  let title = '';
  let contentHtml = '';

  if (modal.type === 'recipe') {
    const recipe = modal.recipe;
    const ingredients = getAvailableShopIngredients(recipe, state.mergedCatalog.allActiveProducts);
    title = recipe.name;

    let selectedEntries = [];
    if (ingredients.length > 0) {
      selectedEntries = ingredients
        .filter((item) => modalUI.selectedIngredients[item.id] !== false)
        .map((item) => ({
          product: item,
          quantity: Math.max(1, Number(modalUI.recipeQtys[item.id] || 1)),
        }));
    }
    const selectedTotal = selectedEntries.reduce(
      (sum, e) => sum + Number(e.product.price) * Number(e.quantity),
      0
    );

    contentHtml = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <img src="${safeImageUrl(recipe.image, './assets/extracted/dish-ginisang-kangkong.png')}" alt="${escapeHtml(recipe.name)}" style="width:100%;height:200px;object-fit:cover;border-radius:16px;" />
        <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:12px;font-weight:700;">
          <span class="pill-badge confirmed">⏱ ${escapeHtml(recipe.cookingTime || '20–25 minutes')}</span>
          <span class="pill-badge" style="background:var(--bg-beige);color:var(--green-dark);">🍽 ${escapeHtml(recipe.servings || '4 servings')}</span>
        </div>

        <div>
          <h4 class="font-serif-display" style="margin:0 0 8px;color:var(--green-dark);">Fresh Ingredients</h4>
          <ul style="margin:0;padding-left:20px;font-size:13.5px;color:var(--text-body);display:flex;flex-direction:column;gap:4px;">
            ${(recipe.ingredients || []).map((ing) => `<li>${escapeHtml(ing)}</li>`).join('')}
          </ul>
        </div>

        ${
          ingredients.length > 0
            ? `
            <div class="mint-card" style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:13px;color:var(--green-dark);">Shop Ingredients Available at Pitasan</strong>
                <span style="font-size:12px;font-weight:800;color:var(--green-dark);">Selected: ₱${selectedTotal.toFixed(2)}</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${ingredients
                  .map((item) => {
                    const checked = modalUI.selectedIngredients[item.id] !== false;
                    const qty = Math.max(1, Number(modalUI.recipeQtys[item.id] || 1));
                    return `
                    <div class="surface-card" style="padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
                      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;min-width:0;">
                        <input type="checkbox" ${checked ? 'checked' : ''} data-action="recipe-toggle-ing" data-id="${escapeHtml(item.id)}" />
                        <img src="${safeImageUrl(item.image)}" alt="" style="width:34px;height:34px;object-fit:contain;flex-shrink:0;" />
                        <span style="min-width:0;">
                          <div style="font-size:13px;font-weight:700;color:var(--green-dark);">${escapeHtml(item.name)}</div>
                          <div style="font-size:11px;color:var(--text-muted);">₱${Number(item.price).toFixed(2)} ${escapeHtml(item.unit || '')}</div>
                        </span>
                      </label>
                      <div style="display:flex;align-items:center;gap:6px;">
                        <button type="button" class="qty-pill-btn" data-action="recipe-ing-qty" data-id="${escapeHtml(item.id)}" data-delta="-1">−</button>
                        <span style="font-size:12.5px;font-weight:800;min-width:18px;text-align:center;">${qty}</span>
                        <button type="button" class="qty-pill-btn" data-action="recipe-ing-qty" data-id="${escapeHtml(item.id)}" data-delta="1">+</button>
                      </div>
                    </div>`;
                  })
                  .join('')}
              </div>
              <div class="grid-2" style="gap:8px;">
                <button type="button" class="btn-outline" data-action="recipe-add-selected" ${selectedEntries.length === 0 ? 'disabled' : ''}>
                  Add Selected to Cart
                </button>
                <button type="button" class="btn-primary" data-action="recipe-checkout-selected" ${selectedEntries.length === 0 ? 'disabled' : ''}>
                  Checkout Selected
                </button>
              </div>
            </div>`
            : ''
        }

        <div>
          <h4 class="font-serif-display" style="margin:0 0 8px;color:var(--green-dark);">Cooking Steps</h4>
          <ol style="margin:0;padding-left:20px;font-size:13.5px;color:var(--text-body);display:flex;flex-direction:column;gap:6px;">
            ${(recipe.steps || []).map((st) => `<li>${escapeHtml(st)}</li>`).join('')}
          </ol>
        </div>
      </div>
    `;
  } else if (modal.type === 'all-recipes') {
    title = 'Pitasan Kitchen Recipes';
    const allList = [
      ...RECIPES,
      ...ALL_RECIPES_CATALOG.filter((r) => !RECIPES.some((b) => b.name === r.name)),
      ...(state.approvedRecipes || []).map((r) => ({
        id: r.recipeId,
        name: r.name,
        image: r.image,
        cookingTime: r.cookingTime,
        servings: r.servings,
        ingredients: r.ingredients,
        steps: r.steps,
      })),
    ];
    contentHtml = `
      <div class="grid-2" style="gap:12px;">
        ${allList
          .map(
            (r) => `
            <div class="surface-card" style="display:flex;flex-direction:column;gap:8px;">
              <img src="${safeImageUrl(r.image, './assets/extracted/dish-ginisang-kangkong.png')}" alt="${escapeHtml(r.name)}" style="width:100%;height:128px;object-fit:cover;border-radius:12px;" />
              <div style="font-weight:800;font-size:15px;color:var(--green-dark);">${escapeHtml(r.name)}</div>
              <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(r.cookingTime)} • ${escapeHtml(r.servings)}</div>
              <button type="button" class="btn-primary btn-sm" data-action="open-recipe-id" data-id="${escapeHtml(r.id)}">View Recipe</button>
            </div>`
          )
          .join('')}
      </div>
    `;
  } else if (modal.type === 'deals') {
    title = 'Weekly Farm Deals';
    const deals = state.mergedCatalog.weeklyDeals || WEEKLY_DEALS;
    contentHtml = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${deals
          .map(
            (d) => `
            <div class="surface-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:200px;">
                <img src="${safeImageUrl(d.image, './assets/extracted/veg-kangkong.png')}" alt="${escapeHtml(d.title || d.name)}" style="width:58px;height:58px;object-fit:contain;" />
                <div>
                  <span class="pill-badge" style="background:var(--yellow-brand);color:var(--green-dark);margin-bottom:4px;">${escapeHtml(d.badge || 'Deal')}</span>
                  <div style="font-weight:800;font-size:15px;color:var(--green-dark);">${escapeHtml(d.title || d.name)}</div>
                  <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(d.details || d.description || '')}</div>
                  <div style="margin-top:4px;font-weight:800;color:var(--green-dark);">
                    ₱${Number(d.price).toFixed(2)}
                    ${d.originalPrice ? `<span style="text-decoration:line-through;color:#899983;font-weight:500;margin-left:6px;font-size:12px;">₱${Number(d.originalPrice).toFixed(2)}</span>` : ''}
                  </div>
                </div>
              </div>
              <button type="button" class="btn-primary btn-sm" data-action="add-special" data-id="${escapeHtml(d.id)}" data-kind="deal">Add to Basket</button>
            </div>`
          )
          .join('')}
      </div>
    `;
  } else if (modal.type === 'healthy') {
    title = 'Healthy & Wholesome Picks';
    const picks = state.mergedCatalog.healthyPicks || HEALTHY_PICKS;
    contentHtml = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${picks
          .map(
            (p) => `
            <div class="surface-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:200px;">
                <img src="${safeImageUrl(p.image, './assets/extracted/veg-talong.png')}" alt="${escapeHtml(p.title)}" style="width:54px;height:54px;object-fit:contain;" />
                <div>
                  <div style="font-weight:800;font-size:15px;color:var(--green-dark);">${escapeHtml(p.title)}</div>
                  <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(p.details)}</div>
                  <div style="margin-top:4px;font-weight:800;color:var(--green-dark);">₱${Number(p.price).toFixed(2)} / ${escapeHtml(p.unit || 'pack')}</div>
                </div>
              </div>
              <button type="button" class="btn-leaf btn-sm" data-action="add-special" data-id="${escapeHtml(p.id)}" data-kind="healthy">Add to Basket</button>
            </div>`
          )
          .join('')}
      </div>
    `;
  } else if (modal.type === 'account') {
    title = 'Your Pitasan Account';
    const tab = modalUI.accountTab || 'addresses';
    const selectedOrder =
      orders.find((o) => o.id === modalUI.trackedOrderId) ||
      orders.find((o) => {
        const info = getOrderTrackingInfo(o);
        return info.stepIndex >= 0 && info.stepIndex < 5;
      }) ||
      orders[0] ||
      null;

    contentHtml = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div class="surface-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="width:44px;height:44px;border-radius:9999px;background:var(--green-dark);color:#fff;font-weight:800;font-size:18px;display:inline-flex;align-items:center;justify-content:center;">
              ${escapeHtml(((user && user.displayName) || 'P')[0].toUpperCase())}
            </span>
            <div>
              <div style="font-weight:800;font-size:15px;color:var(--green-dark);">${escapeHtml((user && user.displayName) || 'Pitasan Shopper')}</div>
              <div style="font-size:12px;color:var(--text-muted);">${escapeHtml((user && user.email) || 'Active Shopper Session')}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${isAdmin ? `<button type="button" class="btn-yellow btn-sm" data-action="open-admin">Admin Dashboard</button>` : ''}
            <button type="button" class="btn-outline btn-sm" data-action="account-signout">Sign Out</button>
          </div>
        </div>

        <!-- Required Contact Number -->
        <form class="mint-card" data-form="account-phone" style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span style="font-size:12.5px;font-weight:800;color:var(--green-dark);">
              📞 Delivery Contact Number *
              ${!phoneNumber ? `<span class="pill-badge" style="background:var(--yellow-brand);color:var(--green-dark);margin-left:4px;">Required</span>` : ''}
            </span>
            <span style="font-size:11px;color:var(--text-muted);">Used by your delivery rider</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input
              type="tel"
              inputmode="tel"
              required
              maxlength="20"
              class="pitasan-input"
              style="flex:1;min-width:190px;"
              data-input="account-phone"
              value="${escapeHtml(modalUI.phoneInput)}"
              placeholder="e.g., 0917 123 4567"
            />
            <button type="submit" class="btn-primary btn-sm" ${modalUI.phoneSaving ? 'disabled' : ''}>
              ${modalUI.phoneSaving ? 'Saving...' : 'Save Number'}
            </button>
          </div>
          ${modalUI.phoneError ? `<div class="alert-error">${escapeHtml(modalUI.phoneError)}</div>` : ''}
          ${modalUI.phoneSuccess ? `<div class="alert-success">${escapeHtml(modalUI.phoneSuccess)}</div>` : ''}
        </form>

        <!-- Account Sub-tabs -->
        <div class="tab-strip" role="tablist">
          <button type="button" class="tab-btn ${tab === 'addresses' ? 'active' : ''}" data-action="account-tab" data-tab="addresses">📍 Addresses</button>
          <button type="button" class="tab-btn ${tab === 'transactions' ? 'active' : ''}" data-action="account-tab" data-tab="transactions">🧾 History</button>
          <button type="button" class="tab-btn ${tab === 'tracking' ? 'active' : ''}" data-action="account-tab" data-tab="tracking">🚚 Live Tracking</button>
        </div>

        ${
          tab === 'addresses'
            ? `
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <h4 class="font-serif-display" style="margin:0;color:var(--green-dark);">Saved Delivery Addresses</h4>
                ${
                  addresses.length > 0 && !modalUI.showAddressForm
                    ? `<button type="button" class="btn-primary btn-sm" data-action="acct-show-addr-form">+ Add Other Address</button>`
                    : ''
                }
              </div>

              ${
                addresses.length === 0
                  ? `<div class="beige-card" style="font-size:12px;">
                      <strong>Put your delivery address first</strong>
                      <p style="margin:4px 0 0;color:var(--text-body);">Save your address in your profile before placing an order. At checkout, you will simply pick the saved location you're in.</p>
                    </div>`
                  : addresses
                      .map((addr) => {
                        const area = getDeliveryAreaConfig(addr.areaKey);
                        const tier = area.tiers.find((t) => t.id === addr.distanceTierId) || area.tiers[0];
                        return `
                        <div class="surface-card" style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
                          <div>
                            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px;">
                              <span class="pill-badge" style="background:var(--green-dark);color:#fff;">${escapeHtml(addr.label)}</span>
                              <span class="pill-badge" style="background:var(--yellow-brand);color:var(--green-dark);">${escapeHtml(area.name)} • ${escapeHtml(tier.rangeLabel)} (₱${tier.fee})</span>
                            </div>
                            <div style="font-size:12.5px;color:var(--text-body);">${escapeHtml(addr.fullAddress)}</div>
                          </div>
                          <button type="button" class="btn-danger-outline" data-action="acct-delete-addr" data-id="${escapeHtml(addr.id)}">Remove</button>
                        </div>`;
                      })
                      .join('')
              }

              ${
                modalUI.showAddressForm || addresses.length === 0
                  ? renderAddressFormHtml(addressFormDraft, {
                      title: addresses.length === 0 ? 'Add Your Primary Address' : 'Add Other Address',
                      submitLabel: 'Save Address to Profile',
                      canCancel: addresses.length > 0,
                    })
                  : ''
              }

              ${
                modal.returnToCart && addresses.length > 0
                  ? `<button type="button" class="btn-leaf" style="width:100%;" data-action="acct-return-cart">Address Saved! Return to Basket &amp; Select Location →</button>`
                  : ''
              }
            </div>
            `
            : tab === 'transactions'
              ? `
              <div style="display:flex;flex-direction:column;gap:10px;">
                <h4 class="font-serif-display" style="margin:0;color:var(--green-dark);">Transaction History</h4>
                ${
                  orders.length === 0
                    ? `<div class="beige-card" style="font-size:12.5px;">
                        <strong>No transaction history yet.</strong>
                        <p style="margin:4px 0 0;color:var(--text-body);">Add fresh produce to your basket and checkout to save your purchase receipts here.</p>
                      </div>`
                    : orders
                        .map((ord) => {
                          const info = getOrderTrackingInfo(ord);
                          const placed = ord.createdAtMs
                            ? new Date(ord.createdAtMs).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
                            : '';
                          return `
                          <div class="surface-card" style="padding:0;overflow:hidden;">
                            <div style="background:var(--bg-beige);padding:10px 14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12px;">
                              <div>
                                <strong>Order #${escapeHtml(String(ord.id).slice(-6))}</strong>
                                <span> • ${ord.itemCount || 0} items</span>
                                ${placed ? `<span> • ${escapeHtml(placed)}</span>` : ''}
                              </div>
                              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                                ${
                                  ord.paymentMethod
                                    ? `<span class="pill-badge" style="${
                                        ord.paymentStatus === 'paid'
                                          ? 'background:#dcfce7;color:#166534;'
                                          : ord.paymentStatus === 'failed' || ord.paymentStatus === 'cancelled'
                                            ? 'background:#fee2e2;color:#991b1b;'
                                            : 'background:var(--yellow-brand);color:var(--green-dark);'
                                      }">${escapeHtml(ord.paymentMethod)}${
                                        ord.paymentMethod === 'Maya Sandbox'
                                          ? ` • ${
                                              ord.paymentStatus === 'paid'
                                                ? 'Paid'
                                                : ord.paymentStatus === 'failed'
                                                  ? 'Failed'
                                                  : ord.paymentStatus === 'cancelled'
                                                    ? 'Cancelled'
                                                    : 'Unpaid'
                                            }`
                                          : ''
                                      }</span>`
                                    : ''
                                }
                                <span class="pill-badge ${escapeHtml(ord.status || 'pending')}">${escapeHtml(info.statusLabel)}</span>
                                <strong style="font-size:14px;">₱${Number(ord.totalAmount).toFixed(2)}</strong>
                              </div>
                            </div>
                            <div style="padding:12px 14px;font-size:12px;display:flex;flex-direction:column;gap:8px;">
                              ${
                                ord.items && ord.items.length > 0
                                  ? `<div style="display:flex;flex-wrap:wrap;gap:6px;">
                                      ${ord.items
                                        .map((it) => `<span class="pill-badge confirmed">${it.quantity}× ${escapeHtml(it.name)}</span>`)
                                        .join('')}
                                    </div>`
                                  : ''
                              }
                              <div class="mint-card" style="padding:8px 10px;font-size:11.5px;display:flex;flex-direction:column;gap:3px;">
                                ${ord.deliveryLocation ? `<div><strong>Delivered to:</strong> ${escapeHtml(ord.deliveryLocation)}</div>` : ''}
                                ${ord.contactPhone ? `<div><strong>Contact Number:</strong> ${escapeHtml(ord.contactPhone)}</div>` : ''}
                                ${ord.mayaRequestRef ? `<div><strong>Maya Ref:</strong> <span class="tabular-nums">${escapeHtml(ord.mayaRequestRef)}</span>${ord.mayaPaymentChannel ? ` (${escapeHtml(ord.mayaPaymentChannel)})` : ''}</div>` : ''}
                                ${
                                  ord.deliveryFee !== undefined
                                    ? `<div><strong>Delivery Fee:</strong> ₱${Number(ord.deliveryFee).toFixed(2)} ${ord.deliveryArea ? `(${escapeHtml(ord.deliveryArea)} • ${escapeHtml(ord.distanceRange || '')})` : ''}</div>`
                                    : ''
                                }
                              </div>
                              <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;align-items:center;">
                                ${
                                  (ord.status || 'pending') === 'pending'
                                    ? modalUI.confirmCancelOrderId === ord.id
                                      ? `<button type="button" class="btn-danger-outline" ${modalUI.cancellingOrderId === ord.id ? 'disabled' : ''} data-action="order-cancel-confirm" data-id="${escapeHtml(ord.id)}">
                                           ${modalUI.cancellingOrderId === ord.id ? 'Cancelling...' : 'Confirm Cancel'}
                                         </button>
                                         <button type="button" class="btn-outline btn-sm" ${modalUI.cancellingOrderId === ord.id ? 'disabled' : ''} data-action="order-cancel-abort">Keep Order</button>`
                                      : `<button type="button" class="btn-danger-outline" data-action="order-cancel-ask" data-id="${escapeHtml(ord.id)}">✕ Cancel Order</button>`
                                    : ''
                                }
                                ${
                                  (ord.status || 'pending') === 'pending' && ord.paymentMethod === 'Maya Sandbox' && ord.paymentStatus !== 'paid'
                                    ? `<button type="button" class="btn-yellow btn-sm" data-action="maya-retry" data-id="${escapeHtml(ord.id)}">💚 Complete Maya Payment</button>`
                                    : ''
                                }
                                <button type="button" class="btn-outline btn-sm" data-action="acct-track-order" data-id="${escapeHtml(ord.id)}">🚚 View Live Tracking</button>
                                <button type="button" class="btn-primary btn-sm" data-action="acct-reorder" data-id="${escapeHtml(ord.id)}">↻ Order Again</button>
                              </div>
                            </div>
                          </div>`;
                        })
                        .join('')
                }
              </div>
              `
              : `
              <div style="display:flex;flex-direction:column;gap:10px;">
                <h4 class="font-serif-display" style="margin:0;color:var(--green-dark);">Live Order Tracking</h4>
                ${
                  !selectedOrder
                    ? `<div class="beige-card" style="font-size:12.5px;">
                        <strong>No deliveries to track yet.</strong>
                        <p style="margin:4px 0 0;">Place an order to follow real-time harvest packing, courier dispatch, and doorstep delivery updates here.</p>
                      </div>`
                    : `
                    ${
                      orders.length > 1
                        ? `<div class="filter-pill-row">
                            ${orders
                              .map((o) => {
                                const info = getOrderTrackingInfo(o);
                                const sel = o.id === selectedOrder.id;
                                return `<button type="button" class="filter-pill-btn ${sel ? 'active' : ''}" data-action="acct-track-order" data-id="${escapeHtml(o.id)}">Order #${escapeHtml(String(o.id).slice(-6))} (${escapeHtml(info.statusLabel)})</button>`;
                              })
                              .join('')}
                          </div>`
                        : ''
                    }
                    ${(() => {
                      const info = getOrderTrackingInfo(selectedOrder);
                      const isPendingOrder = (selectedOrder.status || 'pending') === 'pending';
                      const isCancelledOrder = selectedOrder.status === 'cancelled';
                      const confirming = modalUI.confirmCancelOrderId === selectedOrder.id;
                      const cancelling = modalUI.cancellingOrderId === selectedOrder.id;
                      return `
                      <div class="surface-card" style="padding:0;overflow:hidden;">
                        <div style="background:var(--bg-beige);padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;">
                          <div>
                            <strong>Order #${escapeHtml(String(selectedOrder.id).slice(-6))}</strong> • ${escapeHtml(info.timeAgoText)}
                            <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(info.etaText)}</div>
                          </div>
                          <span class="pill-badge ${escapeHtml(selectedOrder.status || 'pending')}">${escapeHtml(info.statusLabel)}</span>
                        </div>
                        <div style="padding:14px;display:flex;flex-direction:column;gap:12px;">
                          <div class="${isCancelledOrder ? 'alert-error' : 'alert-success'}">
                            <strong>${escapeHtml(info.headline)}</strong>
                            <div style="margin-top:2px;font-weight:500;">${escapeHtml(info.whereNow)}</div>
                          </div>
                          ${
                            selectedOrder.deliveryLocation
                              ? `<div class="mint-card" style="font-size:12px;">
                                  <div><strong>Drop-off:</strong> ${escapeHtml(selectedOrder.deliveryLocation)}</div>
                                  ${selectedOrder.contactPhone ? `<div><strong>Contact:</strong> ${escapeHtml(selectedOrder.contactPhone)}</div>` : ''}
                                </div>`
                              : ''
                          }
                          ${
                            isPendingOrder
                              ? `<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
                                  ${
                                    confirming
                                      ? `<button type="button" class="btn-danger-outline" ${cancelling ? 'disabled' : ''} data-action="order-cancel-confirm" data-id="${escapeHtml(selectedOrder.id)}">
                                           ${cancelling ? 'Cancelling...' : 'Confirm Cancel Order'}
                                         </button>
                                         <button type="button" class="btn-outline btn-sm" ${cancelling ? 'disabled' : ''} data-action="order-cancel-abort">Keep Order</button>`
                                      : `<button type="button" class="btn-danger-outline" data-action="order-cancel-ask" data-id="${escapeHtml(selectedOrder.id)}">✕ Cancel Pending Order</button>`
                                  }
                                </div>`
                              : ''
                          }
                          ${
                            isCancelledOrder
                              ? ''
                              : `<div style="display:flex;flex-direction:column;gap:8px;">
                                  ${TRACKING_STEPS.map((st, idx) => {
                                    const done = idx < info.stepIndex;
                                    const cur = idx === info.stepIndex;
                                    return `
                                    <div class="timeline-step">
                                      <div>
                                        <div class="timeline-dot ${cur ? 'current' : done ? 'done' : ''}">${done ? '✓' : idx + 1}</div>
                                        ${idx < TRACKING_STEPS.length - 1 ? `<div class="timeline-line ${done ? 'done' : ''}"></div>` : ''}
                                      </div>
                                      <div style="flex:1;padding-top:2px;">
                                        <div style="display:flex;justify-content:space-between;align-items:center;">
                                          <strong style="font-size:12.5px;color:${cur || done ? 'var(--green-dark)' : '#899983'};">${escapeHtml(st.label)}</strong>
                                          ${cur ? `<span class="pill-badge" style="background:var(--yellow-brand);color:var(--green-dark);font-size:10px;">Current</span>` : ''}
                                        </div>
                                        <div style="font-size:11.5px;color:${cur || done ? 'var(--text-body)' : '#a3b19d'};">${escapeHtml(st.detail)}</div>
                                      </div>
                                    </div>`;
                                  }).join('')}
                                </div>`
                          }
                        </div>
                      </div>`;
                    })()}
                    `
                }
              </div>
              `
        }
      </div>
    `;
  } else if (modal.type === 'notifications') {
    title = 'Harvest & Order Alerts';
    const hasUnread = notifications.some((n) => !n.isRead);
    contentHtml = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${
          notifications.length > 0
            ? `
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <h4 class="font-serif-display" style="margin:0;color:var(--green-dark);">🔔 Order Status Notifications</h4>
                ${
                  hasUnread
                    ? `<button type="button" style="background:none;border:none;font-size:12px;font-weight:700;text-decoration:underline;color:var(--green-dark);" data-action="notif-mark-all">Mark all as read</button>`
                    : ''
                }
              </div>
              ${notifications
                .map(
                  (n) => `
                  <div class="${n.isRead ? 'surface-card' : 'mint-card'}" style="${n.isRead ? '' : 'border-color:var(--green-leaf);border-width:2px;'}display:flex;flex-direction:column;gap:6px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        ${!n.isRead ? `<span class="pill-badge" style="background:var(--yellow-brand);color:var(--green-dark);">New</span>` : ''}
                        <strong style="font-size:13.5px;color:var(--green-dark);">${escapeHtml(n.title)}</strong>
                      </div>
                      <span style="font-size:11px;color:var(--text-muted);flex-shrink:0;">
                        ${
                          n.createdAtMs
                            ? new Date(n.createdAtMs).toLocaleString('en-PH', {
                                month: 'short',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                              })
                            : 'Just now'
                        }
                      </span>
                    </div>
                    <p style="margin:0;font-size:12.5px;color:var(--text-body);">${escapeHtml(n.message)}</p>
                    <div style="display:flex;justify-content:flex-end;gap:12px;font-size:11.5px;">
                      ${!n.isRead ? `<button type="button" style="background:none;border:none;font-weight:700;text-decoration:underline;color:var(--text-muted);" data-action="notif-mark-one" data-id="${escapeHtml(n.notificationId)}">Mark as read</button>` : ''}
                      <button type="button" style="background:none;border:none;font-weight:800;text-decoration:underline;color:var(--green-dark);" data-action="notif-track" data-notif="${escapeHtml(n.notificationId)}" data-order="${escapeHtml(n.orderId)}">Track order →</button>
                    </div>
                  </div>`
                )
                .join('')}
            </div>`
            : ''
        }

        <div style="display:flex;flex-direction:column;gap:10px;">
          <h4 class="font-serif-display" style="margin:0;color:var(--green-dark);">🚚 Where's Your Order Now?</h4>
          ${
            orders.length === 0
              ? `<div class="surface-card" style="font-size:12.5px;color:var(--text-muted);">
                  <strong style="color:var(--green-dark);">No active deliveries right now</strong>
                  <p style="margin:4px 0 0;">Once you place an order, real-time updates showing where your order is now will appear right here.</p>
                </div>`
              : orders
                  .map((ord) => {
                    const info = getOrderTrackingInfo(ord);
                    return `
                    <div class="surface-card" style="display:flex;flex-direction:column;gap:8px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <div>
                          <strong style="font-size:13.5px;color:var(--green-dark);">Order #${escapeHtml(String(ord.id).slice(-6))} — ${escapeHtml(info.statusLabel)}</strong>
                          <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(info.timeAgoText)} • ${escapeHtml(info.etaText)}</div>
                        </div>
                        <strong>₱${Number(ord.totalAmount).toFixed(2)}</strong>
                      </div>
                      <div class="mint-card" style="padding:8px 10px;font-size:12px;">
                        <strong>Current Update:</strong> ${escapeHtml(info.whereNow)}
                      </div>
                      <div style="display:flex;justify-content:flex-end;">
                        <button type="button" style="background:none;border:none;font-size:12px;font-weight:800;text-decoration:underline;color:var(--green-dark);" data-action="notif-track" data-order="${escapeHtml(ord.id)}">Open full tracker in Account →</button>
                      </div>
                    </div>`;
                  })
                  .join('')
          }
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <h4 style="margin:0;font-size:12px;text-transform:uppercase;color:var(--text-muted);">Farm &amp; Store Alerts</h4>
          <div class="surface-card">
            <strong style="font-size:13.5px;color:var(--green-dark);">Morning Harvest Arrived!</strong>
            <p style="margin:4px 0 0;font-size:12px;color:var(--text-muted);">Fresh Sibuyas (₱10.00) and Talong (₱17.00) are in stock now.</p>
          </div>
          <div class="beige-card">
            <strong style="font-size:13.5px;color:var(--green-dark);">Weekly Deals Active</strong>
            <p style="margin:4px 0 0;font-size:12px;color:var(--text-muted);">Save up to 23% on curated Farm Harvest Veggie Baskets.</p>
          </div>
        </div>
      </div>
    `;
  } else if (modal.type === 'maya-sandbox') {
    const ord = modal.order || {};
    const activeTab = modal.tab === 'card' ? 'card' : 'wallet';
    const busy = !!modal.busy;
    title = 'Maya (PayMaya) Sandbox Checkout';
    contentHtml = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div style="background:linear-gradient(135deg,#0d2e20 0%,#00723b 100%);color:#fff;border-radius:16px;padding:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-weight:900;font-size:22px;letter-spacing:-0.02em;color:#52f29c;">maya</span>
              <span class="pill-badge" style="background:#ffd400;color:#143a07;font-size:10px;">SANDBOX TEST MODE</span>
            </div>
            <div style="font-size:12px;opacity:0.88;margin-top:4px;">Pitasan Farm Fresh Groceries</div>
            <div style="font-size:11px;opacity:0.75;margin-top:2px;">Ref: <span class="tabular-nums">${escapeHtml(modal.requestRef || ord.mayaRequestRef || '')}</span></div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;text-transform:uppercase;opacity:0.8;">Amount Due</div>
            <div class="tabular-nums" style="font-size:26px;font-weight:900;">₱${Number(ord.totalAmount || 0).toFixed(2)}</div>
          </div>
        </div>

        <div class="mint-card" style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
          <div><strong>Order ID:</strong> #${escapeHtml(String(ord.id || '').slice(-6))} (${ord.itemCount || 0} items)</div>
          <div><strong>Contact Number:</strong> ${escapeHtml(ord.contactPhone || '')}</div>
          <div><strong>Delivery Address:</strong> ${escapeHtml(ord.deliveryLocation || '')}</div>
        </div>

        <div class="tab-strip">
          <button type="button" class="tab-btn ${activeTab === 'wallet' ? 'active' : ''}" data-action="maya-tab" data-tab="wallet">
            📱 Maya Wallet (Test)
          </button>
          <button type="button" class="tab-btn ${activeTab === 'card' ? 'active' : ''}" data-action="maya-tab" data-tab="card">
            💳 Test Visa / Card
          </button>
        </div>

        ${
          activeTab === 'wallet'
            ? `
            <div class="surface-card" style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="color:#00723b;font-size:14px;">Maya Sandbox Test Wallet</strong>
                <span class="pill-badge confirmed">Test Credentials Ready</span>
              </div>
              <div class="beige-card" style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
                <div><strong>Test Mobile:</strong> <span class="tabular-nums">+63 917 555 1234</span></div>
                <div><strong>Test MPIN / OTP:</strong> <span class="tabular-nums">123456</span></div>
                <div style="color:var(--text-muted);font-size:11px;">No real money is charged in Maya Sandbox mode.</div>
              </div>
              ${modal.error ? `<div class="alert-error">${escapeHtml(modal.error)}</div>` : ''}
              <button type="button" class="btn-primary" style="background:#009e4d;width:100%;" ${busy ? 'disabled' : ''} data-action="maya-sim-pay" data-outcome="paid" data-channel="Maya Wallet (Sandbox)">
                ${busy ? 'Processing Sandbox...' : `✓ Authorize ₱${Number(ord.totalAmount || 0).toFixed(2)} via Maya Wallet`}
              </button>
              <button type="button" class="btn-danger-outline" style="width:100%;" ${busy ? 'disabled' : ''} data-action="maya-sim-pay" data-outcome="failed" data-channel="Maya Wallet (Sandbox)">
                ✕ Simulate Insufficient Funds / Failure
              </button>
            </div>
            `
            : `
            <div class="surface-card" style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="color:#00723b;font-size:14px;">Maya Sandbox Test Card</strong>
                <span class="pill-badge confirmed">3DS Test Mode</span>
              </div>
              <div class="beige-card" style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
                <div><strong>Test Visa Card:</strong> <span class="tabular-nums">4111 •••• •••• 1111</span></div>
                <div><strong>Expiry / CVV:</strong> <span class="tabular-nums">12/28 • 123</span></div>
                <div style="color:var(--text-muted);font-size:11px;">Simulates Maya Checkout card authorization &amp; 3DS verification.</div>
              </div>
              ${modal.error ? `<div class="alert-error">${escapeHtml(modal.error)}</div>` : ''}
              <button type="button" class="btn-primary" style="background:#009e4d;width:100%;" ${busy ? 'disabled' : ''} data-action="maya-sim-pay" data-outcome="paid" data-channel="Visa Card (Sandbox)">
                ${busy ? 'Processing Sandbox...' : `✓ Pay ₱${Number(ord.totalAmount || 0).toFixed(2)} with Test Visa`}
              </button>
              <button type="button" class="btn-danger-outline" style="width:100%;" ${busy ? 'disabled' : ''} data-action="maya-sim-pay" data-outcome="failed" data-channel="Visa Card (Sandbox)">
                ✕ Simulate Card Declined
              </button>
            </div>
            `
        }

        <button type="button" class="btn-outline" style="width:100%;" ${busy ? 'disabled' : ''} data-action="maya-sim-pay" data-outcome="cancelled" data-channel="Maya Sandbox">
          Cancel Payment &amp; Return to Basket
        </button>
      </div>
    `;
  } else if (modal.type === 'info') {
    title = modal.title || 'Information';
    contentHtml = `
      <div style="display:flex;flex-direction:column;gap:14px;font-size:13.5px;line-height:1.55;">
        <p style="margin:0;">${escapeHtml(modal.body || '')}</p>
        <div class="beige-card" style="display:flex;flex-direction:column;gap:10px;font-weight:700;">
          <div style="display:flex;justify-content:space-between;">
            <span>Customer Hotline</span>
            <span class="tabular-nums">099****8434</span>
          </div>
          <div style="border-top:1px solid #dfc89e;padding-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span>Facebook</span>
            <a href="https://www.facebook.com/share/19pPY24vyf/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" class="btn-primary btn-sm" style="text-decoration:none;">
              Visit Facebook Page →
            </a>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="modal-backdrop" data-backdrop="modal">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="modal-dark-header">
          <h3 class="font-serif-display" style="margin:0;font-size:20px;">${escapeHtml(title)}</h3>
          <button type="button" class="modal-close-btn" data-action="close-modal" aria-label="Close modal">✕</button>
        </div>
        <div class="modal-body">${contentHtml}</div>
      </div>
    </div>
  `;
}

function renderReviewsModal(state) {
  if (!state.isReviewsOpen) return '';
  const { reviews, reviewsUI, user } = state;
  const sorted = [...reviews].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  const filtered =
    reviewsUI.areaFilter === 'all' ? sorted : sorted.filter((r) => r.areaKey === reviewsUI.areaFilter);
  const avg =
    sorted.length > 0
      ? (sorted.reduce((sum, r) => sum + Number(r.rating || 5), 0) / sorted.length).toFixed(1)
      : '—';

  return `
    <div class="modal-backdrop cream" data-backdrop="reviews">
      <div class="modal-card info-frame" role="dialog" aria-modal="true" aria-label="Customer Reviews">
        <div class="modal-header-light">
          <div style="display:flex;align-items:center;gap:14px;">
            <button type="button" class="info-back-btn" data-action="close-reviews" aria-label="Close Reviews">‹</button>
            <h2 style="margin:0;font-size:32px;font-weight:900;color:var(--green-dark);">Customer Reviews</h2>
          </div>
          <button type="button" class="btn-yellow" data-action="rev-toggle-write">
            ${reviewsUI.isWriting ? 'Close Form' : '✎ Write a Review'}
          </button>
        </div>

        <div class="info-scroll-body faq-scrollbar" style="display:flex;flex-direction:column;gap:14px;">
          <div class="surface-card" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
            <div style="display:flex;align-items:center;gap:14px;">
              <div class="beige-card" style="padding:10px 16px;text-align:center;">
                <div style="font-size:28px;font-weight:900;color:var(--green-dark);line-height:1;">${avg}</div>
                <div style="color:#eab308;font-size:13px;margin-top:4px;">★★★★★</div>
              </div>
              <div>
                <h3 style="margin:0;font-size:18px;">${sorted.length > 0 ? 'Loved by Pitasan Households' : 'No Customer Reviews Yet'}</h3>
                <p style="margin:4px 0 0;font-size:13px;color:var(--text-muted);">
                  ${sorted.length > 0 ? `Based on ${sorted.length} harvest & delivery review${sorted.length === 1 ? '' : 's'} across Luzon.` : 'Reviews from verified Pitasan shoppers will appear here once posted.'}
                </p>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <span class="pill-badge confirmed">Freshness Guaranteed</span>
              <span class="pill-badge" style="background:var(--bg-beige);color:var(--green-dark);">Direct from Farmers</span>
            </div>
          </div>

          ${reviewsUI.success ? `<div class="alert-success">${escapeHtml(reviewsUI.success)}</div>` : ''}

          ${
            reviewsUI.isWriting
              ? `
              <form class="surface-card" style="border-color:var(--green-dark);border-width:2px;display:flex;flex-direction:column;gap:12px;" data-form="write-review">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                  <strong class="font-serif-display" style="font-size:17px;color:var(--green-dark);">Share Your Pitasan Experience</strong>
                  <span style="font-size:12px;color:var(--text-muted);">Posting as <strong>${escapeHtml((user && user.displayName) || 'Pitasan Shopper')}</strong></span>
                </div>
                <div class="grid-2">
                  <div>
                    <label class="field-label">Your Rating</label>
                    <div class="star-rating-row">
                      ${[1, 2, 3, 4, 5]
                        .map(
                          (v) =>
                            `<button type="button" class="star-btn ${v <= reviewsUI.rating ? 'filled' : ''}" data-action="rev-rate" data-value="${v}" aria-label="Rate ${v} stars">★</button>`
                        )
                        .join('')}
                      <span style="margin-left:6px;font-size:12px;font-weight:800;">${reviewsUI.rating}/5</span>
                    </div>
                  </div>
                  <div>
                    <label class="field-label">Delivery Area</label>
                    <select class="pitasan-select" data-rev-field="areaKey">
                      ${DELIVERY_AREAS.map(
                        (a) => `<option value="${a.key}" ${reviewsUI.areaKey === a.key ? 'selected' : ''}>${escapeHtml(a.name)}</option>`
                      ).join('')}
                    </select>
                  </div>
                </div>
                <div>
                  <label class="field-label">Favorite Produce / Bundle (optional)</label>
                  <input type="text" class="pitasan-input" data-rev-field="favoriteItem" maxlength="80" value="${escapeHtml(reviewsUI.favoriteItem)}" placeholder="e.g., Native Talong, Sweet Mangoes, Pinakbet Basket" />
                </div>
                <div>
                  <label class="field-label">Your Review *</label>
                  <textarea rows="3" class="pitasan-textarea" data-rev-field="comment" maxlength="400" placeholder="Tell fellow shoppers about the freshness, packaging, and delivery...">${escapeHtml(reviewsUI.comment)}</textarea>
                </div>
                ${reviewsUI.error ? `<div class="alert-error">${escapeHtml(reviewsUI.error)}</div>` : ''}
                <div style="display:flex;justify-content:flex-end;gap:8px;">
                  <button type="button" class="btn-outline btn-sm" data-action="rev-toggle-write">Cancel</button>
                  <button type="submit" class="btn-primary btn-sm" ${reviewsUI.submitting ? 'disabled' : ''}>
                    ${reviewsUI.submitting ? 'Posting...' : 'Post Review'}
                  </button>
                </div>
              </form>`
              : ''
          }

          <div class="filter-pill-row">
            ${[{ key: 'all', label: 'All Areas' }, ...DELIVERY_AREAS.map((a) => ({ key: a.key, label: a.name }))]
              .map(
                (f) => `<button type="button" class="filter-pill-btn ${reviewsUI.areaFilter === f.key ? 'active' : ''}" data-action="rev-area-filter" data-value="${f.key}">${escapeHtml(f.label)}</button>`
              )
              .join('')}
          </div>

          ${
            filtered.length === 0
              ? `<div class="surface-card" style="text-align:center;padding:28px 16px;">
                  <strong>${sorted.length === 0 ? 'No reviews yet' : 'No reviews in this delivery area yet'}</strong>
                  <p style="margin:6px 0 12px;font-size:13px;color:var(--text-muted);">Be the first Pitasan shopper to share feedback about our farm-fresh harvest and delivery service.</p>
                  ${!reviewsUI.isWriting ? `<button type="button" class="btn-yellow" data-action="rev-toggle-write">✎ Write a Review</button>` : ''}
                </div>`
              : `<div class="grid-2">
                  ${filtered
                    .map((r) => {
                      const areaName = getDeliveryAreaConfig(r.areaKey).name;
                      const isOwn = Boolean(user && r.userId === user.uid);
                      const dStr = r.createdAtMs
                        ? new Date(r.createdAtMs).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
                        : 'Recent';
                      return `
                      <article class="surface-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
                        <div>
                          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                            <div>
                              <strong style="font-size:14px;color:var(--green-dark);">${escapeHtml(r.reviewerName)}</strong>
                              <span class="pill-badge confirmed" style="margin-left:4px;">📍 ${escapeHtml(areaName)}</span>
                              <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${escapeHtml(dStr)}</div>
                            </div>
                            <span style="color:#eab308;font-size:13px;">${'★'.repeat(Number(r.rating || 5))}${'☆'.repeat(5 - Number(r.rating || 5))}</span>
                          </div>
                          ${r.favoriteItem ? `<div style="margin-top:8px;"><span class="pill-badge" style="background:var(--bg-beige);color:var(--green-dark);">Picked: ${escapeHtml(r.favoriteItem)}</span></div>` : ''}
                          <p style="margin:8px 0 0;font-size:13px;color:var(--text-body);">“${escapeHtml(r.comment)}”</p>
                        </div>
                        ${
                          isOwn
                            ? `<div style="text-align:right;border-top:1px solid #eef5ea;padding-top:6px;">
                                <button type="button" class="btn-danger-outline" style="padding:3px 10px;font-size:11px;" data-action="rev-delete" data-id="${escapeHtml(r.id)}">Delete</button>
                              </div>`
                            : ''
                        }
                      </article>`;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </div>
    </div>
  `;
}

function renderFaqModal(state) {
  if (!state.isFaqOpen) return '';
  return `
    <div class="modal-backdrop cream" data-backdrop="faq">
      <div class="modal-card info-frame" role="dialog" aria-modal="true" aria-label="Frequently Asked Questions">
        <div class="modal-header-light">
          <div style="display:flex;align-items:center;gap:14px;">
            <button type="button" class="info-back-btn" data-action="close-faq" aria-label="Close FAQs">‹</button>
            <h2 style="margin:0;font-size:34px;font-weight:900;color:var(--green-dark);">FAQs</h2>
          </div>
        </div>
        <div class="info-scroll-body faq-scrollbar">
          ${FAQ_SECTIONS.map(
            (sec) => `
            <div style="margin-bottom:18px;">
              <h3>${escapeHtml(sec.heading)}</h3>
              <ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px;">
                ${sec.items
                  .map(
                    (it) => `
                    <li>
                      <strong style="color:var(--green-dark);">${escapeHtml(it.q)}</strong>
                      <div style="margin-top:2px;">${escapeHtml(it.a)}</div>
                    </li>`
                  )
                  .join('')}
              </ol>
            </div>`
          ).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderShippingModal(state) {
  if (!state.isShippingOpen) return '';
  return `
    <div class="modal-backdrop cream" data-backdrop="shipping">
      <div class="modal-card info-frame" role="dialog" aria-modal="true" aria-label="Shipping and Delivery">
        <div class="modal-header-light">
          <div style="display:flex;align-items:center;gap:14px;">
            <button type="button" class="info-back-btn" data-action="close-shipping" aria-label="Close Shipping">‹</button>
            <h2 style="margin:0;font-size:30px;font-weight:900;color:var(--green-dark);">Shipping and Delivery</h2>
          </div>
        </div>
        <div class="info-scroll-body faq-scrollbar">
          <div class="shipping-layout">
            <div style="font-size:14px;font-weight:700;display:flex;flex-direction:column;gap:10px;">
              <h3 style="margin:0;">Shipping Coverage and Delivery:</h3>
              <p style="margin:0;">We currently offer deliveries within selected areas across Luzon, covering parts of Northern, Central, and Southern Luzon.</p>
              <div>
                <p style="margin:0;">Our current delivery areas include:</p>
                <ul style="margin:4px 0 0;padding-left:22px;">
                  <li>Areas near Victoria, Tarlac</li>
                  <li>Quezon City, Metro Manila</li>
                  <li>Areas near Tanauan, Batangas</li>
                  <li>Areas near General Luna, Quezon Province</li>
                </ul>
              </div>
              <p style="margin:0;">Please note that we do not cover all areas within these locations. Delivery availability depends on the customer&apos;s exact address, and delivery fees vary depending on distance from our local starting point.</p>
            </div>
            <div style="display:flex;justify-content:center;">
              <img src="./assets/extracted/shipping-ph-map.png" alt="Luzon delivery coverage map" style="max-width:280px;width:100%;height:auto;" />
            </div>
          </div>

          <h3 style="margin:20px 0 10px;">Pitasan – Delivery Fee Rates</h3>
          <div class="grid-2">
            ${DELIVERY_AREAS.map(
              (area, idx) => `
              <div class="surface-card">
                <strong style="font-size:14px;color:var(--green-dark);">${idx + 1}. ${escapeHtml(area.name)}</strong>
                <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">Starting point: ${escapeHtml(area.startingPoint)}</div>
                <table class="shipping-table">
                  <thead><tr><th>Distance</th><th>Delivery fee</th></tr></thead>
                  <tbody>
                    ${area.tiers
                      .map((t) => `<tr><td>${escapeHtml(t.rangeLabel)}</td><td><strong>₱${t.fee}</strong></td></tr>`)
                      .join('')}
                  </tbody>
                </table>
              </div>`
            ).join('')}
          </div>

          <p style="margin-top:16px;font-weight:700;color:#9b7a05;">
            Thank you for your understanding and support as we work toward serving more communities without compromising the quality of every harvest.
          </p>
        </div>
      </div>
    </div>
  `;
}

function renderAboutModal(state) {
  if (!state.isAboutOpen) return '';
  return `
    <div class="modal-backdrop cream" data-backdrop="about">
      <div class="modal-card info-frame" role="dialog" aria-modal="true" aria-label="About Us">
        <div class="modal-header-light">
          <div style="display:flex;align-items:center;gap:14px;">
            <button type="button" class="info-back-btn" data-action="close-about" aria-label="Close About Us">‹</button>
            <h2 style="margin:0;font-size:32px;font-weight:900;color:var(--green-dark);">About Us</h2>
          </div>
        </div>
        <div class="info-scroll-body faq-scrollbar" style="display:flex;flex-direction:column;gap:12px;">
          <h3 style="font-size:22px;">Rooted in Experience, Grown with Purpose.</h3>
          <p style="margin:0;">Our story begins in the province, where farming is more than just a livelihood. It is a way of life.</p>
          <p style="margin:0;">Growing up as a farmer&apos;s daughter, I witnessed firsthand how difficult it can be for farmers to sell their harvest. This platform was also inspired by my grandfather&apos;s garden, where he grows different kinds of fruits and vegetables.</p>
          <p style="margin:0;">We believe that good food should come at a reasonable price, while the people who grow it should receive fair compensation for their efforts. It should never be a choice between making a living and making nutritious food accessible to others.</p>
          <blockquote class="beige-card" style="margin:4px 0;border-left:4px solid var(--green-leaf);">
            <strong class="font-serif-display" style="font-size:17px;color:var(--green-dark);">“Those who feed us deserve to be fed, too.”</strong>
            <div style="font-size:13px;">A reminder of the people behind every harvest.</div>
          </blockquote>
          <h4>More Than Just Fruits and Vegetables</h4>
          <p style="margin:0;">We aim to connect people with fresh fruits and vegetables while supporting a more accessible and meaningful way of buying and selling produce, alongside a community recipe-sharing space.</p>
          <h4>Our Mission</h4>
          <p style="margin:0;">To make fresh fruits and vegetables accessible at fair and reasonable prices, while creating opportunities to support farmers and encouraging healthier, more meaningful food choices.</p>
          <h4>Our Vision</h4>
          <p style="margin:0;">To build a platform that brings farmers, consumers, and food enthusiasts closer together through fair produce trading, convenient delivery, and a shared love for food.</p>
        </div>
      </div>
    </div>
  `;
}

function renderPrivacyModal(state) {
  if (!state.isPrivacyOpen) return '';
  return `
    <div class="modal-backdrop cream" data-backdrop="privacy">
      <div class="modal-card info-frame" role="dialog" aria-modal="true" aria-label="Privacy Policy">
        <div class="modal-header-light">
          <div style="display:flex;align-items:center;gap:14px;">
            <button type="button" class="info-back-btn" data-action="close-privacy" aria-label="Close Privacy Policy">‹</button>
            <h2 style="margin:0;font-size:32px;font-weight:900;color:var(--green-dark);">Privacy Policy</h2>
          </div>
        </div>
        <div class="info-scroll-body faq-scrollbar" style="display:flex;flex-direction:column;gap:12px;">
          <p style="margin:0;font-weight:700;">Last Updated: November 18, 2026</p>
          <h4>1. Information We Collect</h4>
          <p style="margin:0;">When you create an account or place an order, we may collect your full name, email address, contact number, delivery address, order history, and submitted recipes.</p>
          <h4>2. How We Use Your Information</h4>
          <p style="margin:0;">We use your information to manage shopper accounts, process produce orders, arrange rider deliveries using your contact number, provide order updates, and display approved community recipes.</p>
          <h4>3. Account Security and Data Protection</h4>
          <p style="margin:0;">Your private account information is not displayed publicly. Only authorized personnel and delivery partners who need it to fulfill your order may access relevant delivery details.</p>
          <h4>4. Recipe Sharing and Community Content</h4>
          <p style="margin:0;">Approved recipes are displayed publicly. Please avoid including private phone numbers or addresses inside recipe text.</p>
          <h4>5. Contact Us</h4>
          <p style="margin:0;">For privacy inquiries or deletion requests, reach us via our Customer Hotline (099****8434) or official Pitasan Facebook page.</p>
        </div>
      </div>
    </div>
  `;
}

export function renderAllModals(state) {
  return (
    renderCartDrawer(state) +
    renderActiveModal(state) +
    renderLoginModal(state) +
    renderReviewsModal(state) +
    renderFaqModal(state) +
    renderShippingModal(state) +
    renderAboutModal(state) +
    renderPrivacyModal(state)
  );
}

export function handleModalClick(action, el, state, actions) {
  switch (action) {
    case 'close-cart':
      actions.closeCart();
      return true;
    case 'cart-qty':
      actions.updateCartQty(el.dataset.id, Number(el.dataset.delta || 0));
      return true;
    case 'cart-remove':
      actions.removeCartItem(el.dataset.id);
      return true;
    case 'cart-select-addr':
      state.cartUI.selectedAddressId = el.dataset.id || '';
      state.cartUI.error = null;
      actions.render();
      return true;
    case 'cart-toggle-add-addr':
      state.cartUI.showAddAddress = !state.cartUI.showAddAddress;
      actions.render();
      return true;
    case 'cart-payment':
      state.cartUI.paymentMethod = el.dataset.value === 'Maya Sandbox' ? 'Maya Sandbox' : 'COD';
      actions.render();
      return true;
    case 'maya-tab':
      if (state.modal && state.modal.type === 'maya-sandbox') {
        state.modal.tab = el.dataset.tab === 'card' ? 'card' : 'wallet';
        actions.render();
      }
      return true;
    case 'maya-sim-pay':
      actions.completeMayaSandbox(el.dataset.outcome || 'cancelled', el.dataset.channel || 'Maya Sandbox');
      return true;
    case 'maya-retry':
      actions.openMayaRetry(el.dataset.id);
      return true;
    case 'cart-go-profile-addr':
      state.isCartOpen = false;
      state.modalUI.accountTab = 'addresses';
      state.modal = { type: 'account', returnToCart: true };
      actions.render();
      return true;
    case 'cart-go-profile-phone':
      state.isCartOpen = false;
      state.modalUI.accountTab = 'addresses';
      state.modalUI.phoneInput = state.phoneNumber || '';
      state.modal = { type: 'account', returnToCart: true };
      actions.render();
      return true;
    case 'cart-place-order':
      actions.placeOrderFromCart();
      return true;

    case 'addr-preset':
      state.addressFormDraft.label = el.dataset.value || 'Home';
      actions.render();
      return true;
    case 'addr-area': {
      const area = getDeliveryAreaConfig(el.dataset.value);
      state.addressFormDraft.areaKey = area.key;
      if (!area.tiers.some((t) => t.id === state.addressFormDraft.distanceTierId)) {
        state.addressFormDraft.distanceTierId = area.tiers[0].id;
      }
      state.addressFormDraft.city = area.defaultCity;
      state.addressFormDraft.province = area.defaultProvince;
      state.addressFormDraft.error = null;
      actions.render();
      return true;
    }
    case 'addr-tier':
      state.addressFormDraft.distanceTierId = el.dataset.value || '0-3';
      actions.render();
      return true;
    case 'addr-cancel':
      state.cartUI.showAddAddress = false;
      state.modalUI.showAddressForm = false;
      state.shopAddAddressOpen = false;
      actions.render();
      return true;

    case 'close-login':
      actions.closeLogin();
      return true;
    case 'login-mode':
      state.loginPrompt.mode = el.dataset.mode === 'login' ? 'login' : 'signin';
      state.loginPrompt.error = null;
      actions.render();
      return true;
    case 'login-forget':
      actions.forgetShopper(el.dataset.uid);
      return true;
    case 'login-resume':
      actions.resumeShopper(el.dataset.uid, el.dataset.email, el.dataset.name);
      return true;

    case 'close-modal':
      state.modal = null;
      actions.render();
      return true;
    case 'recipe-toggle-ing': {
      const id = el.dataset.id;
      const cur = state.modalUI.selectedIngredients[id] !== false;
      state.modalUI.selectedIngredients[id] = !cur;
      actions.render();
      return true;
    }
    case 'recipe-ing-qty': {
      const id = el.dataset.id;
      const cur = Math.max(1, Number(state.modalUI.recipeQtys[id] || 1));
      state.modalUI.recipeQtys[id] = Math.max(1, cur + Number(el.dataset.delta || 0));
      actions.render();
      return true;
    }
    case 'recipe-add-selected':
      actions.addSelectedRecipeIngredients(false);
      return true;
    case 'recipe-checkout-selected':
      actions.addSelectedRecipeIngredients(true);
      return true;
    case 'open-recipe-id':
      actions.openRecipeById(el.dataset.id);
      return true;
    case 'add-special':
      actions.addSpecialToCart(el.dataset.id, el.dataset.kind);
      return true;

    case 'account-signout':
      actions.signOut();
      return true;
    case 'account-tab':
      state.modalUI.accountTab = el.dataset.tab || 'addresses';
      actions.render();
      return true;
    case 'acct-show-addr-form':
      state.modalUI.showAddressForm = true;
      actions.render();
      return true;
    case 'acct-delete-addr':
      actions.deleteAddress(el.dataset.id);
      return true;
    case 'acct-return-cart':
      state.modal = null;
      state.isCartOpen = true;
      actions.render();
      return true;
    case 'acct-track-order':
      state.modalUI.trackedOrderId = el.dataset.id || null;
      state.modalUI.accountTab = 'tracking';
      actions.render();
      return true;
    case 'acct-reorder':
      actions.reorderOrder(el.dataset.id);
      return true;
    case 'order-cancel-ask':
      state.modalUI.confirmCancelOrderId = el.dataset.id || null;
      actions.render();
      return true;
    case 'order-cancel-abort':
      state.modalUI.confirmCancelOrderId = null;
      actions.render();
      return true;
    case 'order-cancel-confirm':
      actions.cancelPendingOrder(el.dataset.id);
      return true;
    case 'cart-cancel-ask':
      state.cartUI.confirmCancel = true;
      actions.render();
      return true;
    case 'cart-cancel-abort':
      state.cartUI.confirmCancel = false;
      actions.render();
      return true;

    case 'notif-mark-one':
      actions.markNotifRead(el.dataset.id);
      return true;
    case 'notif-mark-all':
      actions.markAllNotifsRead();
      return true;
    case 'notif-track':
      if (el.dataset.notif) {
        actions.markNotifRead(el.dataset.notif);
      }
      state.modalUI.trackedOrderId = el.dataset.order || null;
      state.modalUI.accountTab = 'tracking';
      state.modal = { type: 'account' };
      actions.render();
      return true;

    case 'close-reviews':
      state.isReviewsOpen = false;
      actions.render();
      return true;
    case 'rev-toggle-write':
      if (!state.user) {
        actions.requireAuth('write a Pitasan review', () => {
          state.isReviewsOpen = true;
          state.reviewsUI.isWriting = true;
          actions.render();
        });
        return true;
      }
      state.reviewsUI.isWriting = !state.reviewsUI.isWriting;
      state.reviewsUI.error = null;
      actions.render();
      return true;
    case 'rev-rate':
      state.reviewsUI.rating = Math.max(1, Math.min(5, Number(el.dataset.value || 5)));
      actions.render();
      return true;
    case 'rev-area-filter':
      state.reviewsUI.areaFilter = el.dataset.value || 'all';
      actions.render();
      return true;
    case 'rev-delete':
      actions.deleteReview(el.dataset.id);
      return true;

    case 'close-faq':
      state.isFaqOpen = false;
      actions.render();
      return true;
    case 'close-shipping':
      state.isShippingOpen = false;
      actions.render();
      return true;
    case 'close-about':
      state.isAboutOpen = false;
      actions.render();
      return true;
    case 'close-privacy':
      state.isPrivacyOpen = false;
      actions.render();
      return true;
    default:
      return false;
  }
}

export function handleAddressFieldInput(field, value, state) {
  state.addressFormDraft[field] = value;
  state.addressFormDraft.error = null;
  if (field === 'city' || field === 'province') {
    const detected = detectDeliveryAreaFromText(
      state.addressFormDraft.city,
      state.addressFormDraft.province
    );
    if (detected) {
      state.addressFormDraft.areaKey = detected;
    }
  }
}
