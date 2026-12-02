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

function submitPdpAddToCart() {
  const variantInput = document.getElementById('productVariantId');
  const qtyInput = document.getElementById('productQuantity');
  if (!variantInput || !variantInput.value) return;
  const qty = parseInt(qtyInput ? qtyInput.value : '1', 10) || 1;
  addToCart(variantInput.value, qty);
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

    const pdpBtn = e.target.closest('#addToCartBtn');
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

function addToCart(variantId, quantity) {
  const config = getDhabiCartConfig();
  return fetch(config.cartAddUrl || '/cart/add', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      id: variantId,
      quantity: quantity
    })
  })
  .then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.description || data.message || 'Failed to add item to cart');
    }
    return data;
  })
  .then(() => {
    if (window.showToast) window.showToast('Item added to cart!');
    if (config.cartDrawerEnabled !== false) {
      const drawer = document.getElementById('cartDrawer');
      if (drawer && !drawer.classList.contains('is-open')) {
        openCart();
      } else {
        refreshCartDrawer();
      }
    } else {
      refreshCartDrawer().finally(() => {
        window.location.href = config.cartUrl || '/cart';
      });
    }
    return true;
  })
  .catch((error) => {
    console.error('Error adding to cart:', error);
    if (window.showToast) window.showToast(error.message || 'Failed to add item to cart');
    return false;
  });
}

const pendingLineKeys = new Set();

function updateCartItem(lineKey, quantity) {
  if (!lineKey || pendingLineKeys.has(lineKey)) return Promise.resolve(null);
  pendingLineKeys.add(lineKey);
  const config = getDhabiCartConfig();
  const nextQty = Math.max(0, parseInt(quantity, 10) || 0);

  return fetch(config.cartChangeUrl || '/cart/change', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      id: lineKey,
      quantity: nextQty
    })
  })
  .then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.description || data.message || 'Error updating cart');
    }
    return data;
  })
  .then((cart) => {
    updateCartUI(cart);
    return cart;
  })
  .catch((error) => {
    console.error('Error updating cart:', error);
    if (window.showToast) window.showToast(error.message || 'Error updating cart');
    refreshCartDrawer();
    return null;
  })
  .finally(() => {
    pendingLineKeys.delete(lineKey);
  });
}

function refreshCartDrawer() {
  const config = getDhabiCartConfig();
  const cartUrl = config.cartUrl || '/cart';
  return fetch(`${cartUrl}.js`)
    .then(response => {
      if (!response.ok) throw new Error('Failed to fetch cart');
      return response.json();
    })
    .then(cart => {
      updateCartUI(cart);
      return cart;
    })
    .catch(error => {
      console.error('Error fetching cart:', error);
      return null;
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

function updateCartUI(cart) {
  if (!cart || typeof cart.item_count !== 'number') return;

  // Update badges
  updateCartBadges(cart.item_count);

  // Update Drawer
  const emptyState = document.getElementById('cartEmptyState');
  const itemsList = document.getElementById('cartItemsList');
  const footer = document.getElementById('cartFooter');
  const total = document.getElementById('cartTotal');

  if (!itemsList) return;

  if (cart.item_count === 0) {
    if (emptyState) emptyState.style.display = 'block';
    if (footer) footer.style.display = 'none';
    itemsList.innerHTML = '';
  } else {
    if (emptyState) emptyState.style.display = 'none';
    if (footer) footer.style.display = 'block';
    
    // Format money (basic fallback if theme.js missing)
    const fmt = (cents) => {
      if (window.formatMoney) return window.formatMoney(cents);
      return (cents / 100).toFixed(2);
    };

    itemsList.innerHTML = cart.items.map(item => `
      <div class="cart-item" data-key="${item.key}">
        <div class="cart-item__img">
          ${item.image ? `<img src="${item.image}" alt="${item.product_title}">` : ''}
        </div>
        <div class="cart-item__info">
          <div class="cart-item__title">${item.product_title}</div>
          ${item.variant_title ? `<div style="font-size: 0.75rem; color: var(--gray-500); margin-bottom: 4px;">${item.variant_title}</div>` : ''}
          <div class="cart-item__price"><span class="currency">${getDhabiCartConfig().currencyCode || ''}</span> ${fmt(item.final_line_price)}</div>
          
          <div class="cart-item__qty">
            <button class="cart-item__qty-btn cart-qty-minus" data-key="${item.key}">-</button>
            <span class="cart-item__qty-val">${item.quantity}</span>
            <button class="cart-item__qty-btn cart-qty-plus" data-key="${item.key}">+</button>
          </div>
          <button class="cart-item__remove cart-remove-item" data-key="${item.key}">Remove</button>
        </div>
      </div>
    `).join('');

    if (total) {
      total.innerHTML = `<span class="currency">${getDhabiCartConfig().currencyCode || ''}</span> ${fmt(cart.total_price)}`;
    }
  }
}
