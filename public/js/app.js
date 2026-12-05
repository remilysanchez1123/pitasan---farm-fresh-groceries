// Pitasan Farm Fresh Groceries — Main Pure JS Application
import {
  ALL_RECIPES_CATALOG,
  BUILTIN_IMAGE_PRESETS,
  DEFAULT_HERO_SETTINGS,
  DISH_IMAGE_PRESETS,
  HEALTHY_PICKS,
  LOCATION_OPTIONS,
  PRIMARY_ADMIN_EMAIL,
  RECIPE_CATEGORIES,
  RECIPES,
  WEEKLY_DEALS,
  compressImageToDataUrl,
  detectDeliveryAreaFromText,
  escapeHtml,
  formatPeso,
  getAvailableShopIngredients,
  getDeliveryAreaConfig,
  mergeStoreCatalog,
  resolveLocationKey,
  safeImageUrl,
  validatePhoneNumber,
} from './data.js';
import * as api from './api.js';
import { handleAddressFieldInput, handleModalClick, renderAllModals } from './modals.js';
import { handleAdminClick, renderAdminPortal } from './admin.js';

const rootEl = document.getElementById('app');

const initialPage = window.location.hash === '#admin' ? 'admin' : 'home';

const state = {
  page: initialPage,
  backendMode: 'local',
  user: null,
  isAdmin: false,
  phoneNumber: '',
  addresses: [],
  cart: [],
  orders: [],
  notifications: [],
  reviews: [],
  approvedRecipes: [],
  myRecipes: [],
  catalogItems: [],
  heroSetting: null,
  mergedCatalog: mergeStoreCatalog([], null),

  quantities: {},
  searchQuery: '',
  justAddedId: null,
  subscribed: false,
  toastMessage: null,

  mobileHeroSlide: 0,
  mobileBestOffset: 0,
  mobileRecipeOffset: 0,

  shopSortBy: 'popular',
  shopLocationKey: 'victoria-tarlac',
  shopCategory: 'vegetables',
  shopDeliverOpen: false,
  shopAddAddressOpen: false,

  recipeCategory: 'quick-and-easy',
  shareRecipeModal: {
    open: false,
    name: '',
    category: 'quick-and-easy',
    cookingTime: '20–25 minutes',
    servings: '4 servings',
    image: DISH_IMAGE_PRESETS[0].url,
    ingredientsText: '',
    stepsText: '',
    submitting: false,
    processing: false,
    error: null,
  },
  shareSuccessMsg: null,

  modal: null,
  modalUI: {
    selectedIngredients: {},
    recipeQtys: {},
    accountTab: 'addresses',
    trackedOrderId: null,
    confirmCancelOrderId: null,
    cancellingOrderId: null,
    showAddressForm: false,
    phoneInput: '',
    phoneSaving: false,
    phoneError: null,
    phoneSuccess: null,
  },

  isCartOpen: false,
  cartUI: {
    selectedAddressId: '',
    contactPhone: '',
    paymentMethod: 'COD',
    showAddAddress: false,
    submitting: false,
    checkedOut: false,
    confirmCancel: false,
    lastPlacedSummary: null,
    error: null,
  },

  loginPrompt: {
    open: false,
    actionLabel: '',
    mode: null,
    name: '',
    email: '',
    password: '',
    knownShoppers: [],
    loading: false,
    error: null,
  },
  pendingAction: null,

  isFaqOpen: false,
  isShippingOpen: false,
  isAboutOpen: false,
  isPrivacyOpen: false,
  isReviewsOpen: false,
  reviewsUI: {
    areaFilter: 'all',
    isWriting: false,
    rating: 5,
    areaKey: 'quezon-city',
    favoriteItem: '',
    comment: '',
    submitting: false,
    error: null,
    success: null,
  },

  addressFormDraft: {
    label: 'Home',
    areaKey: 'victoria-tarlac',
    distanceTierId: '0-3',
    streetAddress: '',
    barangay: '',
    city: 'Victoria',
    province: 'Tarlac',
    landmark: '',
    saving: false,
    error: null,
  },

  admin: {
    tab: 'overview',
    mobileNavOpen: false,
    loading: false,
    workspace: { accounts: [], orders: [], recipes: [], reviews: [] },
    loginEmail: '',
    loginPassword: '',
    loginBusy: false,
    loginError: null,
    orderFilter: 'all',
    orderSearch: '',
    busyOrderId: null,
    reviewRatingFilter: 'all',
    reviewAreaFilter: 'all',
    reviewSearch: '',
    confirmDeleteReviewId: null,
    recipeFilter: 'all',
    recipeSearch: '',
    recipeNotes: {},
    confirmDeleteRecipeId: null,
    productFilter: 'all',
    productSearch: '',
    editor: null,
    editorError: null,
    editorBusy: false,
    imageProcessing: false,
    confirmDeleteProductId: null,
    heroTitle: DEFAULT_HERO_SETTINGS.heroTitle,
    heroSubtitle: DEFAULT_HERO_SETTINGS.heroSubtitle,
    heroCtaLabel: DEFAULT_HERO_SETTINGS.heroCtaLabel,
    heroImage: DEFAULT_HERO_SETTINGS.heroImage,
    heroBusy: false,
    heroError: null,
    heroSaved: null,
    accountCategory: 'viewers',
    accountSearch: '',
    busyAccountUid: null,
    feedback: null,
  },
};

function showToast(msg) {
  state.toastMessage = msg;
  render();
  setTimeout(() => {
    if (state.toastMessage === msg) {
      state.toastMessage = null;
      render();
    }
  }, 3200);
}

function getQtyValue(id) {
  const parsed = parseInt(state.quantities[id] || '', 10);
  return Number.isNaN(parsed) || parsed < 1 ? 0 : parsed;
}

function requireAuth(actionLabel, actionFn) {
  if (state.user) {
    if (state.user.accountStatus === 'suspended' && actionLabel !== 'access your account') {
      state.modal = {
        type: 'info',
        title: 'Account Suspended',
        body: 'Your viewer account has been temporarily suspended by an administrator. You can still browse Pitasan, or contact support for assistance.',
      };
      render();
      return;
    }
    actionFn(state.user);
    return;
  }
  state.pendingAction = actionFn;
  state.loginPrompt = {
    open: true,
    actionLabel,
    mode: null,
    name: '',
    email: '',
    password: '',
    knownShoppers: api.loadKnownShoppers(),
    loading: false,
    error: null,
  };
  render();
}

async function syncStateFromBackend() {
  const data = await api.fetchStorefrontState();
  state.user = data.user || null;
  state.isAdmin = Boolean(data.isAdmin);
  state.phoneNumber = data.phoneNumber || '';
  state.addresses = Array.isArray(data.addresses) ? data.addresses : [];
  state.cart = Array.isArray(data.cart) ? data.cart : [];
  state.orders = Array.isArray(data.orders) ? data.orders : [];
  state.notifications = Array.isArray(data.notifications) ? data.notifications : [];
  state.reviews = Array.isArray(data.reviews) ? data.reviews : [];
  state.approvedRecipes = Array.isArray(data.approvedRecipes) ? data.approvedRecipes : [];
  state.myRecipes = Array.isArray(data.myRecipes) ? data.myRecipes : [];
  state.catalogItems = Array.isArray(data.catalogItems) ? data.catalogItems : [];
  state.heroSetting = data.heroSetting || null;
  state.mergedCatalog = mergeStoreCatalog(state.catalogItems, state.heroSetting);

  if (state.addresses.length > 0 && !state.addresses.some((a) => a.id === state.cartUI.selectedAddressId)) {
    state.cartUI.selectedAddressId = state.addresses[0].id;
  }
  if (!state.cartUI.contactPhone && state.phoneNumber) {
    state.cartUI.contactPhone = state.phoneNumber;
  }
  state.admin.heroTitle = state.mergedCatalog.heroSettings.heroTitle;
  state.admin.heroSubtitle = state.mergedCatalog.heroSettings.heroSubtitle;
  state.admin.heroCtaLabel = state.mergedCatalog.heroSettings.heroCtaLabel;
  state.admin.heroImage = state.mergedCatalog.heroSettings.heroImage;

  if (state.page === 'admin' && state.isAdmin) {
    await actions.loadAdminWorkspace(false);
  }
}

const actions = {
  render,
  requireAuth,
  goHome() {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    state.page = 'home';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  openShop() {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    state.page = 'shop';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  openRecipes() {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    state.page = 'recipes';
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  openAdmin() {
    window.location.hash = 'admin';
    state.page = 'admin';
    if (state.isAdmin) {
      actions.loadAdminWorkspace(false);
    }
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  closeCart() {
    state.isCartOpen = false;
    state.cartUI.checkedOut = false;
    state.cartUI.confirmCancel = false;
    render();
  },
  closeLogin() {
    state.loginPrompt.open = false;
    state.pendingAction = null;
    render();
  },
  forgetShopper(uid) {
    state.loginPrompt.knownShoppers = api.forgetKnownShopper(uid);
    render();
  },
  async resumeShopper(uid, email, name) {
    if (state.backendMode === 'php') {
      state.loginPrompt.email = email || '';
      state.loginPrompt.name = name || '';
      state.loginPrompt.error = 'Enter your password below to log in to your account.';
      render();
      return;
    }
    state.loginPrompt.loading = true;
    state.loginPrompt.error = null;
    render();
    try {
      const user = await api.authResumeShopper(uid);
      await syncStateFromBackend();
      state.loginPrompt.open = false;
      const fn = state.pendingAction;
      state.pendingAction = null;
      if (fn) fn(user);
      render();
    } catch (err) {
      state.loginPrompt.error = err.message || 'Unable to log in.';
    } finally {
      state.loginPrompt.loading = false;
      render();
    }
  },
  async signOut() {
    await api.authSignOut();
    state.modal = null;
    state.isCartOpen = false;
    await syncStateFromBackend();
    render();
  },
  async adjustQty(id, delta) {
    requireAuth('select item quantities', () => {
      const cur = getQtyValue(id);
      state.quantities[id] = String(Math.max(0, cur + delta));
      render();
    });
  },
  async addToCart(product, explicitQty) {
    requireAuth(`add ${product.displayLabel || product.name} to your basket`, async () => {
      const qtyToAdd = explicitQty ?? (getQtyValue(product.id) || 1);
      const existing = state.cart.find((i) => i.product.id === product.id);
      const nextQty = (existing ? existing.quantity : 0) + qtyToAdd;
      await api.upsertCartItem(product, nextQty);
      await syncStateFromBackend();
      state.justAddedId = product.id;
      render();
      setTimeout(() => {
        if (state.justAddedId === product.id) {
          state.justAddedId = null;
          render();
        }
      }, 1000);
    });
  },
  async addSelectedRecipeIngredients(openCartAfter) {
    const recipe = state.modal && state.modal.recipe;
    if (!recipe) return;
    const available = getAvailableShopIngredients(recipe, state.mergedCatalog.allActiveProducts);
    const matched = available
      .filter((p) => state.modalUI.selectedIngredients[p.id] !== false)
      .map((p) => ({
        product: p,
        quantity: Math.max(1, Number(state.modalUI.recipeQtys[p.id] || 1)),
      }))
      .filter((entry) => entry.quantity > 0);
    if (matched.length === 0) return;

    requireAuth(`add ${matched.length} ingredient${matched.length === 1 ? '' : 's'} to your basket`, async () => {
      for (const entry of matched) {
        const existing = state.cart.find((c) => c.product.id === entry.product.id);
        const nextQty = (existing ? existing.quantity : 0) + entry.quantity;
        await api.upsertCartItem(entry.product, nextQty);
      }
      await syncStateFromBackend();
      if (openCartAfter) {
        state.modal = null;
        state.isCartOpen = true;
        state.cartUI.contactPhone = state.phoneNumber || '';
      } else {
        showToast(`Added ${matched.length} ingredient(s) to your basket!`);
      }
      render();
    });
  },
  openRecipeById(recipeId) {
    const all = [...RECIPES, ...ALL_RECIPES_CATALOG];
    let found = all.find((r) => r.id === recipeId);
    if (!found) {
      const comm = (state.approvedRecipes || []).find((r) => r.recipeId === recipeId);
      if (comm) found = { ...comm, id: comm.recipeId };
    }
    if (found) {
      state.modalUI.selectedIngredients = {};
      state.modalUI.recipeQtys = {};
      state.modal = { type: 'recipe', recipe: found };
      render();
    }
  },
  addSpecialToCart(id, kind) {
    if (kind === 'deal') {
      const d = (state.mergedCatalog.weeklyDeals || WEEKLY_DEALS).find((x) => x.id === id);
      if (!d) return;
      actions.addToCart(
        {
          id: d.id,
          name: d.title || d.name,
          displayLabel: d.title || d.name,
          price: d.price,
          image: d.image || './assets/extracted/veg-kangkong.png',
          unit: d.unit || 'bundle',
          category: 'veggie',
        },
        1
      );
    } else {
      const p = (state.mergedCatalog.healthyPicks || HEALTHY_PICKS).find((x) => x.id === id);
      if (!p) return;
      actions.addToCart(
        {
          id: p.id,
          name: p.title,
          displayLabel: p.title,
          price: p.price,
          image: p.image || './assets/extracted/veg-talong.png',
          unit: p.unit || 'pack',
          category: 'wholesome',
        },
        1
      );
    }
  },
  async updateCartQty(productId, delta) {
    const target = state.cart.find((c) => c.product.id === productId);
    if (!target) return;
    const nextQty = target.quantity + delta;
    if (nextQty <= 0) await api.deleteCartItem(productId);
    else await api.upsertCartItem(target.product, nextQty);
    await syncStateFromBackend();
    render();
  },
  async removeCartItem(productId) {
    await api.deleteCartItem(productId);
    await syncStateFromBackend();
    render();
  },
  async placeOrderFromCart() {
    if (state.cartUI.submitting) return;
    state.cartUI.error = null;
    state.cartUI.confirmCancel = false;
    const selectedAddress =
      state.addresses.find((a) => a.id === state.cartUI.selectedAddressId) || state.addresses[0];
    if (!selectedAddress) {
      state.cartUI.error = 'Please add your address in your profile first, then select your location.';
      render();
      return;
    }
    const phoneCheck = validatePhoneNumber(state.cartUI.contactPhone);
    if (!phoneCheck.ok) {
      state.cartUI.error = phoneCheck.error;
      render();
      return;
    }
    const area = getDeliveryAreaConfig(selectedAddress.areaKey);
    const tier = area.tiers.find((t) => t.id === selectedAddress.distanceTierId) || area.tiers[0];
    const subtotal = state.cart.reduce((s, it) => s + Number(it.product.price) * Number(it.quantity), 0);

    state.cartUI.submitting = true;
    render();
    try {
      const summaryBase = {
        subtotal,
        deliveryFee: tier.fee,
        total: subtotal + tier.fee,
        deliveryArea: area.name,
        distanceRange: tier.rangeLabel,
        paymentMethod: state.cartUI.paymentMethod,
        paymentStatus: state.cartUI.paymentMethod === 'Maya Sandbox' ? 'pending_payment' : 'unpaid',
        deliveryLocation: selectedAddress.fullAddress,
        contactPhone: phoneCheck.clean,
      };

      if (state.cartUI.paymentMethod === 'Maya Sandbox') {
        const res = await api.createMayaSandboxCheckout(
          {
            paymentMethod: 'Maya Sandbox',
            deliveryLocation: selectedAddress.fullAddress,
            deliveryArea: area.name,
            distanceRange: tier.rangeLabel,
            deliveryFee: tier.fee,
            contactPhone: phoneCheck.clean,
          },
          state.cart
        );

        if (res && res.mode === 'maya_redirect' && typeof res.redirectUrl === 'string' && res.redirectUrl.startsWith('https://')) {
          window.location.assign(res.redirectUrl);
          return;
        }

        await syncStateFromBackend();
        state.cartUI.lastPlacedSummary = {
          ...summaryBase,
          orderId: res.order?.id || '',
          requestRef: res.requestRef || res.order?.mayaRequestRef || '',
        };
        state.isCartOpen = false;
        state.modal = {
          type: 'maya-sandbox',
          order: res.order,
          checkoutId: res.checkoutId || res.order?.mayaCheckoutId || '',
          requestRef: res.requestRef || res.order?.mayaRequestRef || '',
          tab: 'wallet',
          busy: false,
          error: null,
        };
        return;
      }

      const placedOrder = await api.placeOrder(
        {
          paymentMethod: state.cartUI.paymentMethod,
          deliveryLocation: selectedAddress.fullAddress,
          deliveryArea: area.name,
          distanceRange: tier.rangeLabel,
          deliveryFee: tier.fee,
          contactPhone: phoneCheck.clean,
        },
        state.cart
      );
      state.cartUI.lastPlacedSummary = {
        ...summaryBase,
        orderId: placedOrder?.id || '',
      };
      state.cartUI.checkedOut = true;
      await syncStateFromBackend();
    } catch (err) {
      state.cartUI.error = err.message || 'Could not place order.';
    } finally {
      state.cartUI.submitting = false;
      render();
    }
  },
  async completeMayaSandbox(outcome, channel) {
    if (!state.modal || state.modal.type !== 'maya-sandbox' || state.modal.busy) return;
    const order = state.modal.order;
    if (!order || !order.id) return;

    state.modal.busy = true;
    state.modal.error = null;
    render();
    try {
      await api.settleMayaSandboxSimulation({
        orderId: order.id,
        outcome,
        channel,
      });
      await syncStateFromBackend();
      state.modal = null;
      state.cartUI.lastPlacedSummary = {
        orderId: order.id,
        requestRef: order.mayaRequestRef || '',
        subtotal: Number(order.subtotal || 0),
        deliveryFee: Number(order.deliveryFee || 0),
        total: Number(order.totalAmount || 0),
        deliveryArea: order.deliveryArea || '',
        distanceRange: order.distanceRange || '',
        paymentMethod: 'Maya Sandbox',
        paymentStatus: outcome,
        channel,
        deliveryLocation: order.deliveryLocation || '',
        contactPhone: order.contactPhone || '',
      };
      state.cartUI.checkedOut = true;
      state.isCartOpen = true;
      showToast(
        outcome === 'paid'
          ? 'Maya Sandbox payment authorized! Awaiting admin confirmation.'
          : outcome === 'failed'
            ? 'Maya Sandbox payment simulated as failed.'
            : 'Maya Sandbox checkout cancelled.'
      );
    } catch (err) {
      if (state.modal) state.modal.error = err.message || 'Could not process Maya Sandbox simulation.';
    } finally {
      if (state.modal && state.modal.type === 'maya-sandbox') {
        state.modal.busy = false;
      }
      render();
    }
  },
  openMayaRetry(orderId) {
    const ord = state.orders.find((o) => o.id === orderId);
    if (!ord) return;
    state.isCartOpen = false;
    state.modal = {
      type: 'maya-sandbox',
      order: ord,
      checkoutId: ord.mayaCheckoutId || '',
      requestRef: ord.mayaRequestRef || '',
      tab: 'wallet',
      busy: false,
      error: null,
    };
    render();
  },
  async cancelPendingOrder(orderId) {
    if (!orderId || state.modalUI.cancellingOrderId) return;
    state.modalUI.cancellingOrderId = orderId;
    render();
    try {
      const res = await api.cancelPendingOrder(orderId);
      await syncStateFromBackend();
      state.modalUI.confirmCancelOrderId = null;
      state.cartUI.confirmCancel = false;
      if (state.cartUI.lastPlacedSummary && state.cartUI.lastPlacedSummary.orderId === orderId) {
        state.cartUI.lastPlacedSummary.status = 'cancelled';
        if (res && res.paymentStatus) {
          state.cartUI.lastPlacedSummary.paymentStatus = res.paymentStatus;
        }
      }
      showToast(`Order #${String(orderId).slice(-6)} cancelled.`);
    } catch (err) {
      showToast(err.message || 'Could not cancel order.');
    } finally {
      state.modalUI.cancellingOrderId = null;
      render();
    }
  },
  async deleteAddress(addressId) {
    await api.deleteAddress(addressId);
    await syncStateFromBackend();
    render();
  },
  async reorderOrder(orderId) {
    const ord = state.orders.find((o) => o.id === orderId);
    if (!ord || !ord.items || ord.items.length === 0) return;
    for (const item of ord.items) {
      const matched = state.mergedCatalog.allActiveProducts.find(
        (p) =>
          p.id === item.productId ||
          p.name.toLowerCase() === String(item.name || '').toLowerCase()
      ) || {
        id: item.productId || `reorder_${String(item.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        name: item.name,
        displayLabel: item.name,
        price: item.price > 0 ? item.price : 10,
        image: './assets/extracted/veg-talong.png',
        unit: 'per pack',
        category: 'veggie',
      };
      const existing = state.cart.find((c) => c.product.id === matched.id);
      await api.upsertCartItem(matched, (existing ? existing.quantity : 0) + Math.max(1, item.quantity || 1));
    }
    await syncStateFromBackend();
    state.modal = null;
    state.isCartOpen = true;
    state.cartUI.contactPhone = state.phoneNumber || '';
    render();
  },
  async markNotifRead(id) {
    await api.markNotificationRead(id);
    await syncStateFromBackend();
    render();
  },
  async markAllNotifsRead() {
    await api.markAllNotificationsRead();
    await syncStateFromBackend();
    render();
  },
  async deleteReview(id) {
    await api.deleteReview(id);
    await syncStateFromBackend();
    render();
  },
  async deleteOwnRecipe(id) {
    await api.deleteCommunityRecipe(id);
    await syncStateFromBackend();
    render();
  },

  // Admin actions
  async loadAdminWorkspace(shouldRender = true) {
    if (!state.isAdmin) return;
    state.admin.loading = true;
    if (shouldRender) render();
    try {
      state.admin.workspace = await api.adminFetchWorkspaceData();
    } catch (err) {
      state.admin.feedback = err.message || 'Unable to load admin workspace.';
    } finally {
      state.admin.loading = false;
      render();
    }
  },
  async adminUpdateOrderStatus(payload) {
    state.admin.busyOrderId = payload.orderId;
    render();
    try {
      await api.adminUpdateOrderStatus(payload);
      await syncStateFromBackend();
      state.admin.workspace = await api.adminFetchWorkspaceData();
      state.admin.feedback = `Order #${String(payload.orderId).slice(-6)} updated & customer notified.`;
    } catch (err) {
      state.admin.feedback = err.message;
    } finally {
      state.admin.busyOrderId = null;
      render();
    }
  },
  async adminDeleteReview(id) {
    await api.adminDeleteReview(id);
    state.admin.confirmDeleteReviewId = null;
    await syncStateFromBackend();
    state.admin.workspace = await api.adminFetchWorkspaceData();
    state.admin.feedback = 'Customer review removed.';
    render();
  },
  async adminModerateRecipe(recipeId, status) {
    const adminNote = state.admin.recipeNotes[recipeId] || '';
    await api.adminModerateRecipe({ recipeId, status, adminNote });
    await syncStateFromBackend();
    state.admin.workspace = await api.adminFetchWorkspaceData();
    state.admin.feedback = `Recipe marked as ${status}.`;
    render();
  },
  async adminDeleteRecipe(recipeId) {
    await api.adminDeleteRecipe(recipeId);
    state.admin.confirmDeleteRecipeId = null;
    await syncStateFromBackend();
    state.admin.workspace = await api.adminFetchWorkspaceData();
    state.admin.feedback = 'Recipe deleted.';
    render();
  },
  async adminToggleHideProduct(itemId) {
    const entry = state.mergedCatalog.adminEntries.find((e) => e.itemId === itemId);
    if (!entry) return;
    await api.adminUpsertCatalogItem({
      ...entry,
      isDeleted: !entry.isDeleted,
    });
    await syncStateFromBackend();
    state.admin.feedback = entry.isDeleted ? `${entry.name} restored.` : `${entry.name} hidden from storefront.`;
    render();
  },
  async adminDeleteProduct(itemId) {
    await api.adminDeleteCatalogItem(itemId);
    state.admin.confirmDeleteProductId = null;
    await syncStateFromBackend();
    state.admin.feedback = 'Product override/custom item removed.';
    render();
  },
  async adminResetHero() {
    state.admin.heroBusy = true;
    render();
    try {
      await api.adminResetHero();
      await syncStateFromBackend();
      state.admin.heroSaved = 'Hero settings restored to defaults.';
    } catch (err) {
      state.admin.heroError = err.message;
    } finally {
      state.admin.heroBusy = false;
      render();
    }
  },
  async adminSetAccountStatus(uid, nextStatus) {
    await api.adminSetAccountStatus(uid, nextStatus);
    state.admin.workspace = await api.adminFetchWorkspaceData();
    state.admin.feedback = `Account marked ${nextStatus}.`;
    render();
  },
  async adminSetAccountRole(uid, makeAdmin) {
    await api.adminSetAccountRole(uid, makeAdmin);
    state.admin.workspace = await api.adminFetchWorkspaceData();
    state.admin.feedback = makeAdmin ? 'Promoted to Admin.' : 'Reverted to Shopper Viewer.';
    render();
  },
};

function renderHeader(isMintSubpage, totalCartItems, bellBadgeCount) {
  return `
    <header class="site-header">
      <!-- Mobile Header (<768px) -->
      <div class="header-mobile">
        <div class="header-mobile-top">
          <div class="search-wrap">
            <input
              type="text"
              class="search-input"
              data-input="search"
              value="${escapeHtml(state.searchQuery)}"
              placeholder="Search fresh groceries..."
              aria-label="Search fresh groceries"
            />
            <button type="button" class="search-btn" data-action="focus-search" aria-label="Search">🔍</button>
          </div>
          <div class="header-icons">
            <button type="button" class="icon-btn" data-action="open-account" aria-label="Account">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="7.5" r="4.2" />
                <path d="M4 20.5c0-4.2 3.6-6.8 8-6.8s8 2.6 8 6.8v.5H4v-.5z" />
              </svg>
              ${state.user ? `<span class="user-online-dot"></span>` : ''}
            </button>
            <button type="button" class="icon-btn" data-action="open-cart" aria-label="Open cart">
              <svg width="23" height="21" viewBox="0 0 26 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1.5 2.5h3.2l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h10.8a1.6 1.6 0 0 0 1.6-1.2L23 6.5H6.2" />
                <circle cx="9.8" cy="19.8" r="1.7" fill="currentColor" stroke="none" />
                <circle cx="18.8" cy="19.8" r="1.7" fill="currentColor" stroke="none" />
              </svg>
              ${totalCartItems > 0 ? `<span class="icon-badge">${totalCartItems}</span>` : ''}
            </button>
            <button type="button" class="icon-btn" data-action="open-notifications" aria-label="Notifications">
              <svg width="21" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.2a1.5 1.5 0 0 0-1.5 1.5v.55A6.2 6.2 0 0 0 5.8 10.3v4.4L4.1 17a1 1 0 0 0 .8 1.6h14.2a1 1 0 0 0 .8-1.6l-1.7-2.3v-4.4a6.2 6.2 0 0 0-4.7-6.05V3.7A1.5 1.5 0 0 0 12 2.2z" />
                <path d="M9.6 19.6a2.5 2.5 0 0 0 4.8 0H9.6z" />
              </svg>
              ${bellBadgeCount > 0 ? `<span class="icon-badge">${bellBadgeCount}</span>` : ''}
            </button>
          </div>
        </div>
        <div class="header-mobile-bottom">
          <a href="#top" data-action="nav-home" aria-label="Pitasan Home">
            <img src="./assets/extracted/logo-header.png" alt="Pitasan" class="mobile-logo-img" />
          </a>
          <nav class="nav-links-mobile">
            <button type="button" class="nav-link-btn ${state.page === 'home' ? 'active' : ''}" data-action="nav-home">Home</button>
            <button type="button" class="nav-link-btn ${state.page === 'shop' ? 'active' : ''}" data-action="nav-shop">Shop</button>
            <button type="button" class="nav-link-btn" data-action="open-contact">Contact</button>
            <button type="button" class="nav-link-btn" data-action="open-about">About Us</button>
          </nav>
        </div>
      </div>

      <!-- Desktop Header (>=768px) -->
      <div class="header-desktop">
        <a href="#top" data-action="nav-home" aria-label="Pitasan Home">
          <img src="./assets/extracted/logo-header.png" alt="Pitasan" class="desktop-logo-img" />
        </a>
        <div class="header-desktop-right">
          <div class="search-wrap">
            <input
              type="text"
              class="search-input"
              data-input="search"
              value="${escapeHtml(state.searchQuery)}"
              placeholder="Search fresh groceries..."
              aria-label="Search fresh groceries"
            />
            <button type="button" class="search-btn" data-action="focus-search" aria-label="Search">🔍</button>
          </div>
          <nav class="nav-links-desktop">
            <button type="button" class="nav-link-btn ${state.page === 'home' ? 'active' : ''}" data-action="nav-home">Home</button>
            <button type="button" class="nav-link-btn ${state.page === 'shop' ? 'active' : ''}" data-action="nav-shop">Shop</button>
            <button type="button" class="nav-link-btn" data-action="scroll-contact">Contact</button>
            <button type="button" class="nav-link-btn" data-action="open-about">About Us</button>
          </nav>
          <div class="header-icons">
            <button type="button" class="icon-btn" data-action="open-account" aria-label="Account">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="7.5" r="4.2" />
                <path d="M4 20.5c0-4.2 3.6-6.8 8-6.8s8 2.6 8 6.8v.5H4v-.5z" />
              </svg>
              ${state.user ? `<span class="user-online-dot"></span>` : ''}
            </button>
            <button type="button" class="icon-btn" data-action="open-cart" aria-label="Open cart">
              <svg width="30" height="28" viewBox="0 0 26 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1.5 2.5h3.2l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h10.8a1.6 1.6 0 0 0 1.6-1.2L23 6.5H6.2" />
                <circle cx="9.8" cy="19.8" r="1.7" fill="currentColor" stroke="none" />
                <circle cx="18.8" cy="19.8" r="1.7" fill="currentColor" stroke="none" />
              </svg>
              ${totalCartItems > 0 ? `<span class="icon-badge">${totalCartItems}</span>` : ''}
            </button>
            <button type="button" class="icon-btn" data-action="open-notifications" aria-label="Notifications">
              <svg width="27" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.2a1.5 1.5 0 0 0-1.5 1.5v.55A6.2 6.2 0 0 0 5.8 10.3v4.4L4.1 17a1 1 0 0 0 .8 1.6h14.2a1 1 0 0 0 .8-1.6l-1.7-2.3v-4.4a6.2 6.2 0 0 0-4.7-6.05V3.7A1.5 1.5 0 0 0 12 2.2z" />
                <path d="M9.6 19.6a2.5 2.5 0 0 0 4.8 0H9.6z" />
              </svg>
              ${bellBadgeCount > 0 ? `<span class="icon-badge">${bellBadgeCount}</span>` : ''}
            </button>
          </div>
        </div>
      </div>
    </header>
  `;
}

function renderMobileHome(filteredProducts) {
  const heroSlides = [
    {
      bg: '#c4ddbf',
      eyebrow: 'Harvested Fresh Daily',
      title: state.mergedCatalog.heroSettings.heroTitle.replace('\n', ' '),
      subtitle: state.mergedCatalog.heroSettings.heroSubtitle,
      cta: state.mergedCatalog.heroSettings.heroCtaLabel,
      image: state.mergedCatalog.heroSettings.heroImage,
      action: 'nav-shop',
    },
    {
      bg: '#f8e69e',
      eyebrow: 'Save Up To 23% Today',
      title: 'Weekly Farm Harvest Deals',
      subtitle: 'Curated bundles of leafy greens & native veggies',
      cta: 'See Weekly Deals',
      image: './assets/extracted/veg-kangkong.png',
      action: 'open-deals',
    },
    {
      bg: '#dff6d8',
      eyebrow: 'Cook Healthy At Home',
      title: 'Lutong Bahay Recipes',
      subtitle: 'Tap any Filipino dish & shop ingredients in one click',
      cta: 'Explore Recipes',
      image: './assets/extracted/dish-ginisang-kangkong.png',
      action: 'nav-recipes',
    },
  ];
  const slide = heroSlides[state.mobileHeroSlide % heroSlides.length];

  const bestLen = filteredProducts.length;
  const visibleBest = [];
  for (let i = 0; i < Math.min(3, bestLen); i += 1) {
    visibleBest.push(filteredProducts[(state.mobileBestOffset + i) % bestLen]);
  }

  const visibleRecipes = [];
  for (let i = 0; i < Math.min(3, RECIPES.length); i += 1) {
    visibleRecipes.push(RECIPES[(state.mobileRecipeOffset + i) % RECIPES.length]);
  }

  return `
    <div class="mobile-home">
      <div class="mobile-hero-card" style="background:${slide.bg};">
        <button type="button" class="hero-arrow-btn prev" data-action="mobile-hero-prev" aria-label="Previous slide">‹</button>
        <div class="mobile-hero-text">
          <div class="mobile-hero-eyebrow">${escapeHtml(slide.eyebrow)}</div>
          <h1 class="mobile-hero-title">${escapeHtml(slide.title)}</h1>
          <p class="mobile-hero-subtitle">${escapeHtml(slide.subtitle)}</p>
          <button type="button" class="mobile-hero-cta" data-action="${slide.action}">${escapeHtml(slide.cta)} →</button>
        </div>
        <div class="mobile-hero-img-wrap">
          <img src="${safeImageUrl(slide.image)}" alt="${escapeHtml(slide.title)}" />
        </div>
        <button type="button" class="hero-arrow-btn next" data-action="mobile-hero-next" aria-label="Next slide">›</button>
        <div class="hero-dots">
          ${heroSlides
            .map(
              (_, idx) =>
                `<button type="button" class="hero-dot ${idx === state.mobileHeroSlide % heroSlides.length ? 'active' : ''}" data-action="mobile-hero-dot" data-idx="${idx}" aria-label="Slide ${idx + 1}"></button>`
            )
            .join('')}
        </div>
      </div>

      <!-- Mobile Best Sellers -->
      <section>
        <div class="mobile-section-head">
          <h2 class="mobile-section-title font-serif-display">Best Sellers</h2>
          <div style="display:flex;gap:6px;">
            <button type="button" class="circle-nav-btn" data-action="mobile-best-prev" aria-label="Previous products">‹</button>
            <button type="button" class="circle-nav-btn" data-action="mobile-best-next" aria-label="Next products">›</button>
          </div>
        </div>
        ${
          visibleBest.length === 0
            ? `<div class="surface-card" style="text-align:center;font-size:13px;">No products match "${escapeHtml(state.searchQuery)}". <button type="button" data-action="clear-search" style="background:none;border:none;font-weight:800;text-decoration:underline;">Clear</button></div>`
            : `<div class="mobile-grid-3">
                ${visibleBest
                  .map(
                    (p) => `
                    <article class="mobile-product-card">
                      <div class="mobile-product-thumb">
                        <img src="${safeImageUrl(p.image)}" alt="${escapeHtml(p.displayLabel)}" />
                      </div>
                      <div style="font-size:11.5px;font-weight:800;color:#111;text-align:center;margin-top:4px;">${escapeHtml(p.displayLabel)}</div>
                      <div style="font-size:11.5px;font-weight:800;color:#111;">₱${formatPeso(p.price)}</div>
                      <button type="button" class="add-to-cart-btn" style="height:24px;font-size:10.5px;margin-top:6px;" data-action="add-product" data-id="${escapeHtml(p.id)}">
                        ${state.justAddedId === p.id ? 'Added ✓' : 'Add to Cart'}
                      </button>
                    </article>`
                  )
                  .join('')}
              </div>`
        }
      </section>

      <!-- Mobile Recipes -->
      <section>
        <div class="mobile-section-head">
          <h2 class="mobile-section-title font-serif-display">Let's Get Cooking!</h2>
          <div style="display:flex;gap:6px;">
            <button type="button" class="circle-nav-btn" data-action="mobile-recipe-prev" aria-label="Previous recipes">‹</button>
            <button type="button" class="circle-nav-btn" data-action="mobile-recipe-next" aria-label="Next recipes">›</button>
          </div>
        </div>
        <div class="mobile-grid-3">
          ${visibleRecipes
            .map(
              (r) => `
              <button type="button" class="mobile-recipe-card" data-action="open-recipe-id" data-id="${escapeHtml(r.id)}">
                <div class="mobile-recipe-thumb">
                  <img src="${safeImageUrl(r.image)}" alt="${escapeHtml(r.name)}" />
                </div>
                <span style="font-size:11.5px;font-weight:800;color:var(--green-dark);margin-top:6px;">${escapeHtml(r.name)}</span>
              </button>`
            )
            .join('')}
        </div>
        <div style="text-align:center;margin-top:10px;">
          <button type="button" class="btn-leaf btn-sm" data-action="nav-recipes">View All Recipes →</button>
        </div>
      </section>

      <!-- Mobile Utility Bar -->
      <div class="mobile-utility-bar">
        <div class="mobile-utility-links">
          <button type="button" data-action="open-faq">FAQs</button>
          <span>•</span>
          <button type="button" data-action="open-shipping">Shipping</button>
          <span>•</span>
          <button type="button" data-action="open-reviews">Reviews</button>
          <span>•</span>
          <button type="button" data-action="open-privacy">Privacy</button>
          <span>•</span>
          <button type="button" data-action="open-admin">Admin Portal</button>
        </div>
      </div>

      <!-- Mobile Newsletter -->
      <form class="surface-card" style="background:var(--green-dark);color:#fff;display:flex;flex-direction:column;gap:8px;" data-form="newsletter">
        <strong class="font-serif-display" style="font-size:15px;">Get Weekly Harvest Deals</strong>
        <div style="display:flex;gap:6px;">
          <input type="email" required class="pitasan-input" data-input="newsletter-email" value="" placeholder="Enter your email..." />
          <button type="submit" class="btn-yellow btn-sm">Subscribe</button>
        </div>
        ${state.subscribed ? `<div style="font-size:12px;color:var(--yellow-brand);font-weight:700;">Subscribed! Thank you for joining Pitasan.</div>` : ''}
      </form>
    </div>
  `;
}

function renderDesktopHome(filteredProducts) {
  const hero = state.mergedCatalog.heroSettings;

  return `
    <div class="desktop-home">
      <!-- Hero Banner -->
      <section class="hero-banner">
        <img src="./assets/extracted/hero-backdrop.png" alt="" class="hero-backdrop" />
        <img src="${safeImageUrl(hero.heroImage, DEFAULT_HERO_SETTINGS.heroImage)}" alt="Fresh groceries overflowing from a Pitasan paper bag" class="hero-bag-img" />
        <div class="hero-copy">
          <h1 class="hero-title">${escapeHtml(hero.heroTitle)}</h1>
          <p class="hero-subtitle">${escapeHtml(hero.heroSubtitle)}</p>
          <button type="button" class="hero-cta-btn" data-action="nav-shop">
            <span>${escapeHtml(hero.heroCtaLabel)}</span>
            <svg width="42" height="18" viewBox="0 0 46 20" fill="none">
              <line x1="2" y1="10" x2="38" y2="10" stroke="white" stroke-width="2.8" stroke-linecap="round" />
              <path d="M31 3.5L42.5 10L31 16.5V3.5Z" fill="white" />
            </svg>
          </button>
          <div class="hero-badges">
            <span class="hero-badge-item">🌿 Fresh</span>
            <span class="hero-badge-item">🏷️ Great Prices</span>
          </div>
        </div>
      </section>

      <!-- Yellow Feature Pill Bar 1 -->
      <section class="section-container-pad">
        <div class="yellow-bar">
          <button type="button" class="yellow-bar-cell" data-action="scroll-best-sellers">
            <img src="./assets/extracted/icon-veggie.png" alt="" />
            <span class="font-serif-display">Veggie Goodness</span>
          </button>
          <button type="button" class="yellow-bar-cell" data-action="scroll-best-sellers">
            <img src="./assets/extracted/icon-fruit.png" alt="" />
            <span class="font-serif-display">Fruity Freshness</span>
          </button>
          <button type="button" class="yellow-bar-cell" data-action="open-healthy">
            <span class="font-serif-display">Wholesome Picks</span>
          </button>
        </div>
      </section>

      <!-- BEST SELLERS -->
      <section id="best-sellers" class="best-sellers-section">
        <div class="best-sellers-inner">
          <div class="ornament-title-row">
            <img src="./assets/extracted/ornament-left.png" alt="" class="ornament-img" />
            <h2 class="ornament-heading font-serif-display">BEST SELLERS</h2>
            <img src="./assets/extracted/ornament-right.png" alt="" class="ornament-img" />
          </div>

          ${
            state.searchQuery.trim()
              ? `<div style="margin-top:12px;text-align:center;font-size:13.5px;color:var(--text-muted);">
                  Showing results for <strong>"${escapeHtml(state.searchQuery)}"</strong>
                  <button type="button" data-action="clear-search" style="background:none;border:none;font-weight:800;text-decoration:underline;color:var(--green-dark);margin-left:6px;">Clear</button>
                </div>`
              : ''
          }

          <div class="best-sellers-grid">
            ${filteredProducts
              .map((p) => {
                const qVal = getQtyValue(p.id);
                return `
                <article class="best-seller-card">
                  <div class="best-seller-img-box">
                    <img src="${safeImageUrl(p.image)}" alt="${escapeHtml(p.displayLabel)}" />
                  </div>
                  <h3 class="product-card-name">${escapeHtml(p.displayLabel)}</h3>
                  <div class="product-price-row">
                    <span style="font-weight:900;font-size:16px;">₱</span>
                    <span style="font-weight:700;font-size:15px;">${formatPeso(p.price)}</span>
                  </div>
                  <div class="qty-row">
                    <button type="button" class="qty-circle-btn" data-action="qty-adj" data-id="${escapeHtml(p.id)}" data-delta="-1" aria-label="Decrease quantity">−</button>
                    <input type="text" inputmode="numeric" class="qty-box-input" data-qty-input="${escapeHtml(p.id)}" value="${qVal}" aria-label="${escapeHtml(p.displayLabel)} quantity" />
                    <button type="button" class="qty-circle-btn" data-action="qty-adj" data-id="${escapeHtml(p.id)}" data-delta="1" aria-label="Increase quantity">+</button>
                  </div>
                  <button type="button" class="add-to-cart-btn" data-action="add-product" data-id="${escapeHtml(p.id)}">
                    ${state.justAddedId === p.id ? 'Added ✓' : 'Add to Cart'}
                  </button>
                </article>`;
              })
              .join('')}
          </div>
        </div>
      </section>

      <!-- Promo Banners -->
      <section class="section-container-pad" style="margin-top:34px;">
        <div class="promo-grid">
          <div class="promo-card">
            <img src="./assets/extracted/weekly-deals-bg.png" alt="Weekly Deals" />
            <div class="promo-card-overlay">
              <div class="promo-title font-serif-display promo-title-light">WEEKLY DEALS</div>
              <p class="promo-subtitle font-serif-display promo-subtitle-light">
                Save big on fresh<br />farm produce!
              </p>
              <button type="button" class="promo-btn" data-action="open-deals">SHOP NOW</button>
            </div>
          </div>
          <div class="promo-card">
            <img src="./assets/extracted/healthy-picks-bg.png" alt="Healthy Picks" />
            <div class="promo-card-overlay">
              <div class="promo-title font-serif-display promo-title-dark">HEALTHY PICKS</div>
              <p class="promo-subtitle font-serif-display promo-subtitle-dark">
                Good for you,<br />Good for life
              </p>
              <button type="button" class="promo-btn" data-action="open-healthy">EXPLORE NOW</button>
            </div>
          </div>
        </div>
      </section>

      <!-- Let's Get Cooking Section -->
      <section class="section-container-pad" style="margin-top:34px;">
        <div class="cooking-box">
          <div class="cooking-intro">
            <h2 class="font-serif-display" style="margin:0;font-size:28px;color:var(--green-dark);line-height:1.1;">Let&apos;s Get Cooking!</h2>
            <p style="margin:8px 0 0;font-size:14px;color:var(--text-body);line-height:1.45;">
              Tap any Filipino dish below to view ingredients and add fresh produce straight to your basket.
            </p>
            <button type="button" class="view-recipes-btn" data-action="nav-recipes">View All Recipes →</button>
          </div>
          <div class="cooking-recipes-grid">
            ${RECIPES.slice(0, 4)
              .map(
                (r) => `
                <button type="button" class="cooking-recipe-btn" data-action="open-recipe-id" data-id="${escapeHtml(r.id)}">
                  <img src="${safeImageUrl(r.image)}" alt="${escapeHtml(r.name)}" />
                  <span style="margin-top:8px;font-size:14px;font-weight:800;color:var(--green-dark);">${escapeHtml(r.name)}</span>
                </button>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- Trust Bar -->
      <section class="section-container-pad" style="margin-top:30px;">
        <div class="yellow-bar">
          <button type="button" class="yellow-bar-cell" data-action="open-shipping">
            <span class="font-serif-display">🚚 Luzon Farm Delivery</span>
          </button>
          <button type="button" class="yellow-bar-cell" data-action="open-reviews">
            <span class="font-serif-display">⭐ Verified Shopper Reviews</span>
          </button>
          <button type="button" class="yellow-bar-cell" data-action="open-about">
            <span class="font-serif-display">🌱 Direct Farmer Support</span>
          </button>
        </div>
      </section>

      <!-- Newsletter Bar -->
      <section class="newsletter-bar">
        <div class="newsletter-inner">
          <img src="./assets/extracted/stay-updated-leaf.png" alt="" class="newsletter-leaf" />
          <div style="color:#fff;">
            <div class="font-serif-display" style="font-size:22px;font-weight:700;">Fresh Harvest Updates &amp; Deals</div>
            <div style="font-size:13px;opacity:0.9;">
              ${state.subscribed ? 'Thank you for subscribing to Pitasan updates!' : 'Get notified when morning farm harvests arrive in your area.'}
            </div>
          </div>
          <form class="newsletter-form" data-form="newsletter">
            <input type="email" required class="newsletter-input" data-input="newsletter-email" placeholder="Email address..." aria-label="Email address" />
            <button type="submit" class="newsletter-submit">SIGN UP</button>
          </form>
        </div>
      </section>
    </div>
  `;
}

function renderShopPage() {
  const { mergedCatalog, shopLocationKey, shopCategory, shopSortBy, searchQuery, addresses } = state;
  const q = searchQuery.trim().toLowerCase();

  let pool = [];
  if (shopCategory === 'vegetables') pool = mergedCatalog.allVegetables;
  else if (shopCategory === 'fruits') pool = mergedCatalog.allFruits;
  else pool = [...mergedCatalog.weeklyDeals, ...mergedCatalog.allActiveProducts];

  // Location popularity ranking
  const vegList = mergedCatalog.locationVegetableLists[shopLocationKey]?.vegetables || [];
  const fruitList = mergedCatalog.locationFruitLists[shopLocationKey]?.fruits || [];
  const rankList = [...vegList, ...fruitList].map((n) => n.toLowerCase());

  let items = pool.filter((item) => {
    if (!q) return true;
    return (
      String(item.name || '').toLowerCase().includes(q) ||
      String(item.displayLabel || '').toLowerCase().includes(q) ||
      String(item.description || '').toLowerCase().includes(q)
    );
  });

  if (shopSortBy === 'cheapest') {
    items = [...items].sort((a, b) => Number(a.price) - Number(b.price));
  } else {
    items = [...items].sort((a, b) => {
      const ia = rankList.indexOf(String(a.name).toLowerCase());
      const ib = rankList.indexOf(String(b.name).toLowerCase());
      const ra = ia >= 0 ? ia : 999;
      const rb = ib >= 0 ? ib : 999;
      return ra - rb;
    });
  }

  const activeLocObj = LOCATION_OPTIONS.find((l) => l.key === shopLocationKey) || LOCATION_OPTIONS[0];

  const deliverDropdownHtml = state.shopDeliverOpen
    ? `
    <div class="deliver-dropdown">
      <div style="padding:8px 14px;font-size:11px;font-weight:800;text-transform:uppercase;color:var(--text-muted);border-bottom:1px solid #eef5ea;">
        Browse Produce Popular In
      </div>
      ${LOCATION_OPTIONS.map(
        (loc) => `
        <button type="button" style="width:100%;text-align:left;padding:9px 14px;border:none;background:${loc.key === shopLocationKey ? '#eaf8e3' : '#fff'};font-weight:${loc.key === shopLocationKey ? '800' : '600'};font-size:13px;color:var(--green-dark);" data-action="shop-select-loc" data-value="${loc.key}">
          ${loc.key === shopLocationKey ? '✓ ' : ''}${escapeHtml(loc.label)}
        </button>`
      ).join('')}
      ${
        addresses.length > 0
          ? `<div style="padding:8px 14px;font-size:11px;font-weight:800;text-transform:uppercase;color:var(--text-muted);border-top:1px solid #eef5ea;border-bottom:1px solid #eef5ea;">
              Your Saved Addresses
            </div>
            ${addresses
              .map(
                (a) => `
                <button type="button" style="width:100%;text-align:left;padding:8px 14px;border:none;background:#fff;font-size:12.5px;color:var(--green-dark);" data-action="shop-select-saved-addr" data-area="${escapeHtml(a.areaKey)}">
                  📍 <strong>${escapeHtml(a.label)}</strong> — ${escapeHtml(getDeliveryAreaConfig(a.areaKey).name)}
                </button>`
              )
              .join('')}`
          : ''
      }
      <div style="padding:8px 14px;border-top:1px solid #eef5ea;">
        <button type="button" class="btn-outline btn-sm" style="width:100%;" data-action="shop-open-add-addr">+ Save Delivery Address</button>
      </div>
    </div>`
    : '';

  return `
    <section class="shop-page">
      <!-- Mobile Shop -->
      <div class="shop-mobile-wrap">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <h1 class="shop-title">Fresh Shop</h1>
          <div class="deliver-wrap">
            <button type="button" class="btn-outline btn-sm" data-action="shop-toggle-deliver">📍 ${escapeHtml(activeLocObj.label)} ▾</button>
            ${state.shopDeliverOpen ? deliverDropdownHtml : ''}
          </div>
        </div>

        <div class="filter-pill-row" style="margin-top:12px;">
          ${[
            ['vegetables', 'Vegetables'],
            ['fruits', 'Fruits'],
            ['other', 'All & Bundles'],
          ]
            .map(
              ([k, lbl]) => `<button type="button" class="filter-pill-btn ${shopCategory === k ? 'active' : ''}" data-action="shop-cat" data-value="${k}">${lbl}</button>`
            )
            .join('')}
          <button type="button" class="filter-pill-btn ${shopSortBy === 'popular' ? 'active' : ''}" data-action="shop-sort" data-value="popular">Most Popular</button>
          <button type="button" class="filter-pill-btn ${shopSortBy === 'cheapest' ? 'active' : ''}" data-action="shop-sort" data-value="cheapest">Cheapest</button>
        </div>

        <div class="mobile-grid-3" style="margin-top:14px;">
          ${items
            .map(
              (item) => `
              <article class="shop-mobile-card">
                <div style="height:64px;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                  <img src="${safeImageUrl(item.image)}" alt="${escapeHtml(item.displayLabel || item.name)}" style="max-height:60px;object-fit:contain;" />
                </div>
                <div style="font-size:11.5px;font-weight:800;color:#111;text-align:center;">${escapeHtml(item.displayLabel || item.name)}</div>
                <div style="font-size:11.5px;font-weight:800;color:#111;">₱${formatPeso(item.price)}</div>
                <button type="button" class="add-to-cart-btn" style="height:24px;font-size:10px;" data-action="add-shop-item" data-id="${escapeHtml(item.id)}">
                  ${state.justAddedId === item.id ? 'Added ✓' : 'Add'}
                </button>
              </article>`
            )
            .join('')}
        </div>
      </div>

      <!-- Desktop Shop -->
      <div class="shop-desktop-wrap">
        <h1 class="shop-title">Fresh from our farmers</h1>
        <div class="shop-controls-row">
          <div class="sort-pill-desktop">
            <button type="button" class="sort-radio-btn" data-action="shop-sort" data-value="popular">
              <span class="sort-radio-circle ${shopSortBy === 'popular' ? 'active' : ''}">
                ${shopSortBy === 'popular' ? `<span class="sort-radio-dot"></span>` : ''}
              </span>
              <span>Most Popular</span>
            </button>
            <button type="button" class="sort-radio-btn" data-action="shop-sort" data-value="cheapest">
              <span class="sort-radio-circle ${shopSortBy === 'cheapest' ? 'active' : ''}">
                ${shopSortBy === 'cheapest' ? `<span class="sort-radio-dot"></span>` : ''}
              </span>
              <span>Cheapest</span>
            </button>
          </div>

          <div class="deliver-wrap">
            <button type="button" class="deliver-btn-desktop" data-action="shop-toggle-deliver">
              <div>
                <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:var(--text-muted);">Deliver to</div>
                <div style="font-size:15px;font-weight:800;color:var(--green-dark);">${escapeHtml(activeLocObj.label)}</div>
              </div>
              <span style="font-size:18px;">▾</span>
            </button>
            ${deliverDropdownHtml}
          </div>
        </div>

        <div class="shop-layout-cols">
          <aside class="shop-categories-col">
            <div style="font-size:28px;font-weight:900;color:var(--green-dark);">Categories</div>
            <ul class="shop-cat-list">
              ${[
                ['vegetables', 'Vegetables'],
                ['fruits', 'Fruits'],
                ['other', 'All & Bundles'],
              ]
                .map(
                  ([k, lbl]) => `
                  <li>
                    <button type="button" class="shop-cat-btn ${shopCategory === k ? 'active' : ''}" data-action="shop-cat" data-value="${k}">${lbl}</button>
                  </li>`
                )
                .join('')}
            </ul>
          </aside>

          <div style="flex:1;min-width:0;">
            ${
              items.length === 0
                ? `<div class="surface-card" style="text-align:center;padding:32px;">No produce items matched "${escapeHtml(searchQuery)}".</div>`
                : `<div class="shop-cards-grid">
                    ${items
                      .map((item) => {
                        const qVal = getQtyValue(item.id) || 1;
                        return `
                        <article class="shop-pill-card">
                          <div class="shop-pill-card-img">
                            <img src="${safeImageUrl(item.image)}" alt="${escapeHtml(item.displayLabel || item.name)}" />
                          </div>
                          <h3 style="margin:6px 0 0;font-size:14px;font-weight:800;color:#111;text-align:center;">${escapeHtml(item.displayLabel || item.name)}</h3>
                          <div style="font-size:13.5px;font-weight:800;color:#111;margin-top:2px;">₱${formatPeso(item.price)} <span style="font-size:11px;font-weight:600;color:#444;">${escapeHtml(item.unit || '')}</span></div>
                          <div class="qty-row" style="margin-top:8px;">
                            <button type="button" class="qty-circle-btn" data-action="qty-adj" data-id="${escapeHtml(item.id)}" data-delta="-1">−</button>
                            <span style="font-size:13px;font-weight:800;min-width:18px;text-align:center;">${getQtyValue(item.id)}</span>
                            <button type="button" class="qty-circle-btn" data-action="qty-adj" data-id="${escapeHtml(item.id)}" data-delta="1">+</button>
                          </div>
                          <button type="button" class="add-to-cart-btn" style="margin-top:10px;width:138px;" data-action="add-shop-item" data-id="${escapeHtml(item.id)}" data-default-qty="${qVal}">
                            ${state.justAddedId === item.id ? 'Added ✓' : 'Add to Cart'}
                          </button>
                        </article>`;
                      })
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderRecipesPage() {
  const communityCards = (state.approvedRecipes || []).map((r) => ({
    id: r.recipeId,
    name: r.name,
    category: r.category,
    image: r.image || DISH_IMAGE_PRESETS[0].url,
    cookingTime: r.cookingTime,
    servings: r.servings,
    ingredients: r.ingredients,
    steps: r.steps,
    isCommunitySubmitted: true,
  }));
  const all = [...ALL_RECIPES_CATALOG, ...communityCards];
  const q = state.searchQuery.trim().toLowerCase();
  const visible = all.filter((r) => {
    if (q) {
      return (
        r.name.toLowerCase().includes(q) ||
        (r.ingredients || []).some((i) => i.toLowerCase().includes(q)) ||
        (r.steps || []).some((s) => s.toLowerCase().includes(q))
      );
    }
    return r.category === state.recipeCategory;
  });

  const share = state.shareRecipeModal;

  return `
    <section class="recipes-page">
      <div class="recipes-inner">
        <h1 class="shop-title">What’s cooking today?</h1>

        <div style="margin-top:22px;">
          <div class="recipes-cat-bar">
            ${RECIPE_CATEGORIES.map((cat) => {
              const sel = state.recipeCategory === cat.key;
              return `
              <button type="button" class="sort-radio-btn" data-action="recipe-cat" data-value="${cat.key}">
                <span class="sort-radio-circle ${sel ? 'active' : ''}">
                  ${sel ? `<span class="sort-radio-dot"></span>` : ''}
                </span>
                <span>${escapeHtml(cat.label)}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        ${state.shareSuccessMsg ? `<div class="alert-success" style="margin-top:16px;">${escapeHtml(state.shareSuccessMsg)}</div>` : ''}

        <div class="recipes-grid">
          ${visible
            .map(
              (r) => `
              <article class="recipe-pill-card">
                <div style="width:190px;height:175px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:18px;">
                  <img src="${safeImageUrl(r.image, DISH_IMAGE_PRESETS[0].url)}" alt="${escapeHtml(r.name)}" style="width:100%;height:100%;object-fit:cover;" />
                </div>
                <h2 style="margin:10px 0 4px;font-size:21px;font-weight:800;text-align:center;color:#111;">${escapeHtml(r.name)}</h2>
                <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">${escapeHtml(r.cookingTime)} • ${escapeHtml(r.servings)}</div>
                <button type="button" class="btn-primary" style="width:168px;" data-action="open-recipe-id" data-id="${escapeHtml(r.id)}">View Recipe</button>
              </article>`
            )
            .join('')}
        </div>

        <!-- Share Recipe CTA -->
        <div class="share-recipe-banner">
          <h2 class="font-serif-display" style="margin:0;font-size:26px;color:var(--green-dark);">Share Your Family Recipe with Pitasan!</h2>
          <p style="margin:8px 0 0;font-size:14px;color:var(--text-body);">
            Got a favorite Lutong Bahay dish? Submit your recipe for admin approval and inspire fellow home cooks.
          </p>
          <button type="button" class="share-recipe-cta" data-action="open-share-recipe">+ Share Your Recipe</button>
        </div>

        <!-- My Submitted Recipes Status -->
        ${
          state.user && state.myRecipes.length > 0
            ? `
            <div class="surface-card" style="margin-top:28px;">
              <h3 class="font-serif-display" style="margin:0 0 12px;color:var(--green-dark);">My Submitted Recipes</h3>
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${state.myRecipes
                  .map(
                    (rec) => `
                    <div class="mint-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                      <div>
                        <strong style="color:var(--green-dark);">${escapeHtml(rec.name)}</strong>
                        <span class="pill-badge ${escapeHtml(rec.status)}" style="margin-left:6px;">${escapeHtml(rec.status)}</span>
                        ${rec.adminNote ? `<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Admin Note: ${escapeHtml(rec.adminNote)}</div>` : ''}
                      </div>
                      <button type="button" class="btn-danger-outline" data-action="delete-own-recipe" data-id="${escapeHtml(rec.recipeId)}">Delete</button>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`
            : ''
        }
      </div>

      ${
        share.open
          ? `
          <div class="modal-backdrop" data-backdrop="share-recipe">
            <div class="modal-card" role="dialog" aria-modal="true" aria-label="Share Your Recipe">
              <div class="modal-dark-header">
                <h3 class="font-serif-display" style="margin:0;font-size:20px;">Share Your Recipe</h3>
                <button type="button" class="modal-close-btn" data-action="close-share-recipe" aria-label="Close">✕</button>
              </div>
              <form class="modal-body" data-form="share-recipe">
                <div>
                  <label class="field-label">Dish Name *</label>
                  <input type="text" required class="pitasan-input" data-share-field="name" value="${escapeHtml(share.name)}" placeholder="e.g., Ginisang Ampalaya" />
                </div>
                <div class="grid-2">
                  <div>
                    <label class="field-label">Category</label>
                    <select class="pitasan-select" data-share-field="category">
                      ${RECIPE_CATEGORIES.map(
                        (c) => `<option value="${c.key}" ${share.category === c.key ? 'selected' : ''}>${escapeHtml(c.label)}</option>`
                      ).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="field-label">Cooking Time</label>
                    <input type="text" class="pitasan-input" data-share-field="cookingTime" value="${escapeHtml(share.cookingTime)}" />
                  </div>
                </div>
                <div class="grid-2">
                  <div>
                    <label class="field-label">Servings</label>
                    <input type="text" class="pitasan-input" data-share-field="servings" value="${escapeHtml(share.servings)}" />
                  </div>
                  <div>
                    <label class="field-label">Dish Photo Preset</label>
                    <select class="pitasan-select" data-share-field="image">
                      ${DISH_IMAGE_PRESETS.map(
                        (p) => `<option value="${escapeHtml(p.url)}" ${share.image === p.url ? 'selected' : ''}>${escapeHtml(p.label)}</option>`
                      ).join('')}
                    </select>
                  </div>
                </div>
                <div>
                  <label class="btn-outline btn-sm" style="width:fit-content;cursor:pointer;">
                    <span>${share.processing ? 'Compressing photo...' : '⬆ Or Upload Dish Photo'}</span>
                    <input type="file" accept="image/*" style="display:none;" data-file-upload="share-recipe" />
                  </label>
                </div>
                <div>
                  <label class="field-label">Ingredients (one per line) *</label>
                  <textarea rows="4" required class="pitasan-textarea" data-share-field="ingredientsText" placeholder="1 bundle Kangkong&#10;3 cloves Bawang">${escapeHtml(share.ingredientsText)}</textarea>
                </div>
                <div>
                  <label class="field-label">Cooking Steps (one per line) *</label>
                  <textarea rows="4" required class="pitasan-textarea" data-share-field="stepsText" placeholder="Sauté bawang and sibuyas.&#10;Add kangkong and soy sauce.">${escapeHtml(share.stepsText)}</textarea>
                </div>
                ${share.error ? `<div class="alert-error">${escapeHtml(share.error)}</div>` : ''}
                <div style="display:flex;justify-content:flex-end;gap:8px;">
                  <button type="button" class="btn-outline btn-sm" data-action="close-share-recipe">Cancel</button>
                  <button type="submit" class="btn-primary btn-sm" ${share.submitting || share.processing ? 'disabled' : ''}>
                    ${share.submitting ? 'Submitting...' : 'Submit for Approval'}
                  </button>
                </div>
              </form>
            </div>
          </div>`
          : ''
      }
    </section>
  `;
}

function renderFooter() {
  return `
    <footer id="footer" class="site-footer">
      <div class="footer-inner">
        <img src="./assets/extracted/footer-leaf.png" alt="" class="footer-leaf" />
        <img src="./assets/extracted/logo-header.png" alt="Pitasan" class="footer-logo" />
        <div class="footer-col">
          <h3 class="font-serif-display">Information</h3>
          <ul>
            <li><button type="button" data-action="open-about">About Us</button></li>
            <li><button type="button" data-action="open-faq">FAQs</button></li>
            <li><button type="button" data-action="open-shipping">Shipping &amp; Delivery</button></li>
            <li><button type="button" data-action="open-reviews">Customer Reviews</button></li>
            <li><button type="button" data-action="open-privacy">Privacy Policy</button></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3 class="font-serif-display">Shop</h3>
          <ul>
            <li><button type="button" data-action="nav-shop">Fresh Produce</button></li>
            <li><button type="button" data-action="nav-recipes">Lutong Bahay Recipes</button></li>
            <li><button type="button" data-action="open-deals">Weekly Deals</button></li>
            <li><button type="button" data-action="open-healthy">Healthy Picks</button></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3 class="font-serif-display">Contact &amp; Admin</h3>
          <ul>
            <li><span class="tabular-nums">📞 099****8434</span></li>
            <li><a href="https://www.facebook.com/share/19pPY24vyf/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer">Facebook Page ↗</a></li>
            <li><button type="button" data-action="open-admin">Admin Portal</button></li>
          </ul>
        </div>
      </div>
      <div class="footer-strip"></div>
    </footer>
  `;
}

function render() {
  if (!rootEl) return;

  // Preserve active input focus & caret across full re-renders
  const active = document.activeElement;
  let focusInfo = null;
  if (active && rootEl.contains(active) && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
    const attrs = ['data-input', 'data-admin-field', 'data-editor-field', 'data-login-field', 'data-addr-field', 'data-rev-field', 'data-share-field', 'data-recipe-note', 'data-qty-input'];
    for (const a of attrs) {
      if (active.hasAttribute(a)) {
        focusInfo = {
          attr: a,
          val: active.getAttribute(a),
          start: active.selectionStart,
          end: active.selectionEnd,
        };
        break;
      }
    }
  }

  if (state.page === 'admin') {
    document.body.classList.remove('is-mint-subpage');
    rootEl.innerHTML =
      renderAdminPortal(state) +
      (state.toastMessage ? `<div class="toast-banner">${escapeHtml(state.toastMessage)}</div>` : '');
  } else {
    const isMintSubpage = state.page === 'shop' || state.page === 'recipes';
    document.body.classList.toggle('is-mint-subpage', isMintSubpage);

    const totalCartItems = state.cart.reduce((s, it) => s + Number(it.quantity || 0), 0);
    const unreadNotifs = state.notifications.filter((n) => !n.isRead).length;
    const bellBadgeCount = state.notifications.length > 0 ? unreadNotifs : state.orders.length;

    const q = state.searchQuery.trim().toLowerCase();
    const filteredProducts = q
      ? state.mergedCatalog.bestSellers.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.displayLabel.toLowerCase().includes(q) ||
            String(p.description || '').toLowerCase().includes(q)
        )
      : state.mergedCatalog.bestSellers;

    let mainHtml = '';
    if (state.page === 'shop') mainHtml = renderShopPage();
    else if (state.page === 'recipes') mainHtml = renderRecipesPage();
    else mainHtml = renderMobileHome(filteredProducts) + renderDesktopHome(filteredProducts);

    rootEl.innerHTML = `
      <div id="top" class="app-shell ${isMintSubpage ? 'mint-page' : ''}">
        ${
          state.user && state.user.accountStatus === 'suspended'
            ? `<div class="suspended-banner">Your viewer account is currently suspended. Browsing remains available, while checkout and reviews are paused.</div>`
            : ''
        }
        ${renderHeader(isMintSubpage, totalCartItems, bellBadgeCount)}
        <main class="main-content">${mainHtml}</main>
        ${renderFooter()}
        ${renderAllModals(state)}
        ${state.toastMessage ? `<div class="toast-banner">${escapeHtml(state.toastMessage)}</div>` : ''}
      </div>
    `;
  }

  if (focusInfo) {
    const target = rootEl.querySelector(`[${focusInfo.attr}="${CSS.escape(focusInfo.val)}"]`);
    if (target) {
      target.focus({ preventScroll: true });
      if (typeof focusInfo.start === 'number' && typeof target.setSelectionRange === 'function') {
        try {
          target.setSelectionRange(focusInfo.start, focusInfo.end);
        } catch {
          // ignore input types without selection range (e.g. number/email)
        }
      }
    }
  }
}

// Event Delegation
rootEl.addEventListener('click', (e) => {
  const backdrop = e.target.closest('[data-backdrop]');
  if (backdrop && e.target === backdrop) {
    const type = backdrop.dataset.backdrop;
    if (type === 'cart') actions.closeCart();
    else if (type === 'login') actions.closeLogin();
    else if (type === 'modal') {
      state.modal = null;
      render();
    } else if (type === 'reviews') {
      state.isReviewsOpen = false;
      render();
    } else if (type === 'faq') {
      state.isFaqOpen = false;
      render();
    } else if (type === 'shipping') {
      state.isShippingOpen = false;
      render();
    } else if (type === 'about') {
      state.isAboutOpen = false;
      render();
    } else if (type === 'privacy') {
      state.isPrivacyOpen = false;
      render();
    } else if (type === 'share-recipe') {
      state.shareRecipeModal.open = false;
      render();
    } else if (type === 'admin-editor') {
      state.admin.editor = null;
      render();
    }
    return;
  }

  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (handleModalClick(action, el, state, actions)) return;
  if (handleAdminClick(action, el, state, actions)) return;

  switch (action) {
    case 'nav-home':
      e.preventDefault();
      actions.goHome();
      break;
    case 'nav-shop':
      actions.openShop();
      break;
    case 'nav-recipes':
      actions.openRecipes();
      break;
    case 'open-admin':
      actions.openAdmin();
      break;
    case 'open-account':
      requireAuth('access your account', () => {
        state.modalUI.phoneInput = state.phoneNumber || '';
        state.modalUI.phoneError = null;
        state.modalUI.phoneSuccess = null;
        state.modal = { type: 'account' };
        render();
      });
      break;
    case 'open-cart':
      requireAuth('open your shopping basket', () => {
        state.cartUI.contactPhone = state.phoneNumber || '';
        state.cartUI.error = null;
        state.cartUI.checkedOut = false;
        state.cartUI.confirmCancel = false;
        state.isCartOpen = true;
        render();
      });
      break;
    case 'open-notifications':
      requireAuth('view harvest alerts', () => {
        state.modal = { type: 'notifications' };
        render();
      });
      break;
    case 'open-deals':
      requireAuth('shop weekly deals', () => {
        state.modal = { type: 'deals' };
        render();
      });
      break;
    case 'open-healthy':
      requireAuth('explore healthy picks', () => {
        state.modal = { type: 'healthy' };
        render();
      });
      break;
    case 'open-contact':
      state.modal = {
        type: 'info',
        title: 'Contact Us',
        body: 'Questions about your harvest order or delivery? Call or text our farmer-partner hotline, or message us on Facebook anytime.',
      };
      render();
      break;
    case 'scroll-contact': {
      const scrollFoot = () => {
        const ft = document.getElementById('footer');
        if (ft) ft.scrollIntoView({ behavior: 'smooth' });
      };
      if (state.page !== 'home') {
        state.page = 'home';
        render();
        setTimeout(scrollFoot, 40);
      } else {
        scrollFoot();
      }
      break;
    }
    case 'scroll-best-sellers': {
      const bs = document.getElementById('best-sellers');
      if (bs) bs.scrollIntoView({ behavior: 'smooth' });
      break;
    }
    case 'open-faq':
      state.isFaqOpen = true;
      render();
      break;
    case 'open-shipping':
      state.isShippingOpen = true;
      render();
      break;
    case 'open-about':
      state.isAboutOpen = true;
      render();
      break;
    case 'open-privacy':
      state.isPrivacyOpen = true;
      render();
      break;
    case 'open-reviews':
      state.isReviewsOpen = true;
      render();
      break;
    case 'clear-search':
      state.searchQuery = '';
      render();
      break;
    case 'qty-adj':
      actions.adjustQty(el.dataset.id, Number(el.dataset.delta || 0));
      break;
    case 'add-product': {
      const p = state.mergedCatalog.bestSellers.find((x) => x.id === el.dataset.id);
      if (p) actions.addToCart(p);
      break;
    }
    case 'add-shop-item': {
      const p =
        state.mergedCatalog.allActiveProducts.find((x) => x.id === el.dataset.id) ||
        state.mergedCatalog.bestSellers.find((x) => x.id === el.dataset.id);
      if (p) {
        const def = Number(el.dataset.defaultQty || 1);
        actions.addToCart(p, getQtyValue(p.id) || def);
      }
      break;
    }
    case 'mobile-hero-prev':
      state.mobileHeroSlide = (state.mobileHeroSlide + 2) % 3;
      render();
      break;
    case 'mobile-hero-next':
      state.mobileHeroSlide = (state.mobileHeroSlide + 1) % 3;
      render();
      break;
    case 'mobile-hero-dot':
      state.mobileHeroSlide = Number(el.dataset.idx || 0);
      render();
      break;
    case 'mobile-best-prev': {
      const len = Math.max(1, state.mergedCatalog.bestSellers.length);
      state.mobileBestOffset = (state.mobileBestOffset + len - 1) % len;
      render();
      break;
    }
    case 'mobile-best-next': {
      const len = Math.max(1, state.mergedCatalog.bestSellers.length);
      state.mobileBestOffset = (state.mobileBestOffset + 1) % len;
      render();
      break;
    }
    case 'mobile-recipe-prev':
      state.mobileRecipeOffset = (state.mobileRecipeOffset + RECIPES.length - 1) % RECIPES.length;
      render();
      break;
    case 'mobile-recipe-next':
      state.mobileRecipeOffset = (state.mobileRecipeOffset + 1) % RECIPES.length;
      render();
      break;
    case 'shop-cat':
      state.shopCategory = el.dataset.value || 'vegetables';
      render();
      break;
    case 'shop-sort':
      state.shopSortBy = el.dataset.value === 'cheapest' ? 'cheapest' : 'popular';
      render();
      break;
    case 'shop-toggle-deliver':
      state.shopDeliverOpen = !state.shopDeliverOpen;
      render();
      break;
    case 'shop-select-loc':
      state.shopLocationKey = el.dataset.value || 'victoria-tarlac';
      state.shopDeliverOpen = false;
      render();
      break;
    case 'shop-select-saved-addr':
      state.shopLocationKey = el.dataset.area || 'victoria-tarlac';
      state.shopDeliverOpen = false;
      render();
      break;
    case 'shop-open-add-addr':
      state.shopDeliverOpen = false;
      requireAuth('add a delivery address to your profile', () => {
        state.modalUI.accountTab = 'addresses';
        state.modalUI.showAddressForm = true;
        state.modal = { type: 'account' };
        render();
      });
      break;
    case 'recipe-cat':
      state.recipeCategory = el.dataset.value || 'quick-and-easy';
      render();
      break;
    case 'open-share-recipe':
      requireAuth('submit a recipe for admin approval', () => {
        state.shareRecipeModal.open = true;
        state.shareRecipeModal.error = null;
        render();
      });
      break;
    case 'close-share-recipe':
      state.shareRecipeModal.open = false;
      render();
      break;
    case 'delete-own-recipe':
      actions.deleteOwnRecipe(el.dataset.id);
      break;
    default:
      break;
  }
});

rootEl.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.input === 'search') {
    state.searchQuery = t.value;
    const loc = resolveLocationKey(t.value);
    if (loc && state.page === 'shop') {
      state.shopLocationKey = loc;
    }
    render();
    return;
  }
  if (t.dataset.input === 'cart-phone') {
    state.cartUI.contactPhone = t.value;
    state.cartUI.error = null;
    return;
  }
  if (t.dataset.input === 'account-phone') {
    state.modalUI.phoneInput = t.value;
    state.modalUI.phoneError = null;
    return;
  }
  if (t.dataset.qtyInput) {
    const clean = t.value.replace(/[^0-9]/g, '');
    state.quantities[t.dataset.qtyInput] = clean.length > 1 ? String(parseInt(clean, 10)) : clean;
    return;
  }
  if (t.dataset.loginField) {
    state.loginPrompt[t.dataset.loginField] = t.value;
    return;
  }
  if (t.dataset.addrField) {
    handleAddressFieldInput(t.dataset.addrField, t.value, state);
    return;
  }
  if (t.dataset.revField) {
    state.reviewsUI[t.dataset.revField] = t.value;
    return;
  }
  if (t.dataset.shareField) {
    state.shareRecipeModal[t.dataset.shareField] = t.value;
    return;
  }
  if (t.dataset.recipeNote) {
    state.admin.recipeNotes[t.dataset.recipeNote] = t.value;
    return;
  }
  if (t.dataset.adminField) {
    state.admin[t.dataset.adminField] = t.value;
    if (
      t.dataset.adminField === 'orderSearch' ||
      t.dataset.adminField === 'reviewSearch' ||
      t.dataset.adminField === 'recipeSearch' ||
      t.dataset.adminField === 'productSearch' ||
      t.dataset.adminField === 'accountSearch'
    ) {
      render();
    }
    return;
  }
  if (t.dataset.editorField && state.admin.editor) {
    state.admin.editor[t.dataset.editorField] = t.value;
    return;
  }
});

rootEl.addEventListener('change', async (e) => {
  const t = e.target;
  if (t.dataset.action === 'admin-editor-preset' && state.admin.editor && t.value) {
    state.admin.editor.image = t.value;
    render();
    return;
  }
  if (t.dataset.action === 'admin-hero-preset' && t.value) {
    state.admin.heroImage = t.value;
    render();
    return;
  }
  if (t.dataset.adminField === 'reviewAreaFilter') {
    state.admin.reviewAreaFilter = t.value;
    render();
    return;
  }
  if (t.dataset.fileUpload) {
    const file = t.files && t.files[0];
    if (!file) return;
    if (t.dataset.fileUpload === 'share-recipe') {
      state.shareRecipeModal.processing = true;
      render();
      try {
        state.shareRecipeModal.image = await compressImageToDataUrl(file);
      } catch (err) {
        state.shareRecipeModal.error = err.message;
      } finally {
        state.shareRecipeModal.processing = false;
        render();
      }
    } else if (t.dataset.fileUpload === 'admin-product' && state.admin.editor) {
      state.admin.imageProcessing = true;
      render();
      try {
        state.admin.editor.image = await compressImageToDataUrl(file);
      } catch (err) {
        state.admin.editorError = err.message;
      } finally {
        state.admin.imageProcessing = false;
        render();
      }
    } else if (t.dataset.fileUpload === 'admin-hero') {
      state.admin.heroBusy = true;
      render();
      try {
        state.admin.heroImage = await compressImageToDataUrl(file);
      } catch (err) {
        state.admin.heroError = err.message;
      } finally {
        state.admin.heroBusy = false;
        render();
      }
    }
  }
});

rootEl.addEventListener('submit', async (e) => {
  const form = e.target;
  if (!form || !form.dataset || !form.dataset.form) return;
  e.preventDefault();

  const formType = form.dataset.form;

  if (formType === 'login-auth') {
    state.loginPrompt.loading = true;
    state.loginPrompt.error = null;
    render();
    try {
      const user = await api.authSubmit({
        mode: state.loginPrompt.mode || 'signin',
        name: state.loginPrompt.name,
        email: state.loginPrompt.email,
        password: state.loginPrompt.password,
      });
      await syncStateFromBackend();
      state.loginPrompt.open = false;
      const fn = state.pendingAction;
      state.pendingAction = null;
      if (fn) fn(user);
    } catch (err) {
      state.loginPrompt.error = err.message || 'Unable to sign in.';
    } finally {
      state.loginPrompt.loading = false;
      render();
    }
    return;
  }

  if (formType === 'account-phone') {
    state.modalUI.phoneSaving = true;
    state.modalUI.phoneError = null;
    state.modalUI.phoneSuccess = null;
    render();
    try {
      const clean = await api.savePhoneNumber(state.modalUI.phoneInput);
      await syncStateFromBackend();
      state.modalUI.phoneInput = clean;
      state.modalUI.phoneSuccess = 'Contact number saved for rider delivery updates.';
    } catch (err) {
      state.modalUI.phoneError = err.message;
    } finally {
      state.modalUI.phoneSaving = false;
      render();
    }
    return;
  }

  if (formType === 'address') {
    const d = state.addressFormDraft;
    d.saving = true;
    d.error = null;
    render();
    try {
      const newId = await api.saveAddress(d);
      await syncStateFromBackend();
      if (newId) state.cartUI.selectedAddressId = newId;
      state.cartUI.showAddAddress = false;
      state.modalUI.showAddressForm = false;
      d.streetAddress = '';
      d.barangay = '';
      d.landmark = '';
      showToast('Delivery address saved!');
    } catch (err) {
      d.error = err.message;
    } finally {
      d.saving = false;
      render();
    }
    return;
  }

  if (formType === 'write-review') {
    const r = state.reviewsUI;
    r.submitting = true;
    r.error = null;
    render();
    try {
      await api.submitReview({
        reviewerName: (state.user && state.user.displayName) || 'Pitasan Shopper',
        areaKey: r.areaKey,
        rating: r.rating,
        favoriteItem: r.favoriteItem,
        comment: r.comment,
      });
      await syncStateFromBackend();
      r.comment = '';
      r.favoriteItem = '';
      r.rating = 5;
      r.isWriting = false;
      r.success = 'Salamat! Your Pitasan review is now live.';
    } catch (err) {
      r.error = err.message;
    } finally {
      r.submitting = false;
      render();
    }
    return;
  }

  if (formType === 'share-recipe') {
    const sh = state.shareRecipeModal;
    const ingredients = sh.ingredientsText.split('\n').map((s) => s.trim()).filter(Boolean);
    const steps = sh.stepsText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (ingredients.length === 0 || steps.length === 0) {
      sh.error = 'Please enter at least one ingredient and one cooking step.';
      render();
      return;
    }
    sh.submitting = true;
    sh.error = null;
    render();
    try {
      const submittedName = sh.name.trim();
      await api.submitCommunityRecipe({
        name: submittedName,
        category: sh.category,
        cookingTime: sh.cookingTime,
        servings: sh.servings,
        image: sh.image,
        ingredients,
        steps,
      });
      await syncStateFromBackend();
      sh.open = false;
      sh.name = '';
      sh.ingredientsText = '';
      sh.stepsText = '';
      state.recipeCategory = sh.category;
      state.shareSuccessMsg = `"${submittedName}" has been submitted for admin approval!`;
    } catch (err) {
      sh.error = err.message;
    } finally {
      sh.submitting = false;
      render();
    }
    return;
  }

  if (formType === 'newsletter') {
    const emailInput = form.querySelector('[data-input="newsletter-email"]');
    const targetEmail = emailInput ? emailInput.value.trim() : '';
    if (!targetEmail) return;
    requireAuth('subscribe to deals and updates', async () => {
      await api.subscribeNewsletter(targetEmail);
      state.subscribed = true;
      if (emailInput) emailInput.value = '';
      render();
      setTimeout(() => {
        state.subscribed = false;
        render();
      }, 3500);
    });
    return;
  }

  if (formType === 'admin-login') {
    state.admin.loginBusy = true;
    state.admin.loginError = null;
    render();
    try {
      await api.adminSignIn({
        email: state.admin.loginEmail,
        password: state.admin.loginPassword,
      });
      await syncStateFromBackend();
      if (!state.isAdmin) {
        state.admin.loginError = `Signed in as ${state.user?.email || 'viewer'}. Admin privileges required.`;
      }
    } catch (err) {
      state.admin.loginError = err.message;
    } finally {
      state.admin.loginBusy = false;
      render();
    }
    return;
  }

  if (formType === 'admin-product-editor' && state.admin.editor) {
    const ed = state.admin.editor;
    state.admin.editorBusy = true;
    state.admin.editorError = null;
    render();
    try {
      await api.adminUpsertCatalogItem({
        itemId: ed.itemId,
        section: ed.section,
        name: ed.name.trim(),
        displayLabel: (ed.displayLabel || ed.name).trim(),
        price: Number(ed.price || 0),
        originalPrice: ed.originalPrice ? Number(ed.originalPrice) : undefined,
        badge: ed.badge ? ed.badge.trim() : undefined,
        unit: ed.unit.trim() || 'per pack',
        category: ed.category,
        description: ed.description.trim(),
        image: ed.image,
        locations: ed.locations,
        isCustom: ed.isCustom,
        isDeleted: ed.isDeleted,
      });
      await syncStateFromBackend();
      state.admin.editor = null;
      state.admin.feedback = `Saved "${ed.name}" to storefront catalog.`;
    } catch (err) {
      state.admin.editorError = err.message;
    } finally {
      state.admin.editorBusy = false;
      render();
    }
    return;
  }

  if (formType === 'admin-hero') {
    state.admin.heroBusy = true;
    state.admin.heroError = null;
    state.admin.heroSaved = null;
    render();
    try {
      await api.adminSaveHero({
        heroTitle: state.admin.heroTitle,
        heroSubtitle: state.admin.heroSubtitle,
        heroCtaLabel: state.admin.heroCtaLabel,
        heroImage: state.admin.heroImage,
      });
      await syncStateFromBackend();
      state.admin.heroSaved = 'Hero banner updated live on the storefront.';
    } catch (err) {
      state.admin.heroError = err.message;
    } finally {
      state.admin.heroBusy = false;
      render();
    }
  }
});

window.addEventListener('hashchange', () => {
  if (window.location.hash === '#admin') {
    state.page = 'admin';
    if (state.isAdmin) actions.loadAdminWorkspace(false);
    render();
  } else if (state.page === 'admin') {
    state.page = 'home';
    render();
  }
});

(async function bootstrap() {
  state.backendMode = await api.detectBackendMode();
  await syncStateFromBackend();

  try {
    const params = new URLSearchParams(window.location.search);
    const mayaStatus = params.get('maya_status');
    const mayaOrderId = params.get('order_id');
    if (mayaStatus && mayaOrderId) {
      const cleanUrl = `${window.location.pathname}${window.location.hash || ''}`;
      window.history.replaceState({}, document.title, cleanUrl);
      if (state.backendMode === 'php') {
        const verified = await api.verifyMayaSandboxReturn(mayaOrderId, mayaStatus);
        await syncStateFromBackend();
        const ord = state.orders.find((o) => o.id === mayaOrderId);
        if (ord) {
          state.cartUI.lastPlacedSummary = {
            orderId: ord.id,
            requestRef: ord.mayaRequestRef || '',
            subtotal: Number(ord.subtotal || 0),
            deliveryFee: Number(ord.deliveryFee || 0),
            total: Number(ord.totalAmount || 0),
            deliveryArea: ord.deliveryArea || '',
            distanceRange: ord.distanceRange || '',
            paymentMethod: ord.paymentMethod || 'Maya Sandbox',
            paymentStatus: verified?.paymentStatus || ord.paymentStatus || 'pending_payment',
            channel: verified?.channel || ord.mayaPaymentChannel || 'Maya Sandbox',
            deliveryLocation: ord.deliveryLocation || '',
            contactPhone: ord.contactPhone || '',
          };
          state.cartUI.checkedOut = true;
          state.isCartOpen = true;
        }
        showToast(
          verified?.paymentStatus === 'paid'
            ? 'Maya Sandbox payment confirmed! Awaiting admin order confirmation.'
            : `Maya Sandbox return status: ${verified?.paymentStatus || mayaStatus}`
        );
      }
    }
  } catch (err) {
    showToast(err?.message || 'Could not verify Maya Sandbox return.');
  }

  render();
})();
