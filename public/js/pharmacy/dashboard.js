import { initAnimations } from '../animations.js';
/**
 * pharmacy/dashboard.js — Pharmacy Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { db } from '../firebase.js';
import { collection, query, where, orderBy, limit, getDocs, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'pharmacy' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Pharmacist';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Pharmacist'}`;

document.getElementById('logout-btn').addEventListener('click', async () => {
  const { logout: lo } = await import('../auth.js');
  await lo(); window.location.replace('/index.html');
});

async function loadStats() {
  try {
    const [pendingSnap, lowStockSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'prescriptions'), where('status', '==', 'pending'))),
      getCountFromServer(query(collection(db, 'inventory'), where('quantity', '<', 10))),
    ]);
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">📋</div><div class="stat-value">${pendingSnap.data().count}</div><div class="stat-label">Pending Prescriptions</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">⚠️</div><div class="stat-value">${lowStockSnap.data().count}</div><div class="stat-label">Low Stock Items</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">✅</div><div class="stat-value">—</div><div class="stat-label">Dispensed Today</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">📦</div><div class="stat-value">—</div><div class="stat-label">Pending Orders</div></div>
    `;
  } catch (err) { console.error(err); }
}

async function loadPendingRx() {
  try {
    const snap = await getDocs(query(collection(db, 'prescriptions'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'), limit(5)));
    const el = document.getElementById('pending-rx');
    if (snap.empty) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No pending prescriptions.</p>'; return; }
    el.innerHTML = snap.docs.map(d => {
      const p = d.data();
      return `<div class="list-item"><div class="list-item-avatar">💊</div><div class="list-item-content"><div class="list-item-title">${p.patientName || 'Patient'}</div><div class="list-item-subtitle">Dr. ${p.doctorName || '—'}</div></div><span class="badge badge-warning">Pending</span></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

loadStats();
loadPendingRx();
document.getElementById('low-stock').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">Inventory data loading…</p>';
document.getElementById('recent-dispensed').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No recent dispensing records.</p>';

// Initialize animations & role theme
initAnimations('pharmacy');
