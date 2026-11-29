/**
 * DhabiCart Theme JavaScript
 * Handles global UI interactions, hero carousel, variant switching, PDP tabs
 */

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initHeroCarousel();
  initIntersectionObserver();
  initPDP();
  initVariantSwatches();
  initWishlist();
});

/* ==============================================
   SHARED SCROLL LOCK FOR DRAWERS
   ============================================== */
let __scrollLockCount = 0;
let __savedScrollY = 0;

window.lockBodyScroll = function() {
  if (__scrollLockCount === 0) {
    __savedScrollY = window.scrollY || window.pageYOffset || 0;
    document.documentElement.classList.add('is-scroll-locked');
    document.body.classList.add('is-scroll-locked');
    document.body.style.top = `-${__savedScrollY}px`;
  }
  __scrollLockCount++;
};

window.unlockBodyScroll = function(force = false) {
  __scrollLockCount = force ? 0 : Math.max(0, __scrollLockCount - 1);
  if (__scrollLockCount === 0) {
    document.documentElement.classList.remove('is-scroll-locked');
    document.body.classList.remove('is-scroll-locked');
    document.body.style.top = '';
    window.scrollTo({ top: __savedScrollY, behavior: 'instant' });
  }
};

/* ==============================================
   MOBILE MENU & BOTTOM NAV
   ============================================== */
function initMobileMenu() {
  const toggleBtn = document.getElementById('mobileMenuBtn');
  const catBtn = document.getElementById('mobileNavCat');
  const menu = document.getElementById('mobileMenu');
  const overlay = document.getElementById('mobileOverlay');
  const closeBtn = document.getElementById('mobileMenuClose');

  const openMenu = () => {
    if (!menu || !overlay || menu.classList.contains('is-open')) return;
    menu.classList.add('is-open');
    overlay.classList.add('is-open');
    window.lockBodyScroll();
  };

  const closeMenu = () => {
    if (!menu || !overlay || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    overlay.classList.remove('is-open');
    window.unlockBodyScroll();
  };

  if (toggleBtn) toggleBtn.addEventListener('click', openMenu);
  if (catBtn) catBtn.addEventListener('click', openMenu);
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);
  if (overlay) overlay.addEventListener('click', () => {
    closeMenu();
    // Also close cart if open
    const cartDrawer = document.getElementById('cartDrawer');
    const cartOverlay = document.getElementById('cartOverlay');
    if (cartDrawer && cartDrawer.classList.contains('is-open')) {
      cartDrawer.classList.remove('is-open');
      if (cartOverlay) cartOverlay.classList.remove('is-open');
      window.unlockBodyScroll(true);
    }
  });
}

/* ==============================================
   HERO CAROUSEL
   ============================================== */
function initHeroCarousel() {
  const carousel = document.getElementById('heroCarousel');
  if (!carousel) return;

  const track = document.getElementById('heroTrack');
  const prev = document.getElementById('heroPrev');
  const next = document.getElementById('heroNext');
  const dots = document.querySelectorAll('.hero__dot');
  
  if (!track || dots.length <= 1) return;

  let currentIdx = 0;
  const slideCount = dots.length;
  const isAutoplay = carousel.dataset.autoplay === 'true';
  const interval = parseInt(carousel.dataset.interval) || 4000;
  let timer;

  const goToSlide = (idx) => {
    currentIdx = idx;
    if (currentIdx < 0) currentIdx = slideCount - 1;
    if (currentIdx >= slideCount) currentIdx = 0;
    
    track.style.transform = `translateX(-${currentIdx * 100}%)`;
    dots.forEach(d => d.classList.remove('is-active'));
    dots[currentIdx].classList.add('is-active');
  };

  if (prev) prev.addEventListener('click', () => { goToSlide(currentIdx - 1); resetTimer(); });
  if (next) next.addEventListener('click', () => { goToSlide(currentIdx + 1); resetTimer(); });
  
  dots.forEach(dot => {
    dot.addEventListener('click', () => {
      goToSlide(parseInt(dot.dataset.index));
      resetTimer();
    });
  });

  const resetTimer = () => {
    if (isAutoplay) {
      clearInterval(timer);
      timer = setInterval(() => goToSlide(currentIdx + 1), interval);
    }
  };

  if (isAutoplay) {
    timer = setInterval(() => goToSlide(currentIdx + 1), interval);
  }
}

/* ==============================================
   INTERSECTION OBSERVER (Fade Up)
   ============================================== */
function initIntersectionObserver() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.animationPlayState = 'running';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

  document.querySelectorAll('.fade-up').forEach(el => {
    el.style.animationPlayState = 'paused';
    observer.observe(el);
  });
}

/* ==============================================
   TOAST NOTIFICATION
   ============================================== */
window.showToast = function(message) {
  const toast = document.getElementById('toastMessage');
  const text = document.getElementById('toastText');
  if (!toast || !text) return;

  text.textContent = message;
  toast.classList.add('is-visible');
  setTimeout(() => toast.classList.remove('is-visible'), 3000);
};

/* ==============================================
   WISHLIST TOGGLE (UI ONLY)
   ============================================== */
function initWishlist() {
  document.querySelectorAll('.product-card__wish, .pdp-wish-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      this.classList.toggle('is-liked');
      if(this.classList.contains('is-liked')) {
        window.showToast('Added to wishlist ❤️');
      } else {
        window.showToast('Removed from wishlist');
      }
    });
  });
}

/* ==============================================
   PRODUCT CARD COLOR SWATCHES
   ============================================== */
function initVariantSwatches() {
  document.querySelectorAll('.card-colors .color-swatch').forEach(swatch => {
    swatch.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      
      const card = this.closest('.product-card');
      if (!card) return;

      // Update active swatch
      card.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('is-active'));
      this.classList.add('is-active');

      // Update image
      const newImg = this.dataset.img;
      const imgEl = card.querySelector('.product-card__img img');
      if (imgEl && newImg) {
        imgEl.srcset = '';
        imgEl.src = newImg;
      }
    });
  });
}

/* ==============================================
   PRODUCT DETAIL PAGE LOGIC
   ============================================== */
function initPDP() {
  // 1. Gallery Thumbnail Switching
  const thumbs = document.querySelectorAll('.thumb-box, .pdp-thumb-item');
  const mainImg = document.getElementById('mainProductImg');
  
  if (thumbs.length && mainImg) {
    thumbs.forEach(thumb => {
      thumb.addEventListener('click', function() {
        thumbs.forEach(t => t.classList.remove('is-active'));
        this.classList.add('is-active');
        mainImg.removeAttribute('width');
        mainImg.removeAttribute('height');
        mainImg.src = this.dataset.img;
      });
    });
  }

  // 2. Tabs
  const tabBtns = document.querySelectorAll('.tab-btn');
  if (tabBtns.length) {
    tabBtns.forEach(btn => {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('is-active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('is-active'));
        this.classList.add('is-active');
        const tabId = 'tab' + this.dataset.tab.charAt(0).toUpperCase() + this.dataset.tab.slice(1);
        document.getElementById(tabId).classList.add('is-active');
      });
    });
  }

  // 3. Variant Option Selection (Product Page)
  const productJsonEl = document.querySelector('[id^="ProductJson-"]');
  if (!productJsonEl) return;

  try {
    const productData = JSON.parse(productJsonEl.textContent);
    const variantPills = document.querySelectorAll('.variant-pill');
    
    variantPills.forEach(pill => {
      pill.addEventListener('click', function() {
        // Update active class within the same option group
        const optionIndex = this.dataset.optionIndex;
        document.querySelectorAll(`.variant-pill[data-option-index="${optionIndex}"]`).forEach(p => p.classList.remove('is-active'));
        this.classList.add('is-active');

        // Build current selections array
        const selections = [];
        document.querySelectorAll('.variant-pill.is-active').forEach(p => {
          selections.push(p.dataset.value);
        });

        // Find matching variant
        const matchedVariant = productData.variants.find(v => {
          return selections.every((val, index) => v.options[index] === val);
        });

        if (matchedVariant) {
          // Update Hidden Input
          const idInput = document.getElementById('productVariantId');
          if (idInput) idInput.value = matchedVariant.id;

          // Update URL
          window.history.replaceState({}, '', `${window.location.pathname}?variant=${matchedVariant.id}`);

          // Update Price
          const priceNow = document.getElementById('pdpPriceNow');
          const priceWas = document.getElementById('pdpPriceWas');
          const badge = document.getElementById('pdpDiscountBadge');

          if (priceNow) priceNow.innerHTML = formatMoney(matchedVariant.price);
          
          if (matchedVariant.compare_at_price > matchedVariant.price) {
            if (priceWas) {
              priceWas.innerHTML = formatMoney(matchedVariant.compare_at_price);
              priceWas.style.display = 'block';
            }
            if (badge) {
              const diff = Math.round((matchedVariant.compare_at_price - matchedVariant.price) * 100 / matchedVariant.compare_at_price);
              badge.innerHTML = `${diff}% OFF`;
              badge.style.display = 'block';
            }
          } else {
            if (priceWas) priceWas.style.display = 'none';
            if (badge) badge.style.display = 'none';
          }

          // Update SKU
          const skuEl = document.getElementById('pdpSku');
          if (skuEl) skuEl.innerHTML = matchedVariant.sku || 'N/A';

          // Update Button State
          const atcBtn = document.getElementById('addToCartBtn');
          const stickyAtcBtn = document.getElementById('stickyAddToCartBtn');
          const stickyPrice = document.getElementById('pdpStickyPrice');
          if (stickyPrice) stickyPrice.innerHTML = formatMoney(matchedVariant.price);

          if (atcBtn) {
            if (matchedVariant.available) {
              atcBtn.disabled = false;
              atcBtn.innerHTML = 'Add to Cart';
            } else {
              atcBtn.disabled = true;
              atcBtn.innerHTML = 'Sold Out';
            }
          }

          if (stickyAtcBtn) {
            if (matchedVariant.available) {
              stickyAtcBtn.disabled = false;
              stickyAtcBtn.innerHTML = 'Add to Cart';
              stickyAtcBtn.style.opacity = '1';
              stickyAtcBtn.style.cursor = 'pointer';
              stickyAtcBtn.style.background = '#0D3B82';
            } else {
              stickyAtcBtn.disabled = true;
              stickyAtcBtn.innerHTML = 'Sold Out';
              stickyAtcBtn.style.opacity = '0.5';
              stickyAtcBtn.style.cursor = 'not-allowed';
              stickyAtcBtn.style.background = '#6B7280';
            }
          }

          // Update Image
          if (matchedVariant.featured_image) {
            if (mainImg) {
              mainImg.removeAttribute('width');
              mainImg.removeAttribute('height');
              mainImg.src = matchedVariant.featured_image.src;
            }
            // Also select corresponding thumb
            thumbs.forEach(t => {
              if (t.dataset.img.includes(matchedVariant.featured_image.src.split('?')[0])) {
                thumbs.forEach(tb => tb.classList.remove('is-active'));
                t.classList.add('is-active');
              }
            });
          }
        }
      });
    });

  } catch (e) {
    console.error('Error parsing product JSON', e);
  }
}

// Helper formatting function with UAE Dirham Symbol
function formatMoney(cents) {
  if (typeof cents === 'string') cents = cents.replace('.', '');
  const num = (parseInt(cents) || 0) / 100.0;
  const formattedNum = num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, '');
  const dirhamSymbol = `<span class="dirham-symbol" aria-label="AED"><svg class="dirham-svg" viewBox="0 0 100 110" width="0.95em" height="1.05em" fill="currentColor" style="vertical-align: -0.15em; display: inline-block; flex-shrink: 0;"><path fill-rule="evenodd" d="M 12 0 C 18 5 22 10 24 16 L 24 94 C 22 100 18 105 12 110 L 48 110 C 80 110 98 86 98 55 C 98 24 80 0 48 0 Z M 38 16 L 48 16 C 68 16 80 33 80 55 C 80 77 68 94 48 94 L 38 94 Z"/><path d="M 0 38 C 7 38 13 41 20 46 L 80 46 C 87 41 93 38 100 38 C 98 44 94 48 88 51 C 94 54 98 58 100 64 C 93 64 87 61 80 56 L 20 56 C 13 61 7 64 0 64 C 2 58 6 54 12 51 C 6 48 2 44 0 38 Z" transform="translate(0, -5) scale(1, 0.7)"/><path d="M 0 38 C 7 38 13 41 20 46 L 80 46 C 87 41 93 38 100 38 C 98 44 94 48 88 51 C 94 54 98 58 100 64 C 93 64 87 61 80 56 L 20 56 C 13 61 7 64 0 64 C 2 58 6 54 12 51 C 6 48 2 44 0 38 Z" transform="translate(0, 18) scale(1, 0.7)"/></svg></span>`;
  return `${dirhamSymbol} ${formattedNum}`;
}
