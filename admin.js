/* ═══════════════════════════════════════════════════════════
   VIRAAMAM CAFÉ — admin.js
   Full admin control panel logic:
   Login · Menu CRUD · Offer CRUD · Image upload · Export
═══════════════════════════════════════════════════════════ */
'use strict';

// ──────────────────────────────────────────────────────────
// CONSTANTS
// ──────────────────────────────────────────────────────────
const LS_MENU_KEY      = 'viraamam_menu';
const LS_OFFERS_KEY    = 'viraamam_offers';
const LS_IMG_PREFIX    = 'viraamam_img_';
const LS_CREDS_KEY     = 'viraamam_admin_creds';
const LS_SESSION_KEY   = 'viraamam_admin_session';

const ITEMS_PER_PAGE   = 15;

// ──────────────────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────────────────
let menuItems    = [];
let offers       = [];
let filteredItems = [];
let currentPage  = 1;
let editingItemId   = null;
let editingOfferId  = null;
let pendingImgData  = null;   // base64 for new upload
let confirmCallback = null;

// ──────────────────────────────────────────────────────────
// AUTH
// ──────────────────────────────────────────────────────────
function getCredentials() {
  const raw = localStorage.getItem(LS_CREDS_KEY);
  if (raw) return JSON.parse(raw);
  // Defaults
  return { username: 'admin', password: 'viraamam@2025' };
}

function isLoggedIn() {
  return sessionStorage.getItem(LS_SESSION_KEY) === 'true';
}

function doLogin(username, password) {
  const creds = getCredentials();
  return username.trim() === creds.username && password === creds.password;
}

function doLogout() {
  sessionStorage.removeItem(LS_SESSION_KEY);
  window.location.reload();
}

// ──────────────────────────────────────────────────────────
// DATA LAYER
// ──────────────────────────────────────────────────────────
async function loadData() {
  // Try localStorage first (admin edits), fall back to menu.json
  const lsMenu   = localStorage.getItem(LS_MENU_KEY);
  const lsOffers = localStorage.getItem(LS_OFFERS_KEY);

  if (lsMenu && lsOffers) {
    menuItems = JSON.parse(lsMenu);
    offers    = JSON.parse(lsOffers);
    return;
  }

  try {
    const res  = await fetch('./menu.json');
    const data = await res.json();
    const base     = Array.isArray(data) ? data   : (data.menu   || []);
    const baseOffs = Array.isArray(data) ? []     : (data.offers || []);
    menuItems = lsMenu   ? JSON.parse(lsMenu)   : base;
    offers    = lsOffers ? JSON.parse(lsOffers) : baseOffs;
  } catch {
    menuItems = [];
    offers    = [];
    showToast('Could not load menu.json', 'error');
  }
}

function saveMenu() {
  localStorage.setItem(LS_MENU_KEY, JSON.stringify(menuItems));
}

function saveOffers() {
  localStorage.setItem(LS_OFFERS_KEY, JSON.stringify(offers));
}

function nextId(arr) {
  return arr.length ? Math.max(...arr.map(i => i.id || 0)) + 1 : 1;
}

function getItemImage(id) {
  return localStorage.getItem(`${LS_IMG_PREFIX}${id}`);
}

function setItemImage(id, base64) {
  localStorage.setItem(`${LS_IMG_PREFIX}${id}`, base64);
}

function removeItemImage(id) {
  localStorage.removeItem(`${LS_IMG_PREFIX}${id}`);
}

// ──────────────────────────────────────────────────────────
// TOAST
// ──────────────────────────────────────────────────────────
const toastContainer = document.getElementById('toast-container');

function showToast(message, type = 'info') {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type]} toast-icon"></i><span>${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}

// ──────────────────────────────────────────────────────────
// CONFIRM DIALOG
// ──────────────────────────────────────────────────────────
const confirmOverlay = document.getElementById('confirm-overlay');
const confirmTitle   = document.getElementById('confirm-title');
const confirmMsg     = document.getElementById('confirm-message');
const confirmOkBtn   = document.getElementById('confirm-ok');
const confirmCancelBtn = document.getElementById('confirm-cancel');

function showConfirm(title, message, onConfirm) {
  confirmTitle.textContent   = title;
  confirmMsg.textContent     = message;
  confirmCallback            = onConfirm;
  confirmOverlay.classList.add('active');
  confirmOverlay.removeAttribute('aria-hidden');
}

confirmOkBtn.addEventListener('click', () => {
  confirmOverlay.classList.remove('active');
  confirmOverlay.setAttribute('aria-hidden', 'true');
  if (confirmCallback) confirmCallback();
  confirmCallback = null;
});

confirmCancelBtn.addEventListener('click', () => {
  confirmOverlay.classList.remove('active');
  confirmOverlay.setAttribute('aria-hidden', 'true');
  confirmCallback = null;
});

// ──────────────────────────────────────────────────────────
// TABS
// ──────────────────────────────────────────────────────────
const tabTitles = {
  dashboard:  'Dashboard',
  'menu-items': 'Menu Items',
  offers:     'Offers & Deals',
  settings:   'Settings',
};

function switchTab(name) {
  document.querySelectorAll('.sidebar-nav-item[data-tab]').forEach(b => b.classList.remove('active'));
  document.querySelector(`.sidebar-nav-item[data-tab="${name}"]`)?.classList.add('active');
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
  document.getElementById(`tab-${name}`)?.classList.add('active');
  document.getElementById('topbar-title').textContent = tabTitles[name] || name;
}

document.querySelectorAll('.sidebar-nav-item[data-tab]').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// ──────────────────────────────────────────────────────────
// DASHBOARD
// ──────────────────────────────────────────────────────────
function renderDashboard() {
  document.getElementById('dash-total').textContent    = menuItems.length;
  document.getElementById('dash-veg').textContent      = menuItems.filter(i => i.isVeg).length;
  document.getElementById('dash-featured').textContent = menuItems.filter(i => i.isFeatured).length;
  document.getElementById('dash-offers').textContent   = offers.length;

  // sidebar badges
  document.getElementById('sidebar-item-count').textContent  = menuItems.length;
  document.getElementById('sidebar-offer-count').textContent = offers.length;

  // Category breakdown
  const cats = {};
  menuItems.forEach(i => { cats[i.category] = (cats[i.category] || 0) + 1; });
  const bd = document.getElementById('category-breakdown');
  bd.innerHTML = Object.entries(cats).sort((a,b) => b[1]-a[1]).map(([cat, count]) => {
    const pct = Math.round((count / menuItems.length) * 100);
    return `
      <div style="display:flex;align-items:center;gap:0.75rem">
        <span style="font-size:0.8rem;color:var(--cream-dim);width:140px;flex-shrink:0">${cat}</span>
        <div style="flex:1;height:6px;background:var(--black-card2);border-radius:var(--radius-full);overflow:hidden">
          <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,var(--gold-dark),var(--gold));border-radius:var(--radius-full);transition:width 1s ease"></div>
        </div>
        <span style="font-size:0.75rem;color:var(--text-muted);width:40px;text-align:right">${count}</span>
      </div>
    `;
  }).join('');

  // Storage
  try {
    let bytes = 0;
    for (let k in localStorage) bytes += (localStorage[k]?.length || 0) * 2;
    const kb = (bytes / 1024).toFixed(1);
    document.getElementById('storage-used').textContent = `${kb} KB`;
  } catch {}
}

// ──────────────────────────────────────────────────────────
// ITEMS TABLE
// ──────────────────────────────────────────────────────────
function buildCategoryFilter() {
  const sel = document.getElementById('items-cat-filter');
  const cats = [...new Set(menuItems.map(i => i.category))].sort();
  const curr = sel.value;
  sel.innerHTML = `<option value="All">All Categories</option>` +
    cats.map(c => `<option${c === curr ? ' selected' : ''}>${c}</option>`).join('');
}

function applyItemsFilter() {
  const q   = (document.getElementById('items-search')?.value || '').toLowerCase().trim();
  const cat = document.getElementById('items-cat-filter')?.value || 'All';
  filteredItems = menuItems.filter(item => {
    const catOk = cat === 'All' || item.category === cat;
    const qOk   = !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    return catOk && qOk;
  });
  currentPage = 1;
  renderItemsTable();
}

function renderItemsTable() {
  const tbody  = document.getElementById('items-table-body');
  const label  = document.getElementById('items-count-label');
  const pagDiv = document.getElementById('items-pagination');

  const total = filteredItems.length;
  const pages = Math.ceil(total / ITEMS_PER_PAGE);
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const page  = filteredItems.slice(start, start + ITEMS_PER_PAGE);

  label.textContent = `Showing ${page.length} of ${total} items`;

  if (!page.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="table-no-items">No items found.</td></tr>`;
    pagDiv.innerHTML = '';
    return;
  }

  tbody.innerHTML = page.map(item => {
    const img = getItemImage(item.id);
    const thumb = img
      ? `<div class="table-thumb"><img src="${img}" alt="${item.name}" /></div>`
      : `<div class="table-thumb">${item.emoji}</div>`;

    return `
      <tr>
        <td>${thumb}</td>
        <td>
          <div class="table-item-name">${item.name}</div>
          <div class="table-item-sub">${item.description.slice(0, 45)}${item.description.length > 45 ? '…' : ''}</div>
        </td>
        <td>
          <span class="table-badge badge-cat">${item.category}</span><br>
          <span style="font-size:0.72rem;color:var(--text-muted)">${item.subcategory || ''}</span>
        </td>
        <td class="table-price">₹${item.price}</td>
        <td><span class="table-badge ${item.isVeg ? 'badge-veg' : 'badge-nonveg'}">${item.isVeg ? '🟢 Veg' : '🔴 Non'}</span></td>
        <td>${item.isFeatured ? '<span class="table-badge badge-feat">★ Pick</span>' : '<span style="color:var(--text-muted);font-size:0.8rem">—</span>'}</td>
        <td class="table-actions">
          <button class="btn btn-outline btn-sm btn-icon" onclick="openEditItem(${item.id})" title="Edit item" aria-label="Edit ${item.name}">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="btn btn-danger btn-sm btn-icon" onclick="deleteItem(${item.id})" title="Delete item" aria-label="Delete ${item.name}">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  // Pagination
  if (pages <= 1) { pagDiv.innerHTML = ''; return; }
  pagDiv.innerHTML = `
    <span style="font-size:0.8rem;color:var(--text-muted)">Page ${currentPage} of ${pages}</span>
    <div style="display:flex;gap:0.5rem">
      <button class="btn btn-outline btn-sm" onclick="goPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled style="opacity:0.4"' : ''}>
        <i class="fa-solid fa-chevron-left"></i>
      </button>
      <button class="btn btn-outline btn-sm" onclick="goPage(${currentPage + 1})" ${currentPage === pages ? 'disabled style="opacity:0.4"' : ''}>
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </div>
  `;
}

window.goPage = function(page) {
  const pages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);
  if (page < 1 || page > pages) return;
  currentPage = page;
  renderItemsTable();
};

// ──────────────────────────────────────────────────────────
// ITEM DRAWER — OPEN / CLOSE
// ──────────────────────────────────────────────────────────
const itemDrawerOverlay = document.getElementById('item-drawer-overlay');

function openAddItem() {
  editingItemId = null;
  pendingImgData = null;
  document.getElementById('drawer-title').textContent = 'Add Menu Item';
  clearItemForm();
  itemDrawerOverlay.classList.add('active');
  itemDrawerOverlay.removeAttribute('aria-hidden');
  document.getElementById('item-name').focus();
}

window.openEditItem = function(id) {
  const item = menuItems.find(i => i.id === id);
  if (!item) return;
  editingItemId = id;
  pendingImgData = null;
  document.getElementById('drawer-title').textContent = 'Edit Menu Item';
  populateItemForm(item);
  itemDrawerOverlay.classList.add('active');
  itemDrawerOverlay.removeAttribute('aria-hidden');
  document.getElementById('item-name').focus();
};

function closeItemDrawer() {
  itemDrawerOverlay.classList.remove('active');
  itemDrawerOverlay.setAttribute('aria-hidden', 'true');
  editingItemId  = null;
  pendingImgData = null;
}

function clearItemForm() {
  document.getElementById('edit-item-id').value    = '';
  document.getElementById('item-emoji').value      = '';
  document.getElementById('item-name').value       = '';
  document.getElementById('item-desc').value       = '';
  document.getElementById('item-price').value      = '';
  document.getElementById('item-category').value   = '';
  document.getElementById('item-subcategory').value = '';
  document.getElementById('item-isveg').checked    = true;
  document.getElementById('item-featured').checked = false;
  resetImgUpload(null);
}

function populateItemForm(item) {
  document.getElementById('edit-item-id').value     = item.id;
  document.getElementById('item-emoji').value       = item.emoji || '';
  document.getElementById('item-name').value        = item.name;
  document.getElementById('item-desc').value        = item.description;
  document.getElementById('item-price').value       = item.price;
  document.getElementById('item-category').value    = item.category;
  document.getElementById('item-subcategory').value = item.subcategory || '';
  document.getElementById('item-isveg').checked     = item.isVeg !== false;
  document.getElementById('item-featured').checked  = !!item.isFeatured;
  const existingImg = getItemImage(item.id);
  resetImgUpload(existingImg);
}

function resetImgUpload(imgSrc) {
  const area     = document.getElementById('img-upload-area');
  const preview  = document.getElementById('img-preview-el');
  const ph       = document.getElementById('img-placeholder');
  const removeBtn = document.getElementById('img-remove-btn');
  if (imgSrc) {
    preview.src       = imgSrc;
    preview.style.display = 'block';
    ph.style.display  = 'none';
    removeBtn.style.display = 'flex';
    area.classList.add('has-image');
  } else {
    preview.src       = '';
    preview.style.display = 'none';
    ph.style.display  = 'block';
    removeBtn.style.display = 'none';
    area.classList.remove('has-image');
  }
}

// ──────────────────────────────────────────────────────────
// IMAGE UPLOAD
// ──────────────────────────────────────────────────────────
document.getElementById('item-img-input').addEventListener('change', function() {
  const file = this.files[0];
  if (!file) return;
  if (file.size > 2.5 * 1024 * 1024) { showToast('Image too large (max 2MB)', 'error'); return; }
  const reader = new FileReader();
  reader.onload = e => {
    pendingImgData = e.target.result;
    resetImgUpload(pendingImgData);
  };
  reader.readAsDataURL(file);
});

document.getElementById('img-remove-btn').addEventListener('click', () => {
  pendingImgData = null;
  document.getElementById('item-img-input').value = '';
  if (editingItemId) removeItemImage(editingItemId);
  resetImgUpload(null);
});

// ──────────────────────────────────────────────────────────
// SAVE ITEM
// ──────────────────────────────────────────────────────────
function saveItem() {
  const emoji    = document.getElementById('item-emoji').value.trim();
  const name     = document.getElementById('item-name').value.trim();
  const desc     = document.getElementById('item-desc').value.trim();
  const priceStr = document.getElementById('item-price').value.trim();
  const category = document.getElementById('item-category').value;
  const subcat   = document.getElementById('item-subcategory').value.trim();
  const isVeg    = document.getElementById('item-isveg').checked;
  const featured = document.getElementById('item-featured').checked;

  if (!name)     { showToast('Item name is required', 'error'); return; }
  if (!desc)     { showToast('Description is required', 'error'); return; }
  if (!priceStr) { showToast('Price is required', 'error'); return; }
  if (!category) { showToast('Category is required', 'error'); return; }

  const price = parseInt(priceStr, 10);
  if (isNaN(price) || price < 1) { showToast('Enter a valid price', 'error'); return; }

  if (editingItemId !== null) {
    // Update
    const idx = menuItems.findIndex(i => i.id === editingItemId);
    if (idx === -1) return;
    menuItems[idx] = { ...menuItems[idx], emoji: emoji || menuItems[idx].emoji, name, description: desc, price, category, subcategory: subcat, isVeg, isFeatured: featured };
    if (pendingImgData) setItemImage(editingItemId, pendingImgData);
    showToast(`"${name}" updated successfully`, 'success');
  } else {
    // Add
    const id = nextId(menuItems);
    menuItems.push({ id, emoji: emoji || '🍽️', name, description: desc, price, category, subcategory: subcat, isVeg, isFeatured: featured, image: null });
    if (pendingImgData) setItemImage(id, pendingImgData);
    showToast(`"${name}" added to menu`, 'success');
  }

  saveMenu();
  closeItemDrawer();
  applyItemsFilter();
  renderDashboard();
}

// ──────────────────────────────────────────────────────────
// DELETE ITEM
// ──────────────────────────────────────────────────────────
window.deleteItem = function(id) {
  const item = menuItems.find(i => i.id === id);
  if (!item) return;
  showConfirm('Delete Item', `Are you sure you want to permanently delete "${item.name}"? This cannot be undone.`, () => {
    menuItems = menuItems.filter(i => i.id !== id);
    removeItemImage(id);
    saveMenu();
    applyItemsFilter();
    renderDashboard();
    showToast(`"${item.name}" deleted`, 'success');
  });
};

// ──────────────────────────────────────────────────────────
// OFFERS CRUD
// ──────────────────────────────────────────────────────────
function renderOffersAdmin() {
  const grid  = document.getElementById('offers-admin-grid');
  const label = document.getElementById('offers-count-label');
  label.textContent = `${offers.length} offer${offers.length !== 1 ? 's' : ''}`;

  if (!offers.length) {
    grid.innerHTML = `<div style="text-align:center;padding:3rem;color:var(--text-muted)"><p style="font-size:1.5rem;margin-bottom:0.5rem">🎁</p><p>No offers yet. Click "Add Offer" to create one.</p></div>`;
    return;
  }

  const COLORS = { gold: '#c9a84c', red: '#e05252', blue: '#4c7fcf', green: '#4caf6e' };

  grid.innerHTML = offers.map(offer => `
    <div class="offer-admin-card">
      <div class="offer-admin-emoji">${offer.emoji || '🎁'}</div>
      <div class="offer-admin-body">
        <div class="offer-admin-title">${offer.title}</div>
        <div class="offer-admin-desc">${offer.description}</div>
        <div class="offer-admin-meta">
          <span class="table-badge" style="background:rgba(${hexToRgb(COLORS[offer.badgeColor]||COLORS.gold)},0.15);border:1px solid rgba(${hexToRgb(COLORS[offer.badgeColor]||COLORS.gold)},0.4);color:${COLORS[offer.badgeColor]||COLORS.gold}">${offer.badge}</span>
          ${offer.validUntil ? `<span style="font-size:0.72rem;color:var(--text-muted)">🕐 ${offer.validUntil}</span>` : ''}
        </div>
      </div>
      <div class="offer-admin-actions">
        <button class="btn btn-outline btn-sm btn-icon" onclick="openEditOffer('${offer.id}')" title="Edit">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="btn btn-danger btn-sm btn-icon" onclick="deleteOffer('${offer.id}')" title="Delete">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    </div>
  `).join('');
}

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
  return `${r},${g},${b}`;
}

const offerDrawerOverlay = document.getElementById('offer-drawer-overlay');

function openAddOffer() {
  editingOfferId = null;
  document.getElementById('offer-drawer-title').textContent = 'Add Offer';
  clearOfferForm();
  offerDrawerOverlay.classList.add('active');
  offerDrawerOverlay.removeAttribute('aria-hidden');
}

window.openEditOffer = function(id) {
  const offer = offers.find(o => o.id === id);
  if (!offer) return;
  editingOfferId = id;
  document.getElementById('offer-drawer-title').textContent = 'Edit Offer';
  document.getElementById('edit-offer-id').value      = id;
  document.getElementById('offer-emoji').value        = offer.emoji || '🎁';
  document.getElementById('offer-title').value        = offer.title;
  document.getElementById('offer-desc').value         = offer.description;
  document.getElementById('offer-badge').value        = offer.badge || '';
  document.getElementById('offer-badge-color').value  = offer.badgeColor || 'gold';
  document.getElementById('offer-valid').value        = offer.validUntil || '';
  offerDrawerOverlay.classList.add('active');
  offerDrawerOverlay.removeAttribute('aria-hidden');
};

function clearOfferForm() {
  document.getElementById('edit-offer-id').value     = '';
  document.getElementById('offer-emoji').value       = '🎁';
  document.getElementById('offer-title').value       = '';
  document.getElementById('offer-desc').value        = '';
  document.getElementById('offer-badge').value       = '';
  document.getElementById('offer-badge-color').value = 'gold';
  document.getElementById('offer-valid').value       = '';
}

function closeOfferDrawer() {
  offerDrawerOverlay.classList.remove('active');
  offerDrawerOverlay.setAttribute('aria-hidden', 'true');
  editingOfferId = null;
}

function saveOffer() {
  const emoji   = document.getElementById('offer-emoji').value.trim();
  const title   = document.getElementById('offer-title').value.trim();
  const desc    = document.getElementById('offer-desc').value.trim();
  const badge   = document.getElementById('offer-badge').value.trim();
  const color   = document.getElementById('offer-badge-color').value;
  const valid   = document.getElementById('offer-valid').value.trim();

  if (!title) { showToast('Offer title is required', 'error'); return; }
  if (!desc)  { showToast('Description is required', 'error'); return; }

  if (editingOfferId) {
    const idx = offers.findIndex(o => o.id === editingOfferId);
    if (idx === -1) return;
    offers[idx] = { ...offers[idx], emoji, title, description: desc, badge, badgeColor: color, validUntil: valid };
    showToast(`Offer "${title}" updated`, 'success');
  } else {
    offers.push({ id: `o${Date.now()}`, emoji, title, description: desc, badge, badgeColor: color, validUntil: valid });
    showToast(`Offer "${title}" added`, 'success');
  }

  saveOffers();
  closeOfferDrawer();
  renderOffersAdmin();
  renderDashboard();
}

window.deleteOffer = function(id) {
  const offer = offers.find(o => o.id === id);
  if (!offer) return;
  showConfirm('Delete Offer', `Delete "${offer.title}"? This cannot be undone.`, () => {
    offers = offers.filter(o => o.id !== id);
    saveOffers();
    renderOffersAdmin();
    renderDashboard();
    showToast(`Offer deleted`, 'success');
  });
};

// ──────────────────────────────────────────────────────────
// SETTINGS
// ──────────────────────────────────────────────────────────
document.getElementById('change-pw-form').addEventListener('submit', function(e) {
  e.preventDefault();
  const curr    = document.getElementById('current-pw').value;
  const newPw   = document.getElementById('new-pw').value;
  const confirm = document.getElementById('confirm-pw').value;
  const creds   = getCredentials();

  if (curr !== creds.password) { showToast('Current password is incorrect', 'error'); return; }
  if (newPw.length < 8)        { showToast('New password must be at least 8 characters', 'error'); return; }
  if (newPw !== confirm)       { showToast('Passwords do not match', 'error'); return; }

  localStorage.setItem(LS_CREDS_KEY, JSON.stringify({ ...creds, password: newPw }));
  this.reset();
  showToast('Password updated successfully', 'success');
});

// Export
document.getElementById('export-btn').addEventListener('click', () => {
  const data = JSON.stringify({ menu: menuItems, offers }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'menu.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('menu.json downloaded', 'success');
});

// Reset
document.getElementById('reset-btn').addEventListener('click', () => {
  showConfirm(
    'Reset to Default',
    'This will delete ALL admin changes, custom images, and offers modifications. Data will reload from menu.json.',
    async () => {
      // Remove all viraamam keys
      const keys = Object.keys(localStorage).filter(k => k.startsWith('viraamam_'));
      keys.forEach(k => localStorage.removeItem(k));
      await loadData();
      saveMenu();
      saveOffers();
      applyItemsFilter();
      renderOffersAdmin();
      renderDashboard();
      showToast('Reset to defaults successfully', 'success');
    }
  );
});

// ──────────────────────────────────────────────────────────
// LOGIN UI
// ──────────────────────────────────────────────────────────
document.getElementById('login-form').addEventListener('submit', function(e) {
  e.preventDefault();
  const username = document.getElementById('admin-username').value;
  const password = document.getElementById('admin-password').value;
  const errorEl  = document.getElementById('login-error');
  const btn      = document.getElementById('login-btn');

  btn.disabled = true;
  btn.textContent = 'Signing in…';

  setTimeout(() => {
    if (doLogin(username, password)) {
      sessionStorage.setItem(LS_SESSION_KEY, 'true');
      errorEl.classList.remove('show');
      initAdminApp();
    } else {
      errorEl.classList.add('show');
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-lock-open"></i> Sign In';
      document.getElementById('admin-password').focus();
    }
  }, 600);
});

// Toggle password visibility
document.getElementById('toggle-pw').addEventListener('click', function() {
  const pw   = document.getElementById('admin-password');
  const icon = document.getElementById('toggle-pw-icon');
  const show = pw.type === 'password';
  pw.type = show ? 'text' : 'password';
  icon.className = show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
});

// Logout
document.getElementById('logout-btn').addEventListener('click', doLogout);

// ──────────────────────────────────────────────────────────
// DRAWER BUTTON EVENTS
// ──────────────────────────────────────────────────────────
document.getElementById('add-item-btn').addEventListener('click', openAddItem);
document.getElementById('drawer-save-btn').addEventListener('click', saveItem);
document.getElementById('drawer-close-btn').addEventListener('click', closeItemDrawer);
document.getElementById('drawer-cancel-btn').addEventListener('click', closeItemDrawer);
itemDrawerOverlay.addEventListener('click', e => { if (e.target === itemDrawerOverlay) closeItemDrawer(); });
itemDrawerOverlay.addEventListener('keydown', e => { if (e.key === 'Escape') closeItemDrawer(); });

document.getElementById('add-offer-btn').addEventListener('click', openAddOffer);
document.getElementById('offer-drawer-save').addEventListener('click', saveOffer);
document.getElementById('offer-drawer-close').addEventListener('click', closeOfferDrawer);
document.getElementById('offer-drawer-cancel').addEventListener('click', closeOfferDrawer);
offerDrawerOverlay.addEventListener('click', e => { if (e.target === offerDrawerOverlay) closeOfferDrawer(); });
offerDrawerOverlay.addEventListener('keydown', e => { if (e.key === 'Escape') closeOfferDrawer(); });

// Search & filter
document.getElementById('items-search')?.addEventListener('input', applyItemsFilter);
document.getElementById('items-cat-filter')?.addEventListener('change', applyItemsFilter);

// Sidebar mobile toggle
const sidebarToggleBtn = document.getElementById('sidebar-toggle');
const sidebarEl        = document.getElementById('admin-sidebar');
sidebarToggleBtn.addEventListener('click', () => sidebarEl.classList.toggle('open'));

// ──────────────────────────────────────────────────────────
// RESPONSIVE SIDEBAR
// ──────────────────────────────────────────────────────────
function checkMobile() {
  const mobile = window.innerWidth <= 768;
  sidebarToggleBtn.style.display = mobile ? 'flex' : 'none';
}
window.addEventListener('resize', checkMobile, { passive: true });
checkMobile();

// ──────────────────────────────────────────────────────────
// INIT
// ──────────────────────────────────────────────────────────
async function initAdminApp() {
  document.getElementById('login-screen').style.display = 'none';
  const app = document.getElementById('admin-app');
  app.classList.add('visible');

  await loadData();

  const creds = getCredentials();
  document.getElementById('user-name-display').textContent = creds.username;
  document.getElementById('user-avatar').textContent = creds.username.charAt(0).toUpperCase();

  buildCategoryFilter();
  applyItemsFilter();
  renderOffersAdmin();
  renderDashboard();
  switchTab('dashboard');
}

// ──────────────────────────────────────────────────────────
// BOOT
// ──────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (isLoggedIn()) {
    initAdminApp();
  }
  // Login screen is visible by default — nothing else needed
});
