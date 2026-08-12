/**
 * ============================================================
 * toast.js — Toast Notification System
 * ============================================================
 * Shows non-blocking toast notifications in the bottom-right
 * corner of the screen.
 * ============================================================
 */

/* ── SVG Icons ─────────────────────────────────────────────── */
const ICONS = {
  success: `<svg viewBox="0 0 20 20" fill="currentColor" style="color:var(--color-success-500)">
    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
  </svg>`,
  error: `<svg viewBox="0 0 20 20" fill="currentColor" style="color:var(--color-danger-500)">
    <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
  </svg>`,
  warning: `<svg viewBox="0 0 20 20" fill="currentColor" style="color:var(--color-warning-500)">
    <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
  </svg>`,
  info: `<svg viewBox="0 0 20 20" fill="currentColor" style="color:var(--color-primary-400)">
    <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/>
  </svg>`,
};

const CLOSE_ICON = `<svg viewBox="0 0 20 20" fill="currentColor">
  <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/>
</svg>`;

/* ── Container ─────────────────────────────────────────────── */

function getContainer() {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

/* ── Core showToast ────────────────────────────────────────── */

/**
 * Display a toast notification.
 *
 * @param {object|string} options
 * @param {string} options.title    - Bold heading (required)
 * @param {string} [options.message] - Body text
 * @param {'success'|'error'|'warning'|'info'} [options.type='info']
 * @param {number} [options.duration=4000] - Auto-dismiss ms (0 = no auto-dismiss)
 */
export function showToast(options) {
  if (typeof options === 'string') {
    options = { title: options, type: 'info' };
  }

  const {
    title,
    message = '',
    type     = 'info',
    duration = 4000,
  } = options;

  const container = getContainer();

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `
    <div class="toast-icon">${ICONS[type] || ICONS.info}</div>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      ${message ? `<div class="toast-message">${message}</div>` : ''}
    </div>
    <button class="toast-close" aria-label="Dismiss">${CLOSE_ICON}</button>
  `;

  container.appendChild(toast);

  // Trigger enter animation
  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('show'));
  });

  // Manual close
  toast.querySelector('.toast-close').addEventListener('click', () => dismiss(toast));

  // Auto-dismiss
  let timer;
  if (duration > 0) {
    timer = setTimeout(() => dismiss(toast), duration);
    // Pause on hover
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', () => {
      timer = setTimeout(() => dismiss(toast), 2000);
    });
  }
}

function dismiss(toast) {
  toast.classList.remove('show');
  toast.addEventListener('transitionend', () => toast.remove(), { once: true });
}

/* ── Convenience Wrappers ──────────────────────────────────── */

export const toast = {
  success: (title, message) => showToast({ title, message, type: 'success' }),
  error:   (title, message) => showToast({ title, message, type: 'error', duration: 6000 }),
  warning: (title, message) => showToast({ title, message, type: 'warning' }),
  info:    (title, message) => showToast({ title, message, type: 'info' }),
};

// Default export for backward compatibility
export { showToast as default };
