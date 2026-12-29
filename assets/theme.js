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
  initCustomerAuth();
  initCustomerAddresses();
  initProductShare();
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
function initMobileMenu(root = document) {
  const scope = root && root.querySelector ? root : document;
  const toggleBtn = scope.querySelector('#mobileMenuBtn') || document.getElementById('mobileMenuBtn');
  const catBtn = scope.querySelector('#mobileNavCat') || document.getElementById('mobileNavCat');
  const menu = scope.querySelector('#mobileMenu') || document.getElementById('mobileMenu');
  const overlay = scope.querySelector('#mobileOverlay') || document.getElementById('mobileOverlay');
  const closeBtn = scope.querySelector('#mobileMenuClose') || document.getElementById('mobileMenuClose');

  if (!menu || !overlay || menu.dataset.mobileMenuInitialized === 'true') return;
  menu.dataset.mobileMenuInitialized = 'true';

  const triggers = [toggleBtn, catBtn].filter(Boolean);
  const accordions = Array.from(menu.querySelectorAll('[data-mobile-accordion]'));
  const linksWrap = menu.querySelector('.mobile-menu__links');
  let lastTrigger = null;

  const setDrawerInert = (isInert) => {
    menu.inert = isInert;
    if (isInert) menu.setAttribute('inert', '');
    else menu.removeAttribute('inert');
  };

  const setTriggerState = (expanded) => {
    const state = expanded ? 'true' : 'false';
    triggers.forEach((btn) => {
      btn.setAttribute('aria-controls', 'mobileMenu');
      btn.setAttribute('aria-expanded', state);
    });
  };

  const setAccordionState = (item, expanded) => {
    const btn = item.querySelector('.mobile-menu__toggle');
    const panel = item.querySelector('[data-mobile-submenu]');
    if (!btn || !panel) return;
    item.classList.toggle('is-expanded', expanded);
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    panel.setAttribute('aria-hidden', expanded ? 'false' : 'true');
    panel.querySelectorAll('a, button').forEach((node) => {
      if (expanded) node.removeAttribute('tabindex');
      else node.setAttribute('tabindex', '-1');
    });
  };

  const collapseAllAccordions = () => {
    accordions.forEach((item) => setAccordionState(item, false));
  };

  const isInsideHiddenSubmenu = (el) => {
    let cur = el.parentElement;
    while (cur && cur !== menu) {
      if (cur.dataset && cur.dataset.mobileSubmenu !== undefined && cur.getAttribute('aria-hidden') === 'true') {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  };

  const getFocusableElements = () => {
    return Array.from(menu.querySelectorAll('a, button')).filter((el) => {
      if (el.disabled) return false;
      if (el.tagName === 'A' && !el.getAttribute('href')) return false;
      if (el.getAttribute('tabindex') === '-1') return false;
      return !isInsideHiddenSubmenu(el);
    });
  };

  const openMenu = (triggerEl) => {
    if (menu.classList.contains('is-open')) return;
    lastTrigger = triggerEl || document.activeElement || toggleBtn;
    setDrawerInert(false);
    menu.classList.add('is-open');
    overlay.classList.add('is-open');
    menu.setAttribute('aria-hidden', 'false');
    overlay.setAttribute('aria-hidden', 'false');
    setTriggerState(true);
    window.lockBodyScroll();

    const focusTarget = closeBtn || getFocusableElements()[0] || menu;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      const moveFocus = () => {
        if (menu.classList.contains('is-open') && !menu.inert) {
          focusTarget.focus();
        }
      };
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(moveFocus);
      } else {
        moveFocus();
      }
    }
  };

  const closeMenu = ({ restoreFocus = true } = {}) => {
    if (!menu.classList.contains('is-open')) return;

    const restoreTarget = (lastTrigger && document.contains(lastTrigger))
      ? lastTrigger
      : (toggleBtn && document.contains(toggleBtn) ? toggleBtn : null);
    if (restoreFocus && restoreTarget && typeof restoreTarget.focus === 'function') {
      restoreTarget.focus();
    } else if (menu.contains(document.activeElement) && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    lastTrigger = null;

    menu.classList.remove('is-open');
    overlay.classList.remove('is-open');
    collapseAllAccordions();
    if (linksWrap) linksWrap.scrollTop = 0;
    setTriggerState(false);
    menu.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('aria-hidden', 'true');
    setDrawerInert(true);
    window.unlockBodyScroll();
  };

  setTriggerState(false);
  collapseAllAccordions();
  menu.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('aria-hidden', 'true');
  setDrawerInert(true);
  if (
    document.body.classList.contains('is-scroll-locked') &&
    !document.querySelector('.mobile-menu.is-open, .cart-drawer.is-open')
  ) {
    window.unlockBodyScroll(true);
  }

  menu._mobileMenuOpen = openMenu;

  if (toggleBtn && toggleBtn.dataset.mobileTriggerBound !== 'true') {
    toggleBtn.dataset.mobileTriggerBound = 'true';
    toggleBtn.addEventListener('click', () => {
      const activeMenu = document.getElementById('mobileMenu');
      if (activeMenu && typeof activeMenu._mobileMenuOpen === 'function') {
        activeMenu._mobileMenuOpen(toggleBtn);
      }
    });
  }
  if (catBtn && catBtn.dataset.mobileTriggerBound !== 'true') {
    catBtn.dataset.mobileTriggerBound = 'true';
    catBtn.addEventListener('click', () => {
      const activeMenu = document.getElementById('mobileMenu');
      if (activeMenu && typeof activeMenu._mobileMenuOpen === 'function') {
        activeMenu._mobileMenuOpen(catBtn);
      }
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', () => closeMenu({ restoreFocus: true }));
  }

  accordions.forEach((item) => {
    const btn = item.querySelector('.mobile-menu__toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';
      setAccordionState(item, !isExpanded);
    });
  });

  menu.querySelectorAll('a').forEach((link) => {
    if (
      link.classList.contains('mobile-menu__link') ||
      link.classList.contains('mobile-menu__sublink') ||
      link.classList.contains('mobile-menu__logo')
    ) {
      link.addEventListener('click', () => closeMenu({ restoreFocus: false }));
    }
  });

  overlay.addEventListener('click', () => {
    closeMenu({ restoreFocus: true });
    // Also close cart if open
    const cartDrawer = document.getElementById('cartDrawer');
    const cartOverlay = document.getElementById('cartOverlay');
    if (cartDrawer && cartDrawer.classList.contains('is-open')) {
      cartDrawer.classList.remove('is-open');
      if (cartOverlay) cartOverlay.classList.remove('is-open');
      window.unlockBodyScroll(true);
    }
  });

  menu._mobileMenuKeydown = (e) => {
    if (!menu.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      if (typeof e.preventDefault === 'function') e.preventDefault();
      closeMenu({ restoreFocus: true });
      return;
    }
    if (e.key === 'Tab') {
      const focusable = getFocusableElements();
      if (focusable.length === 0) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === menu || active === first || !menu.contains(active))) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof last.focus === 'function') last.focus();
      } else if (!e.shiftKey && (active === menu || active === last || !menu.contains(active))) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof first.focus === 'function') first.focus();
      }
    }
  };

  if (!window.__mobileMenuKeydownBound) {
    window.__mobileMenuKeydownBound = true;
    document.addEventListener('keydown', (e) => {
      const activeMenu = document.getElementById('mobileMenu');
      if (activeMenu && typeof activeMenu._mobileMenuKeydown === 'function') {
        activeMenu._mobileMenuKeydown(e);
      }
    });
  }
}

/* ==============================================
   HERO CAROUSEL
   ============================================== */
let __heroAutoplayTimer = null;

function initHeroCarousel(root = document) {
  const carousel = root.querySelector ? root.querySelector('#heroCarousel') : document.getElementById('heroCarousel');
  if (!carousel || carousel.dataset.heroInitialized === 'true') return;

  if (__heroAutoplayTimer) {
    clearInterval(__heroAutoplayTimer);
    __heroAutoplayTimer = null;
  }

  carousel.dataset.heroInitialized = 'true';

  const track = carousel.querySelector('#heroTrack');
  const prev = carousel.querySelector('#heroPrev');
  const next = carousel.querySelector('#heroNext');
  const dots = carousel.querySelectorAll('.hero__dot');
  const realSlides = track
    ? Array.from(track.querySelectorAll('.hero__slide')).filter((s) => s.dataset.heroClone !== 'true')
    : [];
  const slideCount = realSlides.length;

  if (!track || slideCount <= 1) return;

  // Clone boundary slides so last-to-first wraparound continues animating right-to-left.
  const makeSlideClone = (slide) => {
    const clone = slide.cloneNode(true);
    clone.removeAttribute('id');
    clone.dataset.heroClone = 'true';
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    clone.querySelectorAll('a, button, [tabindex]').forEach((el) => {
      el.setAttribute('tabindex', '-1');
    });
    clone.querySelectorAll('img').forEach((img) => {
      img.setAttribute('loading', 'eager');
    });
    return clone;
  };

  track.insertBefore(makeSlideClone(realSlides[slideCount - 1]), realSlides[0]);
  track.appendChild(makeSlideClone(realSlides[0]));

  let currentIdx = 0;
  let trackIdx = 1;
  let isHovered = false;
  let snapTimer = null;
  const isAutoplay = carousel.dataset.autoplay === 'true';
  const interval = parseInt(carousel.dataset.interval, 10) || 5000;
  const motionQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  const isReducedMotion = () => Boolean(motionQuery && motionQuery.matches);

  const stopAutoplay = () => {
    if (__heroAutoplayTimer) {
      clearInterval(__heroAutoplayTimer);
      __heroAutoplayTimer = null;
    }
  };

  const clearSnapTimer = () => {
    if (snapTimer) {
      clearTimeout(snapTimer);
      snapTimer = null;
    }
  };

  const updateDots = (logicalIdx) => {
    dots.forEach((d, i) => {
      const active = i === logicalIdx;
      d.classList.toggle('is-active', active);
      d.setAttribute('aria-current', active ? 'true' : 'false');
    });
  };

  const applyTrackPosition = (targetTrackIdx, instant) => {
    trackIdx = targetTrackIdx;
    const transform = trackIdx === 0 ? 'translateX(0%)' : `translateX(-${trackIdx * 100}%)`;
    if (instant || isReducedMotion()) {
      track.classList.add('is-instant');
      track.style.transform = transform;
      void track.offsetWidth;
      track.classList.remove('is-instant');
      void track.offsetWidth;
      return;
    }
    track.classList.remove('is-instant');
    track.style.transform = transform;
  };

  const normalizeBoundary = () => {
    clearSnapTimer();
    if (!document.contains(carousel)) return;
    if (trackIdx > slideCount) {
      applyTrackPosition(1, true);
    } else if (trackIdx < 1) {
      applyTrackPosition(slideCount, true);
    }
  };

  const scheduleBoundarySnap = (targetTrackIdx) => {
    if (isReducedMotion()) return;
    if (targetTrackIdx === 0 || targetTrackIdx === slideCount + 1) {
      snapTimer = setTimeout(normalizeBoundary, 700);
    }
  };

  const stepSlide = (delta) => {
    normalizeBoundary();
    const step = delta < 0 ? -1 : 1;
    currentIdx = ((currentIdx + step) % slideCount + slideCount) % slideCount;
    updateDots(currentIdx);

    if (isReducedMotion()) {
      applyTrackPosition(currentIdx + 1, true);
      return;
    }

    const nextTrackIdx = trackIdx + step;
    applyTrackPosition(nextTrackIdx, false);
    scheduleBoundarySnap(nextTrackIdx);
  };

  const goToSlide = (idx) => {
    normalizeBoundary();
    currentIdx = ((idx % slideCount) + slideCount) % slideCount;
    updateDots(currentIdx);
    applyTrackPosition(currentIdx + 1, isReducedMotion());
  };

  const startAutoplay = () => {
    stopAutoplay();
    if (!isAutoplay || isHovered || isReducedMotion() || !document.contains(carousel)) return;
    __heroAutoplayTimer = setInterval(() => {
      if (!document.contains(carousel)) {
        stopAutoplay();
        return;
      }
      stepSlide(1);
    }, interval);
  };

  track.addEventListener('transitionend', (e) => {
    if (!e || e.target !== track || (e.propertyName && e.propertyName !== 'transform')) return;
    normalizeBoundary();
  });

  if (prev) {
    prev.addEventListener('click', () => {
      stepSlide(-1);
      startAutoplay();
    });
  }
  if (next) {
    next.addEventListener('click', () => {
      stepSlide(1);
      startAutoplay();
    });
  }

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      const targetIdx = parseInt(dot.dataset.index, 10);
      goToSlide(Number.isNaN(targetIdx) ? i : targetIdx);
      startAutoplay();
    });
  });

  carousel.addEventListener('mouseenter', () => {
    isHovered = true;
    stopAutoplay();
  });

  carousel.addEventListener('mouseleave', () => {
    isHovered = false;
    startAutoplay();
  });

  carousel.addEventListener('focusin', () => {
    isHovered = true;
    stopAutoplay();
  });

  carousel.addEventListener('focusout', (e) => {
    if (!e.relatedTarget || !carousel.contains(e.relatedTarget)) {
      isHovered = false;
      startAutoplay();
    }
  });

  if (motionQuery && typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', () => {
      normalizeBoundary();
      if (isReducedMotion()) stopAutoplay();
      else startAutoplay();
    });
  }

  updateDots(0);
  applyTrackPosition(1, true);
  startAutoplay();
}

document.addEventListener('shopify:section:load', (event) => {
  if (!event || !event.target || !event.target.querySelector) return;
  if (event.target.querySelector('#heroCarousel')) {
    initHeroCarousel(event.target);
  }
  if (event.target.querySelector('#mobileMenu')) {
    initMobileMenu(event.target);
  }
  if (event.target.querySelector('[data-customer-auth]')) {
    initCustomerAuth(event.target);
  }
  if (event.target.querySelector('[data-address-edit-toggle], [data-address-country], [data-address-delete-form]')) {
    initCustomerAddresses(event.target);
  }
  if (event.target.querySelector('[data-pdp-share]')) {
    initProductShare(event.target);
  }
});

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

/* ==============================================
   CUSTOMER LOGIN & PASSWORD RECOVERY TOGGLE
   ============================================== */
function initCustomerAuth(root = document) {
  const scope = root && root.querySelector ? root : document;
  const container = scope.querySelector('[data-customer-auth]');
  if (!container || container.dataset.authInitialized === 'true') return;
  container.dataset.authInitialized = 'true';

  const loginPanel = container.querySelector('[data-login-panel]');
  const recoverPanel = container.querySelector('[data-recover-panel]');
  if (!loginPanel || !recoverPanel) return;

  const setView = (view) => {
    const showRecover = view === 'recover';
    loginPanel.hidden = showRecover;
    recoverPanel.hidden = !showRecover;
  };

  container.querySelectorAll('[data-auth-view]').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      const targetView = trigger.dataset.authView;
      if (!targetView) return;
      if (typeof e.preventDefault === 'function') e.preventDefault();
      setView(targetView);
      const focusInput = (targetView === 'recover' ? recoverPanel : loginPanel).querySelector('input');
      if (focusInput && typeof focusInput.focus === 'function') focusInput.focus();
    });
  });

  const initialHash = typeof window.location === 'object' && window.location ? window.location.hash : '';
  if (container.dataset.recoverActive === 'true' || initialHash === '#recover') {
    setView('recover');
  } else {
    setView('login');
  }

  if (!window.__customerAuthHashBound && typeof window.addEventListener === 'function') {
    window.__customerAuthHashBound = true;
    window.addEventListener('hashchange', () => {
      const activeContainer = document.querySelector('[data-customer-auth]');
      if (!activeContainer) return;
      const login = activeContainer.querySelector('[data-login-panel]');
      const recover = activeContainer.querySelector('[data-recover-panel]');
      if (!login || !recover) return;
      const showRecover = window.location.hash === '#recover';
      login.hidden = showRecover;
      recover.hidden = !showRecover;
    });
  }
}

/* ==============================================
   CUSTOMER ADDRESS MANAGEMENT
   ============================================== */
function initCustomerAddresses(root = document) {
  const scope = root && root.querySelectorAll ? root : document;

  scope.querySelectorAll('[data-address-country]').forEach((select) => {
    if (select.dataset.countryInitialized === 'true') return;
    select.dataset.countryInitialized = 'true';
    const def = select.dataset.default;
    if (!def) return;
    const match = Array.from(select.options || []).find((opt) => opt.value === def || opt.text === def);
    if (match) {
      match.selected = true;
      select.value = match.value;
    }
  });

  scope.querySelectorAll('[data-address-edit-toggle]').forEach((btn) => {
    if (btn.dataset.addressBound === 'true') return;
    btn.dataset.addressBound = 'true';
    btn.addEventListener('click', () => {
      const id = btn.dataset.addressEditToggle;
      const panel = document.getElementById(`EditAddress_${id}`);
      if (!panel) return;
      const nextExpanded = panel.hidden;
      panel.hidden = !nextExpanded;
      btn.setAttribute('aria-expanded', nextExpanded ? 'true' : 'false');
      if (nextExpanded) {
        const firstInput = panel.querySelector('input:not([type="hidden"]), select');
        if (firstInput && typeof firstInput.focus === 'function') firstInput.focus();
      }
    });
  });

  scope.querySelectorAll('[data-address-edit-cancel]').forEach((btn) => {
    if (btn.dataset.addressCancelBound === 'true') return;
    btn.dataset.addressCancelBound = 'true';
    btn.addEventListener('click', () => {
      const id = btn.dataset.addressEditCancel;
      const panel = document.getElementById(`EditAddress_${id}`);
      const toggle = document.querySelector(`[data-address-edit-toggle="${id}"]`);
      if (panel) panel.hidden = true;
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
        if (typeof toggle.focus === 'function') toggle.focus();
      }
    });
  });

  scope.querySelectorAll('[data-address-delete-form]').forEach((form) => {
    if (form.dataset.addressDeleteBound === 'true') return;
    form.dataset.addressDeleteBound = 'true';
    form.addEventListener('submit', (e) => {
      const msg = form.dataset.confirmMessage || 'Are you sure you want to delete this address?';
      if (typeof window.confirm === 'function' && !window.confirm(msg)) {
        if (typeof e.preventDefault === 'function') e.preventDefault();
      }
    });
  });
}

/* ==============================================
   PRODUCT PAGE SHARE (Web Share API + Fallback)
   ============================================== */
let pdpShareMenuIdCounter = 0;

function initProductShare(root = document) {
  const scope = root && root.querySelectorAll ? root : document;

  const isMobileWebShareSupported = (shareData) => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
    if (!coarse && !mobileUa) return false;
    if (typeof navigator.canShare === 'function') {
      try {
        return navigator.canShare(shareData);
      } catch (e) {
        return false;
      }
    }
    return true;
  };

  const copyTextWithFallback = async (text) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        // Fall through to legacy textarea selection copy when clipboard permission is unavailable.
      }
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      if (typeof textarea.select === 'function') textarea.select();
      if (typeof textarea.setSelectionRange === 'function') textarea.setSelectionRange(0, text.length);
      const copied = typeof document.execCommand === 'function' && document.execCommand('copy');
      if (textarea.parentNode) textarea.parentNode.removeChild(textarea);
      return Boolean(copied);
    } catch (e) {
      return false;
    }
  };

  const ensureUniqueMenuId = (menuEl, btnEl) => {
    const baseId = (menuEl.id || 'pdpShareMenu').trim() || 'pdpShareMenu';
    const currentId = menuEl.id ? menuEl.id.trim() : '';
    const byId = currentId && typeof document.getElementById === 'function' ? document.getElementById(currentId) : null;
    const sameMenuIds = currentId
      ? Array.from(document.querySelectorAll('[data-share-menu]')).filter((el) => el.id === currentId)
      : [];

    if (!currentId || (byId && byId !== menuEl) || sameMenuIds.length > 1) {
      let nextId = '';
      do {
        pdpShareMenuIdCounter += 1;
        nextId = `${baseId}-${pdpShareMenuIdCounter}`;
      } while (typeof document.getElementById === 'function' && document.getElementById(nextId));
      menuEl.id = nextId;
    }

    btnEl.setAttribute('aria-controls', menuEl.id);
  };

  scope.querySelectorAll('[data-pdp-share]').forEach((container) => {
    if (container.dataset.shareInitialized === 'true') return;

    const shareBtn = container.querySelector('.pdp-share-btn');
    const menu = container.querySelector('[data-share-menu]');
    const copyBtn = container.querySelector('[data-share-copy]');
    const copyLabelEl = container.querySelector('[data-share-copy-label]');
    const statusEl = container.querySelector('[data-share-status]');
    if (!shareBtn || !menu) return;

    container.dataset.shareInitialized = 'true';
    ensureUniqueMenuId(menu, shareBtn);

    const getShareData = () => {
      const canonicalEl = document.querySelector('link[rel="canonical"]');
      const title = (container.dataset.shareTitle || document.title || '').trim();
      const url = (container.dataset.shareUrl || (canonicalEl && canonicalEl.href) || (window.location && window.location.href) || '').trim();
      return { title, text: url ? `${title} - ${url}` : title, url };
    };

    const getMenuItems = () => Array.from(menu.querySelectorAll('.pdp-share-option'));
    let copyTimer = null;

    const setMenuOpen = (isOpen, { restoreFocus = false, preserveOutsideFocus = false } = {}) => {
      menu.hidden = !isOpen;
      shareBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) {
        container._pdpShareOpen = true;
        const first = getMenuItems()[0];
        if (first && typeof first.focus === 'function') {
          if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(() => {
              if (!menu.hidden) first.focus();
            });
          } else {
            first.focus();
          }
        }
      } else {
        const activeInsideMenu = !preserveOutsideFocus && typeof document.activeElement !== 'undefined' && menu.contains(document.activeElement);
        container._pdpShareOpen = false;
        if ((restoreFocus || activeInsideMenu) && typeof shareBtn.focus === 'function') {
          shareBtn.focus();
        }
      }
    };

    container._closeShareMenu = (opts) => setMenuOpen(false, opts);

    shareBtn.addEventListener('click', async () => {
      if (!menu.hidden) {
        setMenuOpen(false, { restoreFocus: false });
        return;
      }
      const shareData = getShareData();
      if (isMobileWebShareSupported(shareData)) {
        try {
          await navigator.share(shareData);
          if (statusEl) statusEl.textContent = '';
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      setMenuOpen(true);
    });

    shareBtn.addEventListener('keydown', (e) => {
      if (!e || menu.hidden) return;
      if (e.key === 'ArrowDown') {
        const items = getMenuItems();
        if (items.length > 0 && typeof items[0].focus === 'function') {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          items[0].focus();
        }
      }
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const { url } = getShareData();
        const copied = await copyTextWithFallback(url);
        const defaultLabel = container.dataset.copyLabel || 'Copy link';
        const copiedLabel = container.dataset.copiedLabel || 'Link copied!';
        const copyErrorLabel = container.dataset.copyErrorLabel || 'Unable to copy link. Please try again.';

        if (copyTimer) {
          clearTimeout(copyTimer);
          copyTimer = null;
        }
        copyBtn.classList.remove('is-copied', 'is-copy-error');

        if (copied) {
          copyBtn.classList.add('is-copied');
          if (copyLabelEl) copyLabelEl.textContent = copiedLabel;
          if (statusEl) statusEl.textContent = copiedLabel;
          if (typeof window.showToast === 'function') window.showToast(copiedLabel);
        } else {
          copyBtn.classList.add('is-copy-error');
          if (copyLabelEl) copyLabelEl.textContent = copyErrorLabel;
          if (statusEl) statusEl.textContent = copyErrorLabel;
        }

        copyTimer = setTimeout(() => {
          copyBtn.classList.remove('is-copied', 'is-copy-error');
          if (copyLabelEl) copyLabelEl.textContent = defaultLabel;
          if (statusEl) statusEl.textContent = '';
          copyTimer = null;
        }, 2200);
      });
    }

    container.querySelectorAll('[data-share-channel]').forEach((link) => {
      link.addEventListener('click', () => {
        setMenuOpen(false, { restoreFocus: false });
      });
    });

    menu.addEventListener('keydown', (e) => {
      if (!e) return;
      if (e.key === 'Escape') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        setMenuOpen(false, { restoreFocus: true });
        return;
      }
      const items = getMenuItems();
      if (items.length === 0) return;
      const idx = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        const next = items[(idx + 1) % items.length];
        if (next && typeof next.focus === 'function') next.focus();
      } else if (e.key === 'ArrowUp') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        const prev = items[idx <= 0 ? items.length - 1 : idx - 1];
        if (prev && typeof prev.focus === 'function') prev.focus();
      } else if (e.key === 'Home') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof items[0].focus === 'function') items[0].focus();
      } else if (e.key === 'End') {
        if (typeof e.preventDefault === 'function') e.preventDefault();
        if (typeof items[items.length - 1].focus === 'function') items[items.length - 1].focus();
      }
    });

    container.addEventListener('focusout', (e) => {
      if (!container._pdpShareOpen) return;
      const nextTarget = e && e.relatedTarget;
      if (nextTarget && !container.contains(nextTarget)) {
        setMenuOpen(false, { restoreFocus: false, preserveOutsideFocus: true });
      }
    });
  });

  if (!window.__pdpShareDocBound) {
    window.__pdpShareDocBound = true;
    document.addEventListener('click', (e) => {
      document.querySelectorAll('[data-pdp-share]').forEach((wrap) => {
        if (wrap._pdpShareOpen && (!e || !e.target || !wrap.contains(e.target))) {
          wrap._closeShareMenu({ restoreFocus: false });
        }
      });
    });
    document.addEventListener('keydown', (e) => {
      if (!e || e.key !== 'Escape') return;
      document.querySelectorAll('[data-pdp-share]').forEach((wrap) => {
        if (wrap._pdpShareOpen) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          wrap._closeShareMenu({ restoreFocus: true });
        }
      });
    });
  }
}
