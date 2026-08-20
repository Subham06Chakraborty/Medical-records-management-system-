/**
 * ============================================================
 * router.js — Client-side Auth Guard for Static Pages
 * ============================================================
 * For a Firebase STATIC HOSTING site (no server, no SPA).
 * Each page is a separate .html file served directly.
 *
 * Usage in every protected page:
 *   const { user, userData } = await initRouteGuard({ requireAuth: true, requireRole: 'patient' });
 *   if (!user) return; // guard already redirected
 * ============================================================
 */

import { onAuthChange, getCurrentUserData } from './auth.js';
import { runSeeder } from './seeder.js';

// Auto-run seeder on app load (it checks if DB is already seeded internally)
// runSeeder().catch(console.error);

/* ── Route constants (absolute paths as served by Firebase Hosting) */
export const ROUTES = {
  login:      '/index.html',
  patient:    '/patient/index.html',
  doctor:     '/doctor/index.html',
  admin:      '/admin/index.html',
  pharmacy:   '/pharmacy/index.html',
  lab:        '/lab/index.html',
  radiology:  '/radiology/index.html',
  nurse:      '/nurse/index.html',
  billing:    '/billing/index.html',
  ambulance:  '/ambulance/index.html',
  reception:  '/reception/index.html',
};

/** All valid staff roles (non patient/doctor) */
const STAFF_ROLES = ['admin','pharmacy','lab','radiology','nurse','billing','ambulance','reception'];

/**
 * Get the dashboard route for a given role.
 * @param {string} role
 * @returns {string}
 */
export function getDashboardRoute(role) {
  return ROUTES[role] || ROUTES.patient;
}

/* ── Auth Guard ─────────────────────────────────────────────────── */

/**
 * Initialize auth guard. Returns { user, role, userData } when
 * user is authenticated and authorized, or null + redirects.
 *
 * @param {{ requireAuth?: boolean, requireRole?: string }} options
 * @returns {Promise<{ user, role, userData } | null>}
 */
export function initRouteGuard(options = {}) {
  const { requireAuth = true, requireRole = null } = options;

  return new Promise((resolve) => {
    showPageLoader();

    const unsubscribe = onAuthChange(async (user) => {
      unsubscribe();

      // ── Not signed in ────────────────────────────────────────
      if (!user) {
        if (requireAuth) {
          window.location.replace(ROUTES.login);
          return;
        }
        hidePageLoader();
        resolve(null);
        return;
      }

      // ── Signed in ────────────────────────────────────────────
      try {
        const userData = await getCurrentUserData();
        const role     = userData?.role;

        // On the login page while signed in → go to correct dashboard
        const onLoginPage =
          window.location.pathname === '/' ||
          window.location.pathname === '/index.html';

        if (onLoginPage) {
          window.location.replace(getDashboardRoute(role));
          return;
        }

        // Wrong role → go to correct dashboard
        if (requireRole && role !== requireRole) {
          window.location.replace(getDashboardRoute(role));
          return;
        }

        hidePageLoader();
        resolve({ user, role, userData });
      } catch (err) {
        console.error('[Router] Auth guard error:', err);
        hidePageLoader();
        resolve(null);
      }
    });
  });
}

/* ── Page Loader DOM ────────────────────────────────────────────── */

function showPageLoader() {
  if (document.getElementById('page-loader')) return;
  const loader = document.createElement('div');
  loader.id        = 'page-loader';
  loader.className = 'page-loader';
  loader.innerHTML = `
    <div class="loader-logo">M</div>
    <div class="spinner spinner-lg" style="margin-top:8px"></div>
  `;
  document.body.prepend(loader);
}

function hidePageLoader() {
  const loader = document.getElementById('page-loader');
  if (!loader) return;
  loader.style.opacity    = '0';
  loader.style.transition = 'opacity 0.3s ease';
  setTimeout(() => loader.remove(), 320);
}

/* ── URL Helpers ────────────────────────────────────────────────── */

/**
 * Get a URL query string parameter.
 * @param {string} name
 * @returns {string|null}
 */
export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}
