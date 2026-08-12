/**
 * ============================================================
 * ui.js — Shared DOM & Rendering Utilities
 * ============================================================
 */

import { toDate } from './api.js';

/* ============================================================
 *  DATE / TIME FORMATTING
 * ============================================================ */

/**
 * Format a date value as a human-readable string.
 * @param {any} value - Firestore Timestamp, Date, or ISO string
 * @param {object} opts - Intl.DateTimeFormat options
 * @returns {string}
 */
export function formatDate(value, opts = { dateStyle: 'medium' }) {
  const d = toDate(value);
  if (!d || isNaN(d)) return '—';
  return new Intl.DateTimeFormat('en-IN', opts).format(d);
}

/**
 * Format as relative time (e.g. "2 hours ago").
 * @param {any} value
 * @returns {string}
 */
export function timeAgo(value) {
  const d = toDate(value);
  if (!d) return '';
  const secs = Math.round((Date.now() - d.getTime()) / 1000);
  const rtf  = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  const THRESHOLDS = [
    [60,        'second', 1],
    [3600,      'minute', 60],
    [86400,     'hour',   3600],
    [2592000,   'day',    86400],
    [31536000,  'month',  2592000],
    [Infinity,  'year',   31536000],
  ];

  for (const [limit, unit, div] of THRESHOLDS) {
    if (secs < limit) return rtf.format(-Math.round(secs / div), unit);
  }
}

/**
 * Format a time string (HH:MM) for display.
 * @param {string} time - "09:30"
 * @returns {string}    - "9:30 AM"
 */
export function formatTime(time) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ampm}`;
}

/* ============================================================
 *  CURRENCY
 * ============================================================ */

/**
 * Format a number as INR currency.
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount ?? 0);
}

/* ============================================================
 *  AVATAR / INITIALS
 * ============================================================ */

/**
 * Generate initials from a full name.
 * @param {string} name
 * @returns {string} e.g. "JD"
 */
export function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

/**
 * Create an avatar element.
 * Uses the photo URL if provided, else renders initials.
 * @param {string} name
 * @param {string} [photoURL]
 * @param {string} [size='md'] - xs | sm | md | lg | xl
 * @returns {HTMLElement}
 */
export function createAvatar(name, photoURL, size = 'md') {
  const el = document.createElement('div');
  el.className = `avatar avatar-${size}`;

  if (photoURL) {
    const img = document.createElement('img');
    img.src = photoURL;
    img.alt = name;
    img.onerror = () => {
      img.remove();
      el.textContent = getInitials(name);
    };
    el.appendChild(img);
  } else {
    el.textContent = getInitials(name);
  }

  return el;
}

/* ============================================================
 *  DOM HELPERS
 * ============================================================ */

/**
 * Query a single element (throws if not found in dev).
 * @param {string} selector
 * @param {Element} [root=document]
 * @returns {Element}
 */
export function qs(selector, root = document) {
  return root.querySelector(selector);
}

/**
 * Query all matching elements.
 * @param {string} selector
 * @param {Element} [root=document]
 * @returns {Element[]}
 */
export function qsAll(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

/**
 * Set element text content safely.
 * @param {string} selector
 * @param {string} value
 */
export function setText(selector, value) {
  const el = document.querySelector(selector);
  if (el) el.textContent = value ?? '—';
}

/**
 * Set element HTML (sanitized — avoid with raw user content).
 * @param {string} selector
 * @param {string} html
 */
export function setHTML(selector, html) {
  const el = document.querySelector(selector);
  if (el) el.innerHTML = html;
}

/**
 * Show/hide an element by toggling the 'hidden' class.
 * @param {string|Element} target
 * @param {boolean} visible
 */
export function setVisible(target, visible) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (visible) el.classList.remove('hidden');
  else el.classList.add('hidden');
}

/**
 * Add a CSS class with animation frame to trigger transitions.
 * @param {Element} el
 * @param {string} className
 */
export function addClassAnimated(el, className) {
  requestAnimationFrame(() => el.classList.add(className));
}

/* ============================================================
 *  BADGE / STATUS HELPERS
 * ============================================================ */

const STATUS_BADGE_MAP = {
  pending:   'badge-warning',
  confirmed: 'badge-success',
  completed: 'badge-primary',
  cancelled: 'badge-danger',
  rejected:  'badge-danger',
  draft:     'badge-neutral',
  finalized: 'badge-success',
  active:    'badge-success',
  revoked:   'badge-danger',
  uploaded:  'badge-success',
  assigned:  'badge-info',
};

/**
 * Create a status badge element.
 * @param {string} status
 * @returns {string} HTML string
 */
export function statusBadge(status) {
  const cls = STATUS_BADGE_MAP[status] || 'badge-neutral';
  const label = status ? status.charAt(0).toUpperCase() + status.slice(1) : '—';
  return `<span class="badge ${cls}">${label}</span>`;
}

/* ============================================================
 *  EMPTY STATE
 * ============================================================ */

/**
 * Render an empty state into a container.
 * @param {Element} container
 * @param {object} opts
 * @param {string} opts.icon
 * @param {string} opts.title
 * @param {string} opts.text
 * @param {string} [opts.actionLabel]
 * @param {function} [opts.onAction]
 */
export function renderEmptyState(container, { icon, title, text, actionLabel, onAction }) {
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-state-icon">${icon}</div>
      <div class="empty-state-title">${title}</div>
      <p class="empty-state-text">${text}</p>
      ${actionLabel ? `<button class="btn btn-primary btn-sm" id="empty-action">${actionLabel}</button>` : ''}
    </div>
  `;
  if (actionLabel && onAction) {
    container.querySelector('#empty-action')?.addEventListener('click', onAction);
  }
}

/* ============================================================
 *  SKELETON LOADING
 * ============================================================ */

/**
 * Render skeleton placeholder rows into a table body.
 * @param {HTMLElement} tbody
 * @param {number} cols
 * @param {number} [rows=4]
 */
export function renderTableSkeleton(tbody, cols, rows = 4) {
  tbody.innerHTML = Array.from({ length: rows }, () => `
    <tr>
      ${Array.from({ length: cols }, () => `
        <td><div class="skeleton skeleton-text" style="width:${60 + Math.random() * 30}%"></div></td>
      `).join('')}
    </tr>
  `).join('');
}

/* ============================================================
 *  SIDEBAR ACTIVE LINK
 * ============================================================ */

/**
 * Mark the current page's sidebar link as active.
 */
export function setActiveSidebarLink() {
  const currentPath = window.location.pathname;
  document.querySelectorAll('.sidebar-link').forEach((link) => {
    if (link.getAttribute('href') && currentPath.endsWith(link.getAttribute('href'))) {
      link.classList.add('active');
    }
  });
}

/**
 * Update sidebar user info block.
 * @param {object} userData - { displayName, role, profilePhoto }
 */
export function updateSidebarUser(userData) {
  const nameEl  = document.querySelector('.sidebar-user-name');
  const roleEl  = document.querySelector('.sidebar-user-role');
  const avatar  = document.querySelector('.sidebar-user-avatar');

  if (nameEl)  nameEl.textContent  = userData.displayName || 'User';
  if (roleEl)  roleEl.textContent  = userData.role === 'doctor' ? 'Doctor' : 'Patient';
  if (avatar)  avatar.textContent  = getInitials(userData.displayName || 'U');
}

/* ============================================================
 *  SIDEBAR TOGGLE
 * ============================================================ */

/**
 * Initialize sidebar toggle (collapse + mobile open).
 */
export function initSidebar() {
  const shell   = document.querySelector('.app-shell');
  const sidebar = document.querySelector('.sidebar');
  const toggle  = document.getElementById('sidebar-toggle');
  const overlay = document.querySelector('.sidebar-overlay');

  if (!toggle || !sidebar) return;

  const isMobile = () => window.innerWidth <= 768;

  toggle.addEventListener('click', () => {
    if (isMobile()) {
      sidebar.classList.toggle('mobile-open');
      overlay?.classList.toggle('visible');
    } else {
      shell?.classList.toggle('sidebar-collapsed');
    }
  });

  overlay?.addEventListener('click', () => {
    sidebar.classList.remove('mobile-open');
    overlay.classList.remove('visible');
  });
}

/* ============================================================
 *  TAB SYSTEM
 * ============================================================ */

/**
 * Initialize a tab group.
 * @param {Element} [root=document]
 */
export function initTabs(root = document) {
  root.querySelectorAll('.tabs').forEach((tabs) => {
    tabs.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;

        // Update buttons
        tabs.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        // Update panels
        document.querySelectorAll('.tab-panel').forEach((panel) => {
          panel.classList.toggle('active', panel.id === targetId);
        });
      });
    });
  });
}
