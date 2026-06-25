/* ============================================================
   Kertészkedés minden szezonra – script.js
   ============================================================
   Struktúra:
   1. Utility helpers
   2. Navigation (sticky, mobile toggle)
   3. Cookie Banner & Settings Modal
   4. FAQ Accordion
   5. Gallery Lightbox (opcionális)
   6. Tudástár search + filter
   7. Form handling (contact + newsletter)
   8. Scroll animations (Intersection Observer)
   9. Table of Contents auto-highlight
   ============================================================ */

/* ── 1. Utility helpers ──────────────────────────────────── */

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function debounce(fn, wait = 300) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
}

function setCookie(name, value, days = 365) {
  const exp = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${exp};path=/;SameSite=Lax`;
}

function getCookie(name) {
  return document.cookie.split(';').reduce((acc, c) => {
    const [k, v] = c.trim().split('=');
    return k === name ? decodeURIComponent(v) : acc;
  }, null);
}

/* ── 2. Navigation ───────────────────────────────────────── */

(function initNav() {
  const header  = $('.site-header');
  const toggle  = $('.nav__toggle');
  const mobileNav = $('.nav__mobile');
  if (!header) return;

  // Sticky shadow
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 10);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile toggle
  if (toggle && mobileNav) {
    toggle.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    // Close on link click
    $$('.nav__mobile .nav__link').forEach(link => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', false);
        document.body.style.overflow = '';
      });
    });
  }

  // Active link
  const path = location.pathname.split('/').pop() || 'index.html';
  $$('.nav__link[href]').forEach(link => {
    const href = link.getAttribute('href').split('/').pop();
    link.classList.toggle('active', href === path || (path === '' && href === 'index.html'));
  });
})();

/* ── 3. Cookie Banner & Modal ────────────────────────────── */

(function initCookies() {
  const banner = $('.cookie-banner');
  const modal  = $('.cookie-modal');
  if (!banner) return;

  const consent = getCookie('ks_cookie_consent');
  if (!consent) {
    setTimeout(() => banner.classList.add('show'), 1200);
  }

  // Accept all
  const btnAll = $('#cookie-accept-all, .cookie-banner [data-cookie="accept"]');
  if (btnAll) btnAll.addEventListener('click', () => {
    saveConsent({ necessary: true, analytics: true, marketing: true });
    hideBanner();
  });

  // Reject optional
  const btnReject = $('#cookie-reject, .cookie-banner [data-cookie="reject"]');
  if (btnReject) btnReject.addEventListener('click', () => {
    saveConsent({ necessary: true, analytics: false, marketing: false });
    hideBanner();
  });

  // Open settings
  const btnSettings = $('.cookie-banner [data-cookie="settings"]');
  if (btnSettings && modal) {
    btnSettings.addEventListener('click', () => modal.classList.add('open'));
  }

  // Close modal
  const btnClose = $('.cookie-modal__close');
  if (btnClose && modal) btnClose.addEventListener('click', () => modal.classList.remove('open'));

  // Save custom
  const btnSave = $('.cookie-modal [data-cookie="save"]');
  if (btnSave && modal) {
    btnSave.addEventListener('click', () => {
      const analytics = !!$('#cookie-analytics', modal)?.checked;
      const marketing = !!$('#cookie-marketing', modal)?.checked;
      saveConsent({ necessary: true, analytics, marketing });
      modal.classList.remove('open');
      hideBanner();
    });
  }

  // Click outside modal
  if (modal) modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });

  function saveConsent(prefs) {
    setCookie('ks_cookie_consent', JSON.stringify(prefs));
    // Fire analytics / marketing scripts here based on prefs
  }
  function hideBanner() { banner.classList.remove('show'); }

  // Show cookie settings from footer/other link
  $$('[data-open-cookies]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      banner.classList.add('show');
    });
  });
})();

/* ── 4. FAQ Accordion ────────────────────────────────────── */

(function initFAQ() {
  $$('.faq-item').forEach(item => {
    const q = item.querySelector('.faq-question');
    if (!q) return;
    q.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      // Close all
      $$('.faq-item.open').forEach(o => o.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });
})();

/* ── 5. Gallery Lightbox ─────────────────────────────────── */

(function initLightbox() {
  const lb = $('.lightbox');
  if (!lb) return;
  const lbImg  = lb.querySelector('.lightbox__img');
  const lbClose = lb.querySelector('.lightbox__close');
  const items  = $$('.gallery-item');
  let current = 0;

  function open(i) {
    current = i;
    const src = items[i].querySelector('.img-placeholder')?.dataset.src || '';
    const cap = items[i].dataset.caption || '';
    if (lbImg) lbImg.src = src;
    lb.querySelector('.lightbox__caption').textContent = cap;
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
  }

  items.forEach((item, i) => item.addEventListener('click', () => open(i)));
  if (lbClose) lbClose.addEventListener('click', close);
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') open((current + 1) % items.length);
    if (e.key === 'ArrowLeft') open((current - 1 + items.length) % items.length);
  });
})();

/* ── 6. Tudástár search + filter ─────────────────────────── */

(function initTudastar() {
  const searchInput = $('#tudastar-search');
  const catFilter   = $$('.cat-filter-btn');
  const cards       = $$('.article-card');
  if (!searchInput && catFilter.length === 0) return;

  let activeCategory = 'all';

  function filter() {
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
    cards.forEach(card => {
      const title   = (card.dataset.title || card.querySelector('.card__title')?.textContent || '').toLowerCase();
      const cat     = (card.dataset.category || '').toLowerCase();
      const excerpt = (card.querySelector('.card__excerpt')?.textContent || '').toLowerCase();
      const matchesQ   = !query || title.includes(query) || excerpt.includes(query);
      const matchesCat = activeCategory === 'all' || cat === activeCategory;
      card.style.display = (matchesQ && matchesCat) ? '' : 'none';
    });

    // Empty state
    const visible = cards.filter(c => c.style.display !== 'none').length;
    const empty = $('#tudastar-empty');
    if (empty) empty.style.display = visible === 0 ? 'block' : 'none';
  }

  if (searchInput) searchInput.addEventListener('input', debounce(filter, 250));

  catFilter.forEach(btn => {
    btn.addEventListener('click', () => {
      catFilter.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.cat || 'all';
      filter();
    });
  });

  // Category card clicks (index page)
  $$('.cat-card[data-cat]').forEach(card => {
    card.addEventListener('click', () => {
      window.location.href = `tudastar.html?kat=${card.dataset.cat}`;
    });
  });

  // Read URL param on tudastar page
  if (location.pathname.includes('tudastar')) {
    const params = new URLSearchParams(location.search);
    const kat = params.get('kat');
    if (kat) {
      const btn = $(`.cat-filter-btn[data-cat="${kat}"]`);
      if (btn) { btn.click(); }
    }
  }
})();

/* ── 7. Form Handling ────────────────────────────────────── */

(function initForms() {
  // Contact form
  const contactForm = $('#contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', async e => {
      e.preventDefault();
      const msg = $('#contact-msg');
      const btn = contactForm.querySelector('[type=submit]');
      btn.disabled = true;
      btn.textContent = 'Küldés...';

      // Simulate API (replace with real endpoint)
      await new Promise(r => setTimeout(r, 1200));

      msg.className = 'form-msg success';
      msg.textContent = '✓ Üzenet sikeresen elküldve! Hamarosan visszajelzek.';
      contactForm.reset();
      btn.disabled = false;
      btn.textContent = 'Üzenet küldése';
      setTimeout(() => { msg.className = 'form-msg'; }, 8000);
    });
  }

  // Newsletter forms
  $$('.newsletter-form').forEach(form => {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const emailInput = form.querySelector('input[type=email]');
      const btn  = form.querySelector('button[type=submit]');
      if (!emailInput?.value) return;
      btn.disabled = true;
      const orig = btn.textContent;
      btn.textContent = '⏳';

      await new Promise(r => setTimeout(r, 1000));

      btn.textContent = '✓ Feliratkozva!';
      emailInput.value = '';
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 4000);
    });
  });
})();

/* ── 8. Scroll Animations ────────────────────────────────── */

(function initScrollAnimations() {
  if (!('IntersectionObserver' in window)) return;

  // Add CSS for animation
  const style = document.createElement('style');
  style.textContent = `
    .reveal { opacity: 0; transform: translateY(24px); transition: opacity 0.6s ease, transform 0.6s ease; }
    .reveal.visible { opacity: 1; transform: none; }
    .reveal-delay-1 { transition-delay: 0.1s; }
    .reveal-delay-2 { transition-delay: 0.2s; }
    .reveal-delay-3 { transition-delay: 0.3s; }
  `;
  document.head.appendChild(style);

  $$('.card, .feat-box, .service-card, .testimonial, .cat-card').forEach((el, i) => {
    el.classList.add('reveal', `reveal-delay-${(i % 3) + 1}`);
  });

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  $$('.reveal').forEach(el => obs.observe(el));
})();

/* ── 9. TOC Auto-highlight ───────────────────────────────── */

(function initTOC() {
  const tocLinks = $$('.toc-list a[href^="#"]');
  if (!tocLinks.length) return;

  const headings = tocLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);

  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        tocLinks.forEach(l => l.classList.remove('active'));
        const link = tocLinks.find(l => l.getAttribute('href') === `#${entry.target.id}`);
        if (link) link.classList.add('active');
      }
    });
  }, { rootMargin: '-20% 0px -70% 0px' });

  headings.forEach(h => obs.observe(h));
})();
