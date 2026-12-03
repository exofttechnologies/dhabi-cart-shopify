/**
 * DhabiCart Cart API
 * Replaces localStorage with Shopify AJAX Cart API
 */

function initCart() {
  if (window.__dhabiCartInitialized) return;
  window.__dhabiCartInitialized = true;

  syncInitialCartState();
  initCartEvents();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCart);
} else {
  initCart();
}

function getDhabiCartConfig() {
  return window.DhabiCart || {};
}

function syncInitialCartState() {
  const config = getDhabiCartConfig();
  if (typeof config.cartCount === 'number') {
    updateCartBadges(config.cartCount);
  }
}

function openCart() {
  const config = getDhabiCartConfig();
  if (config.cartDrawerEnabled === false) {
    window.location.href = config.cartUrl || '/cart';
    return;
  }

  const drawer = document.getElementById('cartDrawer');
  const overlay = document.getElementById('cartOverlay');
  if (!drawer || !overlay) {
    refreshCartDrawer();
    return;
  }

  if (!drawer.classList.contains('is-open')) {
    drawer.classList.add('is-open');
    overlay.classList.add('is-open');
    if (window.lockBodyScroll) {
      window.lockBodyScroll();
    } else {
      document.documentElement.classList.add('is-scroll-locked');
      document.body.classList.add('is-scroll-locked');
    }
  }
  refreshCartDrawer();
}

function closeCart() {
  const drawer = document.getElementById('cartDrawer');
  const overlay = document.getElementById('cartOverlay');
  if (!drawer || !overlay || !drawer.classList.contains('is-open')) return;

  drawer.classList.remove('is-open');
  overlay.classList.remove('is-open');
  if (window.unlockBodyScroll) {
    window.unlockBodyScroll();
  } else {
    document.documentElement.classList.remove('is-scroll-locked');
    document.body.classList.remove('is-scroll-locked');
  }
}

function handleCardAddToCart(btn) {
  const variantId = btn.dataset.variantId;
  if (!variantId || btn.dataset.adding === 'true') return;

  if (!btn.dataset.originalHtml) {
    btn.dataset.originalHtml = btn.innerHTML;
  }
  if (btn.dataset.originalBg === undefined) {
    btn.dataset.originalBg = btn.style.background || '';
  }

  btn.dataset.adding = 'true';
  addToCart(variantId, 1)
    .then((added) => {
      if (!added) return;
      if (btn._addedTimer) clearTimeout(btn._addedTimer);
      btn.style.background = '#059669';
      btn.innerHTML = '✓ Added';
      btn._addedTimer = setTimeout(() => {
        btn.style.background = btn.dataset.originalBg;
        btn.innerHTML = btn.dataset.originalHtml;
      }, 1500);
    })
    .finally(() => {
      btn.dataset.adding = 'false';
    });
}

let isPdpAdding = false;

function getPdpButtons() {
  return [
    document.getElementById('addToCartBtn'),
    document.getElementById('stickyAddToCartBtn')
  ].filter(Boolean);
}

function submitPdpAddToCart() {
  if (isPdpAdding) return Promise.resolve(false);

  const variantInput = document.getElementById('productVariantId');
  const qtyInput = document.getElementById('productQuantity');
  if (!variantInput || !variantInput.value) return Promise.resolve(false);

  const mainBtn = document.getElementById('addToCartBtn');
  if (mainBtn && mainBtn.disabled) return Promise.resolve(false);

  const submittedVariantId = variantInput.value;
  const qty = Math.max(1, parseInt(qtyInput ? qtyInput.value : '1', 10) || 1);
  const buttons = getPdpButtons();

  const savedStates = buttons.map((btn) => ({
    btn,
    html: btn.innerHTML,
    disabled: btn.disabled,
    ariaBusy: btn.getAttribute('aria-busy')
  }));

  isPdpAdding = true;
  buttons.forEach((btn) => {
    btn.dataset.adding = 'true';
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    btn.textContent = 'Adding...';
  });

  return addToCart(submittedVariantId, qty)
    .finally(() => {
      const currentVariantId = document.getElementById('productVariantId')?.value;
      const variantChanged = Boolean(currentVariantId && currentVariantId !== submittedVariantId);

      savedStates.forEach(({ btn, html, disabled, ariaBusy }) => {
        delete btn.dataset.adding;
        if (ariaBusy === null) {
          btn.removeAttribute('aria-busy');
        } else {
          btn.setAttribute('aria-busy', ariaBusy);
        }

        if (!variantChanged) {
          btn.innerHTML = html;
          btn.disabled = disabled;
        }
      });

      isPdpAdding = false;
    });
}

function initCartEvents() {
  document.addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('#cartToggle');
    if (toggleBtn) {
      openCart();
      return;
    }

    const mobileCartBtn = e.target.closest('#mobileNavCart');
    if (mobileCartBtn) {
      e.preventDefault();
      openCart();
      return;
    }

    if (e.target.closest('#cartClose') || e.target.closest('#cartOverlay')) {
      closeCart();
      return;
    }

    const cardAtcBtn = e.target.closest('[data-add-cart]');
    if (cardAtcBtn) {
      e.preventDefault();
      e.stopPropagation();
      handleCardAddToCart(cardAtcBtn);
      return;
    }

    const pdpBtn = e.target.closest('#addToCartBtn') || e.target.closest('#stickyAddToCartBtn');
    if (pdpBtn) {
      e.preventDefault();
      submitPdpAddToCart();
      return;
    }

    const removeBtn = e.target.closest('#cartItemsList .cart-remove-item');
    if (removeBtn) {
      updateCartItem(removeBtn.dataset.key, 0);
      return;
    }

    const minusBtn = e.target.closest('#cartItemsList .cart-qty-minus');
    if (minusBtn) {
      const qtyEl = minusBtn.nextElementSibling;
      const currentQty = parseInt(qtyEl ? qtyEl.textContent : '1', 10) || 1;
      updateCartItem(minusBtn.dataset.key, Math.max(0, currentQty - 1));
      return;
    }

    const plusBtn = e.target.closest('#cartItemsList .cart-qty-plus');
    if (plusBtn) {
      const qtyEl = plusBtn.previousElementSibling;
      const currentQty = parseInt(qtyEl ? qtyEl.textContent : '0', 10) || 0;
      updateCartItem(plusBtn.dataset.key, currentQty + 1);
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'addToCartForm') {
      e.preventDefault();
      submitPdpAddToCart();
    }
  });

  document.addEventListener('keydown', (e) => {
    const drawer = document.getElementById('cartDrawer');
    if (e.key === 'Escape' && drawer && drawer.classList.contains('is-open')) {
      closeCart();
    }
  });

  // Sync cart badges when returning via browser Back/Forward cache
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      refreshCartDrawer();
    }
  });

  // Re-sync header badge if header section is reloaded in Theme Editor
  document.addEventListener('shopify:section:load', (e) => {
    if (e.target && e.target.querySelector && e.target.querySelector('#cartBadge')) {
      refreshCartDrawer();
    }
  });
}

let cartRequestSeq = 0;
let latestAppliedSeq = 0;
let completedMutationSeq = 0;
let activeMutations = 0;
let activeCartFetchController = null;

async function addToCart(variantId, quantity) {
  const config = getDhabiCartConfig();
  const mutSeq = ++cartRequestSeq;
  activeMutations++;
  let mutationFinished = false;

  const finishMutation = () => {
    if (!mutationFinished) {
      mutationFinished = true;
      activeMutations = Math.max(0, activeMutations - 1);
    }
  };

  try {
    const response = await fetch(config.cartAddUrl || '/cart/add', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        id: variantId,
        quantity: quantity
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.description || data.message || 'Failed to add item to cart');
    }

    completedMutationSeq = Math.max(completedMutationSeq, mutSeq);
    finishMutation();

    if (window.showToast) window.showToast('Item added to cart!');
    if (config.cartDrawerEnabled !== false) {
      const drawer = document.getElementById('cartDrawer');
      if (drawer && !drawer.classList.contains('is-open')) {
        openCart();
      } else {
        refreshCartDrawer();
      }
    } else {
      window.location.href = config.cartUrl || '/cart';
    }
    return true;
  } catch (error) {
    finishMutation();
    console.error('Error adding to cart:', error);
    if (window.showToast) window.showToast(error.message || 'Failed to add item to cart');
    return false;
  } finally {
    finishMutation();
  }
}

const pendingLineKeys = new Set();

async function updateCartItem(lineKey, quantity) {
  if (!lineKey || pendingLineKeys.has(lineKey)) return null;
  pendingLineKeys.add(lineKey);
  const config = getDhabiCartConfig();
  const nextQty = Math.max(0, parseInt(quantity, 10) || 0);
  const reqSeq = ++cartRequestSeq;
  activeMutations++;
  let mutationFinished = false;

  const finishMutation = () => {
    if (!mutationFinished) {
      mutationFinished = true;
      activeMutations = Math.max(0, activeMutations - 1);
    }
  };

  try {
    const response = await fetch(config.cartChangeUrl || '/cart/change', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        id: lineKey,
        quantity: nextQty
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.description || data.message || 'Error updating cart');
    }

    completedMutationSeq = Math.max(completedMutationSeq, reqSeq);
    finishMutation();
    const applied = updateCartUI(data, reqSeq);
    if (!applied && typeof data?.item_count === 'number' && activeMutations === 0) {
      refreshCartDrawer();
    }
    return data;
  } catch (error) {
    finishMutation();
    console.error('Error updating cart:', error);
    if (window.showToast) window.showToast(error.message || 'Error updating cart');
    refreshCartDrawer();
    return null;
  } finally {
    finishMutation();
    pendingLineKeys.delete(lineKey);
  }
}

function refreshCartDrawer() {
  const config = getDhabiCartConfig();
  const cartUrl = config.cartUrl || '/cart';
  const reqSeq = ++cartRequestSeq;
  const startedMutationSeq = completedMutationSeq;

  if (typeof AbortController !== 'undefined') {
    if (activeCartFetchController) {
      activeCartFetchController.abort();
    }
    activeCartFetchController = new AbortController();
  }
  const controller = activeCartFetchController;

  return fetch(`${cartUrl}.js`, controller ? { signal: controller.signal } : undefined)
    .then(response => {
      if (!response.ok) throw new Error('Failed to fetch cart');
      return response.json();
    })
    .then(cart => {
      if (completedMutationSeq > startedMutationSeq) {
        return cart;
      }
      if (activeMutations > 0) {
        if (latestAppliedSeq <= startedMutationSeq) {
          updateCartUI(cart);
        }
        return cart;
      }
      updateCartUI(cart, reqSeq);
      return cart;
    })
    .catch(error => {
      if (error && error.name === 'AbortError') {
        return null;
      }
      console.error('Error fetching cart:', error);
      return null;
    })
    .finally(() => {
      if (activeCartFetchController === controller) {
        activeCartFetchController = null;
      }
    });
}

function updateCartBadges(itemCount) {
  const count = Math.max(0, parseInt(itemCount, 10) || 0);
  const hasItems = count > 0;
  const headerBadge = document.getElementById('cartBadge');
  const mobileBadge = document.getElementById('mobileCartBadge');

  if (window.DhabiCart) {
    window.DhabiCart.cartCount = count;
  }

  if (headerBadge) {
    headerBadge.textContent = count;
    if (hasItems) {
      const wasHidden = headerBadge.style.display === 'none' || !headerBadge.classList.contains('is-visible');
      headerBadge.style.display = 'flex';
      if (wasHidden) {
        void headerBadge.offsetWidth;
      }
      headerBadge.classList.add('is-visible');
    } else {
      headerBadge.classList.remove('is-visible');
      headerBadge.style.display = 'none';
    }
  }

  if (mobileBadge) {
    mobileBadge.textContent = count;
    mobileBadge.classList.toggle('is-visible', hasItems);
    mobileBadge.style.opacity = hasItems ? '1' : '0';
  }
}

function sanitizeImageUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(https?:)?\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  return '';
}

function renderMoney(targetEl, cents) {
  if (!targetEl) return;
  const safeCents = Math.round(Number(cents)) || 0;

  // window.formatMoney (theme.js) already includes the UAE Dirham SVG symbol
  if (typeof window.formatMoney === 'function') {
    targetEl.innerHTML = window.formatMoney(safeCents);
    return;
  }

  targetEl.textContent = '';
  const currencyCode = getDhabiCartConfig().currencyCode || '';
  const num = safeCents / 100.0;
  const formattedNum = num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, '');

  if (currencyCode) {
    const currencySpan = document.createElement('span');
    currencySpan.className = 'currency';
    currencySpan.textContent = currencyCode;
    targetEl.appendChild(currencySpan);
    targetEl.appendChild(document.createTextNode(` ${formattedNum}`));
  } else {
    targetEl.textContent = formattedNum;
  }
}

function createCartItemElement(item) {
  const itemKey = typeof item.key === 'string' ? item.key : String(item.key || '');
  const productTitle = typeof item.product_title === 'string' ? item.product_title : '';
  const variantTitle = typeof item.variant_title === 'string' ? item.variant_title : '';
  const imageUrl = sanitizeImageUrl(item.image);

  const row = document.createElement('div');
  row.className = 'cart-item';
  row.dataset.key = itemKey;

  const imgWrap = document.createElement('div');
  imgWrap.className = 'cart-item__img';
  if (imageUrl) {
    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = productTitle;
    imgWrap.appendChild(img);
  }
  row.appendChild(imgWrap);

  const info = document.createElement('div');
  info.className = 'cart-item__info';

  const titleEl = document.createElement('div');
  titleEl.className = 'cart-item__title';
  titleEl.textContent = productTitle;
  info.appendChild(titleEl);

  if (variantTitle && variantTitle !== 'Default Title') {
    const variantEl = document.createElement('div');
    variantEl.style.fontSize = '0.75rem';
    variantEl.style.color = 'var(--gray-500)';
    variantEl.style.marginBottom = '4px';
    variantEl.textContent = variantTitle;
    info.appendChild(variantEl);
  }

  const priceEl = document.createElement('div');
  priceEl.className = 'cart-item__price';
  renderMoney(priceEl, item.final_line_price);
  info.appendChild(priceEl);

  const qtyWrap = document.createElement('div');
  qtyWrap.className = 'cart-item__qty';

  const minusBtn = document.createElement('button');
  minusBtn.type = 'button';
  minusBtn.className = 'cart-item__qty-btn cart-qty-minus';
  minusBtn.dataset.key = itemKey;
  minusBtn.textContent = '-';
  qtyWrap.appendChild(minusBtn);

  const qtyVal = document.createElement('span');
  qtyVal.className = 'cart-item__qty-val';
  qtyVal.textContent = String(Math.max(0, parseInt(item.quantity, 10) || 0));
  qtyWrap.appendChild(qtyVal);

  const plusBtn = document.createElement('button');
  plusBtn.type = 'button';
  plusBtn.className = 'cart-item__qty-btn cart-qty-plus';
  plusBtn.dataset.key = itemKey;
  plusBtn.textContent = '+';
  qtyWrap.appendChild(plusBtn);

  info.appendChild(qtyWrap);

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'cart-item__remove cart-remove-item';
  removeBtn.dataset.key = itemKey;
  removeBtn.textContent = 'Remove';
  info.appendChild(removeBtn);

  row.appendChild(info);
  return row;
}

function updateCartUI(cart, requestSeq) {
  if (!cart || typeof cart.item_count !== 'number') return false;
  if (typeof requestSeq === 'number') {
    if (requestSeq < latestAppliedSeq) return false;
    latestAppliedSeq = requestSeq;
  }

  // Update badges
  updateCartBadges(cart.item_count);

  // Update Drawer
  const emptyState = document.getElementById('cartEmptyState');
  const itemsList = document.getElementById('cartItemsList');
  const footer = document.getElementById('cartFooter');
  const total = document.getElementById('cartTotal');

  if (!itemsList) return true;

  itemsList.textContent = '';

  if (cart.item_count === 0) {
    if (emptyState) emptyState.style.display = 'block';
    if (footer) footer.style.display = 'none';
  } else {
    if (emptyState) emptyState.style.display = 'none';
    if (footer) footer.style.display = 'block';

    const items = Array.isArray(cart.items) ? cart.items : [];
    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      fragment.appendChild(createCartItemElement(item));
    });
    itemsList.appendChild(fragment);

    if (total) {
      renderMoney(total, cart.total_price);
    }
  }
  return true;
}
