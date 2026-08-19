import { initAnimations } from '../animations.js';
/**
 * billing/dashboard.js — Billing Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { sanitizeData, queryCollection } from '../api.js';
import { db } from '../firebase.js';
import { collection, query, where, orderBy, limit, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'billing' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Billing Staff';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Billing Staff'}`;
document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

async function loadStats() {
  try {
    const [pendingSnap, paidSnap, claimSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'invoices'), where('status', '==', 'unpaid'))),
      getCountFromServer(query(collection(db, 'invoices'), where('status', '==', 'paid'))),
      getCountFromServer(query(collection(db, 'invoices'), where('insuranceClaim', '==', true))),
    ]);
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🧾</div><div class="stat-value">${pendingSnap.data().count}</div><div class="stat-label">Unpaid Bills</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">✅</div><div class="stat-value">${paidSnap.data().count}</div><div class="stat-label">Paid Today</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🏦</div><div class="stat-value">${claimSnap.data().count}</div><div class="stat-label">Insurance Claims</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">💰</div><div class="stat-value">—</div><div class="stat-label">Revenue Today</div></div>
    `;
  } catch (err) { console.error(err); }
}

async function loadPendingBills() {
  try {
    const items = await queryCollection('invoices', {
      filters: [{ field: 'status', op: '==', 'value': 'unpaid' }],
      limitCount: 5
    });
    const el = document.getElementById('pending-bills');
    if (!items.length) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No unpaid bills.</p>'; return; }
    el.innerHTML = items.map(inv => {
      return `<div class="list-item"><div class="list-item-avatar">🧾</div><div class="list-item-content"><div class="list-item-title">${inv.patientName || 'Patient'}</div><div class="list-item-subtitle">₹${inv.amount || 0}</div></div><span class="badge badge-warning">Unpaid</span></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

loadStats();
loadPendingBills();
document.getElementById('recent-payments').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No recent payments.</p>';
document.getElementById('insurance-claims').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No active claims.</p>';

// Initialize animations & role theme
initAnimations('billing');
