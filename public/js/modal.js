/**
 * ============================================================
 * modal.js — Generic Modal Controller
 * ============================================================
 * Provides open/close and confirm dialog utilities.
 * ============================================================
 */

/* ============================================================
 *  CORE MODAL OPEN / CLOSE
 * ============================================================ */

/**
 * Open a modal by its backdrop ID.
 * @param {string} backdropId
 */
export function openModal(backdropId) {
  const backdrop = document.getElementById(backdropId);
  if (!backdrop) return;
  backdrop.classList.add('open');
  document.body.style.overflow = 'hidden';

  // Close on backdrop click
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal(backdropId);
  }, { once: true });

  // Close on Escape
  const onEsc = (e) => {
    if (e.key === 'Escape') {
      closeModal(backdropId);
      document.removeEventListener('keydown', onEsc);
    }
  };
  document.addEventListener('keydown', onEsc);
}

/**
 * Close a modal by its backdrop ID.
 * @param {string} backdropId
 */
export function closeModal(backdropId) {
  const backdrop = document.getElementById(backdropId);
  if (!backdrop) return;
  backdrop.classList.remove('open');
  document.body.style.overflow = '';
}

/**
 * Toggle a modal.
 * @param {string} backdropId
 */
export function toggleModal(backdropId) {
  const backdrop = document.getElementById(backdropId);
  if (!backdrop) return;
  backdrop.classList.contains('open')
    ? closeModal(backdropId)
    : openModal(backdropId);
}

/* ============================================================
 *  AUTO-WIRE CLOSE BUTTONS
 * ============================================================ */

/**
 * Automatically wire all [data-close-modal] buttons.
 * Call once on DOMContentLoaded.
 */
export function initModalCloseButtons() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-close-modal]');
    if (btn) {
      const id = btn.dataset.closeModal || btn.closest('.modal-backdrop')?.id;
      if (id) closeModal(id);
    }
  });
}

/* ============================================================
 *  CONFIRM DIALOG
 * ============================================================ */

/**
 * Show a styled confirm dialog.
 * Returns a promise that resolves to true/false.
 *
 * @param {object} opts
 * @param {string} opts.title
 * @param {string} opts.message
 * @param {string} [opts.confirmLabel='Confirm']
 * @param {string} [opts.cancelLabel='Cancel']
 * @param {'danger'|'warning'|'primary'} [opts.variant='danger']
 * @returns {Promise<boolean>}
 */
export function confirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', variant = 'danger' }) {
  return new Promise((resolve) => {
    // Remove any existing dialog
    document.getElementById('mv-confirm-dialog')?.remove();

    const btnClass = variant === 'danger' ? 'btn-danger'
                   : variant === 'warning' ? 'btn-warning'
                   : 'btn-primary';

    const backdrop = document.createElement('div');
    backdrop.id = 'mv-confirm-dialog';
    backdrop.className = 'modal-backdrop open';
    backdrop.style.zIndex = '9999';
    backdrop.innerHTML = `
      <div class="modal modal-sm" role="dialog" aria-modal="true">
        <div class="modal-header">
          <span class="modal-title">${title}</span>
        </div>
        <div class="modal-body">
          <p style="color: var(--text-secondary); font-size: var(--text-sm); line-height: var(--leading-relaxed)">
            ${message}
          </p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary btn-sm" id="mv-confirm-cancel">${cancelLabel}</button>
          <button class="btn ${btnClass} btn-sm" id="mv-confirm-ok">${confirmLabel}</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.style.overflow = 'hidden';

    const cleanup = (result) => {
      document.body.style.overflow = '';
      backdrop.classList.remove('open');
      setTimeout(() => backdrop.remove(), 300);
      resolve(result);
    };

    backdrop.querySelector('#mv-confirm-ok').addEventListener('click', () => cleanup(true));
    backdrop.querySelector('#mv-confirm-cancel').addEventListener('click', () => cleanup(false));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) cleanup(false); });
  });
}

/* ============================================================
 *  FORM MODAL HELPER
 * ============================================================ */

/**
 * Open a modal and reset its form.
 * @param {string} backdropId
 * @param {string} [formSelector='form']
 */
export function openFormModal(backdropId, formSelector = 'form') {
  const backdrop = document.getElementById(backdropId);
  if (!backdrop) return;
  const form = backdrop.querySelector(formSelector);
  form?.reset();
  openModal(backdropId);
}

/**
 * Populate a modal form with existing data for editing.
 * @param {string} backdropId
 * @param {object} data
 */
export function openEditModal(backdropId, data) {
  const backdrop = document.getElementById(backdropId);
  if (!backdrop) return;

  Object.entries(data).forEach(([key, value]) => {
    const field = backdrop.querySelector(`[name="${key}"], #${key}`);
    if (!field) return;
    if (field.type === 'checkbox') field.checked = Boolean(value);
    else field.value = value ?? '';
  });

  openModal(backdropId);
}
