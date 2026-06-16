/* ═══════════════════════════════════════════════════════════
   VIRAAMAM CAFÉ — script.js
   Handles: Menu + Offers from JSON/localStorage, Particles,
            Modal, Filters, Veg Toggle, Counter, Marquee,
            Scroll animations, 3D Tilt
═══════════════════════════════════════════════════════════ */
'use strict';

// ──────────────────────────────────────────────────────────
// CONFIG
// ──────────────────────────────────────────────────────────
const PHONE = '7416674176';
const LS_MENU_KEY   = 'viraamam_menu';
const LS_OFFERS_KEY = 'viraamam_offers';
const LS_IMG_PREFIX = 'viraamam_img_';

// ──────────────────────────────────────────────────────────
// 1. SCROLL PROGRESS
// ──────────────────────────────────────────────────────────
const scrollProgressBar = document.getElementById('scroll-progress-bar');
function updateScrollProgress() {
  const pct = (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100;
  scrollProgressBar.style.width = `${Math.min(pct, 100)}%`;
}

// ──────────────────────────────────────────────────────────
// 2. NAVBAR
// ──────────────────────────────────────────────────────────
const navbar    = document.getElementById('navbar');
const navToggle = document.getElementById('nav-toggle');
const navLinks  = document.getElementById('nav-links');

function handleNavbarScroll() {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
}

navToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('mobile-open');
  navToggle.classList.toggle('active', open);
  navToggle.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('modal-open', open);
});

navLinks.querySelectorAll('.nav-link').forEach(l => l.addEventListener('click', () => {
  navLinks.classList.remove('mobile-open');
  navToggle.classList.remove('active');
  navToggle.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('modal-open');
}));

// ──────────────────────────────────────────────────────────
// 3. HERO PARTICLES (Canvas)
// ──────────────────────────────────────────────────────────
const canvas = document.getElementById('particle-canvas');
const ctx    = canvas.getContext('2d');
let particles  = [];
let animFrameId = null;
const PARTICLE_COUNT = 22;

function resizeCanvas() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
}

class Particle {
  constructor() { this.reset(true); }
  reset(init = false) {
    this.x       = Math.random() * canvas.width;
    this.y       = init ? Math.random() * canvas.height : canvas.height + 20;
    this.radius  = Math.random() * 4 + 1.5;
    this.speedY  = -(Math.random() * 0.4 + 0.15);
    this.speedX  = (Math.random() - 0.5) * 0.3;
    this.alpha   = 0;
    this.maxAlpha = Math.random() * 0.55 + 0.15;
    this.life    = 0;
    this.maxLife = Math.random() * 300 + 200;
    this.fadeIn  = true;
    const h = Math.random() * 20 + 35, s = Math.random() * 20 + 70, l = Math.random() * 20 + 55;
    this.color = `hsl(${h},${s}%,${l}%)`;
    this.glowRadius = this.radius * (Math.random() * 3 + 3);
  }
  update() {
    this.x += this.speedX; this.y += this.speedY; this.life++;
    if (this.fadeIn && this.alpha < this.maxAlpha) this.alpha += 0.008; else this.fadeIn = false;
    if (this.life > this.maxLife * 0.75) this.alpha -= 0.006;
    if (this.y < -20 || this.alpha <= 0) this.reset();
  }
  draw() {
    ctx.save(); ctx.globalAlpha = Math.max(this.alpha, 0);
    const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.glowRadius);
    g.addColorStop(0, this.color);
    g.addColorStop(0.4, this.color.replace('hsl','hsla').replace(')', ',0.4)'));
    g.addColorStop(1, 'transparent');
    ctx.beginPath(); ctx.arc(this.x, this.y, this.glowRadius, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color; ctx.fill();
    ctx.restore();
  }
}

function initParticles() {
  resizeCanvas();
  particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => { p.update(); p.draw(); });
  animFrameId = requestAnimationFrame(animateParticles);
}

const heroSection = document.getElementById('hero');
const particleObserver = new IntersectionObserver(([e]) => {
  if (e.isIntersecting) { if (!animFrameId) animateParticles(); }
  else { if (animFrameId) { cancelAnimationFrame(animFrameId); animFrameId = null; } }
}, { threshold: 0.05 });

// ──────────────────────────────────────────────────────────
// 4. SECTION FADE-IN
// ──────────────────────────────────────────────────────────
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.1 });
document.querySelectorAll('.section-fade').forEach(el => sectionObserver.observe(el));

// ──────────────────────────────────────────────────────────
// 5. SCROLLING MARQUEE STRIP (top gold bar)
// ──────────────────────────────────────────────────────────
const MARQUEE_ITEMS = [
  { emoji: '☕', label: 'Hot Beverages' },
  { emoji: '🧊', label: 'Iced & Cold' },
  { emoji: '🧋', label: 'Bubble Tea' },
  { emoji: '🥟', label: 'Momos' },
  { emoji: '🍟', label: 'Snacks' },
  { emoji: '🍕', label: 'Pizza' },
  { emoji: '🥪', label: 'Sandwich' },
  { emoji: '🍔', label: 'Burger' },
  { emoji: '🍜', label: 'Maggie' },
  { emoji: '🍳', label: 'Egg Items' },
  { emoji: '🍟', label: 'Fries' },
  { emoji: '✦',  label: 'VIRAAMAM CAFÉ' },
];

function buildMarquee() {
  const track = document.getElementById('marquee-track');
  if (!track) return;
  // Duplicate for seamless loop
  const all = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
  track.innerHTML = all.map(item =>
    `<span class="marquee-item">${item.emoji} ${item.label}</span><span class="marquee-sep" aria-hidden="true">◆</span>`
  ).join('');
}

// Hero internal food ticker
function buildHeroTicker() {
  const el = document.getElementById('hero-ticker-inner');
  if (!el) return;
  const items = MARQUEE_ITEMS.filter(i => i.emoji !== '✦');
  const doubled = [...items, ...items];
  el.innerHTML = doubled.map(item =>
    `<span class="ticker-item">${item.emoji} ${item.label}<span class="ticker-dot">◆</span></span>`
  ).join('');
}

// ──────────────────────────────────────────────────────────
// 6. DATA LOADING (localStorage merge)
// ──────────────────────────────────────────────────────────
let allMenuItems = [];
let allOffers    = [];

async function loadData() {
  try {
    const res  = await fetch('./menu.json');
    const data = await res.json();

    // Support both old array format and new { offers, menu } format
    const baseMenu   = Array.isArray(data) ? data : (data.menu   || []);
    const baseOffers = Array.isArray(data) ? []   : (data.offers || []);

    // Merge with localStorage overrides (from admin)
    const lsMenuRaw   = localStorage.getItem(LS_MENU_KEY);
    const lsOffersRaw = localStorage.getItem(LS_OFFERS_KEY);
    allMenuItems = lsMenuRaw   ? JSON.parse(lsMenuRaw)   : baseMenu;
    allOffers    = lsOffersRaw ? JSON.parse(lsOffersRaw) : baseOffers;

  } catch (err) {
    console.error('Failed to load data:', err);
    allMenuItems = [];
    allOffers    = [];
  }
}

// ──────────────────────────────────────────────────────────
// 7. OFFERS RENDER
// ──────────────────────────────────────────────────────────
function renderOffers() {
  const grid = document.getElementById('offers-grid');
  if (!grid) return;
  if (!allOffers.length) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted)">No offers right now. Check back soon!</p>`;
    return;
  }
  grid.innerHTML = allOffers.map((offer, i) => `
    <div class="offer-card" style="transition-delay:${i * 100}ms">
      <div class="offer-emoji-wrap" aria-hidden="true">${offer.emoji || '🎁'}</div>
      <div class="offer-body">
        <div class="offer-badge-row">
          <span class="offer-badge ${offer.badgeColor || 'gold'}">${offer.badge || 'Offer'}</span>
          <span class="offer-valid">${offer.validUntil || ''}</span>
        </div>
        <h3 class="offer-title">${offer.title}</h3>
        <p class="offer-desc">${offer.description}</p>
      </div>
    </div>
  `).join('');

  // Animate in
  requestAnimationFrame(() => {
    grid.querySelectorAll('.offer-card').forEach((card, i) => {
      setTimeout(() => card.classList.add('card-visible'), i * 110);
    });
  });
}

// ──────────────────────────────────────────────────────────
// 8. MENU RENDER
// ──────────────────────────────────────────────────────────
const menuGrid   = document.getElementById('menu-grid');
const filterBtns = document.querySelectorAll('.filter-btn');
const vegToggle  = document.getElementById('veg-only-toggle');

let currentFilter  = 'All';
let vegOnly        = false;

function getItemImage(item) {
  return localStorage.getItem(`${LS_IMG_PREFIX}${item.id}`) || null;
}

function renderMenu(items) {
  menuGrid.innerHTML = '';
  if (!items.length) {
    menuGrid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--text-muted)"><p style="font-size:2rem;margin-bottom:1rem">🔍</p><p>No items in this category.</p></div>`;
    return;
  }
  const frag = document.createDocumentFragment();
  items.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'menu-card';
    card.setAttribute('role', 'listitem');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `${item.name} — ₹${item.price}`);
    card.dataset.id = item.id;

    const img = getItemImage(item);
    const mediaHtml = img
      ? `<div class="card-img-wrap"><img src="${img}" alt="${item.name}" loading="lazy" /></div>`
      : `<div class="card-img-wrap"><div class="card-emoji-fallback">${item.emoji}</div></div>`;

    const vegClass = item.isVeg ? 'veg' : 'nonveg';

    card.innerHTML = `
      ${mediaHtml}
      <div class="card-body">
        <div class="card-top-row">
          <h3 class="card-name">${item.name}</h3>
          <div class="card-veg-dot ${vegClass}" title="${item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}">
            <div class="veg-inner-dot"></div>
          </div>
        </div>
        <span class="card-category-badge">${item.subcategory || item.category}</span>
        <p class="card-description">${item.description}</p>
        <div class="card-footer">
          <span class="card-price">₹${item.price}</span>
          ${item.isFeatured ? '<span class="card-featured-badge">★ Chef\'s Pick</span>' : '<span class="card-tap-hint"><i class="fa-regular fa-hand-pointer" aria-hidden="true"></i> Tap to order</span>'}
        </div>
      </div>
    `;

    card.addEventListener('click', () => openModal(item));
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(item); } });
    card.addEventListener('mousemove', handle3DTilt);
    card.addEventListener('mouseleave', resetTilt);

    frag.appendChild(card);
  });

  menuGrid.appendChild(frag);

  // Staggered entrance
  menuGrid.querySelectorAll('.menu-card').forEach((card, i) => {
    setTimeout(() => card.classList.add('card-visible'), i * 50);
  });
}

function getFilteredItems() {
  return allMenuItems.filter(item => {
    const catMatch = currentFilter === 'All' || item.category === currentFilter;
    const vegMatch = !vegOnly || item.isVeg;
    return catMatch && vegMatch;
  });
}

// Filter buttons
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.dataset.filter === currentFilter && !vegOnly) return;
    filterBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
    btn.classList.add('active'); btn.setAttribute('aria-pressed', 'true');
    currentFilter = btn.dataset.filter;
    animateOutAndRerender();
  });
});

// Veg toggle
if (vegToggle) {
  vegToggle.addEventListener('change', () => {
    vegOnly = vegToggle.checked;
    animateOutAndRerender();
  });
}

function animateOutAndRerender() {
  menuGrid.querySelectorAll('.menu-card').forEach(c => {
    c.style.opacity = '0'; c.style.transform = 'translateY(20px)';
    c.style.transition = 'opacity 0.22s, transform 0.22s';
  });
  setTimeout(() => renderMenu(getFilteredItems()), 240);
}

// ──────────────────────────────────────────────────────────
// 9. 3D TILT
// ──────────────────────────────────────────────────────────
function handle3DTilt(e) {
  const card = e.currentTarget;
  const rect = card.getBoundingClientRect();
  const dx   = (e.clientX - rect.left - rect.width  / 2) / (rect.width  / 2);
  const dy   = (e.clientY - rect.top  - rect.height / 2) / (rect.height / 2);
  card.style.transform = `perspective(800px) rotateX(${dy * -7}deg) rotateY(${dx * 7}deg) translateY(-8px) scale(1.01)`;
}
function resetTilt(e) { e.currentTarget.style.transform = ''; }

// ──────────────────────────────────────────────────────────
// 10. MODAL
// ──────────────────────────────────────────────────────────
const modal      = document.getElementById('menu-modal');
const modalClose = document.getElementById('modal-close-btn');
const modalMedia = document.getElementById('modal-media');
const modalBadge = document.getElementById('modal-badge');
const modalVeg   = document.getElementById('modal-veg-indicator');
const modalName  = document.getElementById('modal-item-name');
const modalDesc  = document.getElementById('modal-description');
const modalPrice = document.getElementById('modal-price');

let lastFocus = null;

function openModal(item) {
  lastFocus = document.activeElement;

  // Image or emoji
  const img = getItemImage(item);
  if (img) {
    modalMedia.innerHTML = `<img src="${img}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover;" />`;
  } else {
    modalMedia.innerHTML = `<div class="modal-emoji">${item.emoji}</div>`;
  }

  // Content
  const inner = modal.querySelector('.modal-inner') || createModalInner();
  modalBadge.textContent = item.subcategory || item.category;

  modalVeg.textContent  = item.isVeg ? '🟢 Vegetarian' : '🔴 Non-Vegetarian';
  modalVeg.className    = `modal-veg-indicator ${item.isVeg ? 'veg' : 'nonveg'}`;

  modalName.textContent  = item.name;
  modalDesc.textContent  = item.description;
  modalPrice.textContent = `₹${item.price}`;

  modal.classList.add('active');
  modal.removeAttribute('aria-hidden');
  document.body.classList.add('modal-open');
  setTimeout(() => modalClose.focus(), 100);
}

function createModalInner() {
  // Inner already exists in HTML, nothing to create
  return modal.querySelector('.modal-container');
}

function closeModal() {
  modal.classList.remove('active');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  if (lastFocus) lastFocus.focus();
}

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
modal.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); return; }
  if (e.key === 'Tab') {
    const focusable = [...modal.querySelectorAll('button,[href],[tabindex]:not([tabindex="-1"])')];
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

// ──────────────────────────────────────────────────────────
// 11. COUNTER ANIMATION
// ──────────────────────────────────────────────────────────
function animateCounter(el, target, isDecimal) {
  const dur = 2200, start = performance.now();
  function step(ts) {
    const p = Math.min((ts - start) / dur, 1);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = isDecimal ? (target * e).toFixed(1) : Math.floor(target * e);
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = isDecimal ? target.toFixed(1) : target;
  }
  requestAnimationFrame(step);
}

let statsAnimated = false;
const statsObserver = new IntersectionObserver(([e]) => {
  if (e.isIntersecting && !statsAnimated) {
    statsAnimated = true;
    document.querySelectorAll('.stat-number').forEach(el => {
      animateCounter(el, parseFloat(el.dataset.target), el.classList.contains('stat-decimal'));
    });
  }
}, { threshold: 0.3 });
const statsSection = document.getElementById('stats');
if (statsSection) statsObserver.observe(statsSection);

// ──────────────────────────────────────────────────────────
// 12. ACCORDION
// ──────────────────────────────────────────────────────────
document.querySelectorAll('.accordion-header').forEach(h => {
  h.addEventListener('click', () => {
    const expanded = h.getAttribute('aria-expanded') === 'true';
    document.querySelectorAll('.accordion-header').forEach(x => {
      x.setAttribute('aria-expanded', 'false');
      const b = document.getElementById(x.getAttribute('aria-controls'));
      if (b) b.hidden = true;
    });
    if (!expanded) {
      h.setAttribute('aria-expanded', 'true');
      const body = document.getElementById(h.getAttribute('aria-controls'));
      if (body) body.hidden = false;
    }
  });
});

// ──────────────────────────────────────────────────────────
// 13. SMOOTH SCROLL
// ──────────────────────────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', function(e) {
    const t = document.querySelector(this.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// ──────────────────────────────────────────────────────────
// 14. WINDOW EVENTS (throttled)
// ──────────────────────────────────────────────────────────
let scrollTick = false, resizeTick = false;
window.addEventListener('scroll', () => {
  if (!scrollTick) {
    requestAnimationFrame(() => { updateScrollProgress(); handleNavbarScroll(); scrollTick = false; });
    scrollTick = true;
  }
}, { passive: true });
window.addEventListener('resize', () => {
  if (!resizeTick) {
    requestAnimationFrame(() => { resizeCanvas(); resizeTick = false; });
    resizeTick = true;
  }
}, { passive: true });

// ──────────────────────────────────────────────────────────
// 15. INIT
// ──────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  buildMarquee();
  buildHeroTicker();
  initParticles();
  particleObserver.observe(heroSection);
  handleNavbarScroll();
  updateScrollProgress();

  await loadData();
  renderOffers();
  renderMenu(allMenuItems);
});
