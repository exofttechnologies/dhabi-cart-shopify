/**
 * DhabiCart Predictive Search
 * Uses Shopify Predictive Search API to replace the custom client-side search
 */

function initPredictiveSearch() {
  if (window.__dhabiPredictiveSearchInitialized) return;
  window.__dhabiPredictiveSearchInitialized = true;

  let debounceTimer;
  let searchSeq = 0;
  let activeSearchController = null;

  function getSearchConfig() {
    return window.DhabiCart || {};
  }

  function sanitizeNavigationUrl(url) {
    if (typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
    return '';
  }

  function sanitizeImageUrl(url) {
    if (typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    if (/^(https?:)?\/\//i.test(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
      return trimmed;
    }
    return '';
  }

  function renderSearchPrice(targetEl, rawPrice) {
    const numericPrice = Number(String(rawPrice ?? 0).replace(/,/g, '')) || 0;
    const safeCents = Math.round(numericPrice * 100);

    // window.formatMoney (theme.js) already includes the UAE Dirham SVG symbol
    if (typeof window.formatMoney === 'function') {
      targetEl.innerHTML = window.formatMoney(safeCents);
      return;
    }

    const currencyCode = getSearchConfig().currencyCode || '';
    const formattedNum = (safeCents / 100.0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).replace(/\.00$/, '');

    targetEl.textContent = currencyCode ? `${currencyCode} ${formattedNum}` : formattedNum;
  }

  function createProductResultItem(product) {
    const title = typeof product.title === 'string' ? product.title : '';
    const href = sanitizeNavigationUrl(product.url) || '#';
    const imageUrl = sanitizeImageUrl(product.image);

    const link = document.createElement('a');
    link.href = href;
    link.className = 'predictive-search__item';

    if (imageUrl) {
      const img = document.createElement('img');
      img.src = imageUrl;
      img.alt = title;
      link.appendChild(img);
    } else {
      const placeholder = document.createElement('div');
      placeholder.style.width = '40px';
      placeholder.style.height = '40px';
      placeholder.style.background = '#f3f4f6';
      placeholder.style.borderRadius = '8px';
      link.appendChild(placeholder);
    }

    const details = document.createElement('div');

    const titleEl = document.createElement('div');
    titleEl.className = 'predictive-search__item-title';
    titleEl.textContent = title;
    details.appendChild(titleEl);

    const priceEl = document.createElement('div');
    priceEl.className = 'predictive-search__item-price';
    renderSearchPrice(priceEl, product.price_min ?? product.price);
    details.appendChild(priceEl);

    link.appendChild(details);
    return link;
  }

  function renderPredictiveResults(resultsDropdown, products, query, searchUrl) {
    const fragment = document.createDocumentFragment();

    if (Array.isArray(products) && products.length > 0) {
      products.forEach((product) => {
        fragment.appendChild(createProductResultItem(product));
      });

      const viewAllLink = document.createElement('a');
      viewAllLink.href = `${searchUrl}?q=${encodeURIComponent(query)}`;
      viewAllLink.className = 'predictive-search__item';
      viewAllLink.style.justifyContent = 'center';
      viewAllLink.style.background = '#F8F9FC';
      viewAllLink.style.borderTop = '1px solid #E5E7EB';

      const viewAllSpan = document.createElement('span');
      viewAllSpan.style.fontSize = '0.85rem';
      viewAllSpan.style.fontWeight = '700';
      viewAllSpan.style.color = 'var(--navy)';
      viewAllSpan.textContent = `View all results for "${query}"`;

      viewAllLink.appendChild(viewAllSpan);
      fragment.appendChild(viewAllLink);
    } else {
      const emptyEl = document.createElement('div');
      emptyEl.style.padding = '16px';
      emptyEl.style.textAlign = 'center';
      emptyEl.style.fontSize = '0.85rem';
      emptyEl.style.color = 'var(--gray-500)';
      emptyEl.textContent = `No results found for "${query}"`;
      fragment.appendChild(emptyEl);
    }

    resultsDropdown.textContent = '';
    resultsDropdown.appendChild(fragment);
    resultsDropdown.classList.add('is-open');
  }

  function fetchPredictiveSearch(query) {
    const input = document.getElementById('searchInput');
    const resultsDropdown = document.getElementById('predictiveSearchResults');
    if (!input || !resultsDropdown) return Promise.resolve(null);

    const searchUrl = sanitizeNavigationUrl(getSearchConfig().searchUrl) || '/search';
    const currentSeq = ++searchSeq;

    if (typeof AbortController !== 'undefined') {
      if (activeSearchController) {
        activeSearchController.abort();
      }
      activeSearchController = new AbortController();
    }
    const controller = activeSearchController;

    return fetch(
      `${searchUrl}/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=5&section_id=predictive-search`,
      controller ? { signal: controller.signal } : undefined
    )
      .then((response) => {
        if (!response.ok) throw new Error('Predictive search request failed');
        return response.json();
      })
      .then((data) => {
        if (currentSeq !== searchSeq || input.value.trim() !== query) {
          return null;
        }
        const products = data?.resources?.results?.products;
        renderPredictiveResults(resultsDropdown, products, query, searchUrl);
        return products || [];
      })
      .catch((error) => {
        if (error && error.name === 'AbortError') {
          return null;
        }
        console.error('Error fetching predictive search:', error);
        return null;
      })
      .finally(() => {
        if (activeSearchController === controller) {
          activeSearchController = null;
        }
      });
  }

  document.addEventListener('input', (e) => {
    const input = e.target && e.target.id === 'searchInput' ? e.target : null;
    if (!input) return;

    const resultsDropdown = document.getElementById('predictiveSearchResults');
    if (!resultsDropdown) return;

    clearTimeout(debounceTimer);
    const query = input.value.trim();

    if (query.length === 0) {
      if (activeSearchController) {
        activeSearchController.abort();
      }
      resultsDropdown.classList.remove('is-open');
      resultsDropdown.textContent = '';
      return;
    }

    debounceTimer = setTimeout(() => {
      fetchPredictiveSearch(query);
    }, 300);
  });

  document.addEventListener('focusin', (e) => {
    const input = e.target && e.target.id === 'searchInput' ? e.target : null;
    if (!input) return;

    const resultsDropdown = document.getElementById('predictiveSearchResults');
    if (resultsDropdown && input.value.trim().length > 0 && resultsDropdown.children.length > 0) {
      resultsDropdown.classList.add('is-open');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const resultsDropdown = document.getElementById('predictiveSearchResults');
      if (resultsDropdown) {
        resultsDropdown.classList.remove('is-open');
      }
    }
  });

  // Close when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header__search')) {
      const resultsDropdown = document.getElementById('predictiveSearchResults');
      if (resultsDropdown) {
        resultsDropdown.classList.remove('is-open');
      }
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPredictiveSearch);
} else {
  initPredictiveSearch();
}
