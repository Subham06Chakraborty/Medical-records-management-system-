import { initAnimations } from '../animations.js';
/**
 * ambulance/dashboard.js — Ambulance Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { sanitizeData, queryCollection } from '../api.js';
import { db } from '../firebase.js';
import { collection, query, where, orderBy, limit, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'ambulance' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Dispatch Staff';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Dispatch Staff'}`;
document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

async function loadStats() {
  try {
    const [activeSnap, totalSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'dispatches'), where('status', '==', 'dispatched'))),
      getCountFromServer(collection(db, 'dispatches')),
    ]);
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🚨</div><div class="stat-value">${activeSnap.data().count}</div><div class="stat-label">Active Dispatches</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🚑</div><div class="stat-value">5</div><div class="stat-label">Units Available</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">📋</div><div class="stat-value">${totalSnap.data().count}</div><div class="stat-label">Total Incidents</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">⏱️</div><div class="stat-value">8m</div><div class="stat-label">Avg Response Time</div></div>
    `;
  } catch (err) { console.error(err); }
}

async function loadActiveCalls() {
  try {
    const items = await queryCollection('dispatches', {
      filters: [{ field: 'status', op: '==', value: 'dispatched' }],
      limitCount: 5
    });
    const el = document.getElementById('active-calls');
    if (!items.length) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No active emergency calls.</p>'; return; }
    el.innerHTML = items.map(c => {
      return `<div class="list-item"><div class="list-item-avatar">🚨</div><div class="list-item-content"><div class="list-item-title">${c.location || 'Location unknown'}</div><div class="list-item-subtitle">${c.patientName || 'Unknown patient'} - Unit: ${c.vehicleId}</div></div><span class="badge badge-danger">Dispatched</span></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

loadStats();
loadActiveCalls();
document.getElementById('unit-status').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">Unit tracking operational.</p>';
document.getElementById('recent-incidents').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No recent incidents.</p>';

// Initialize animations & role theme
initAnimations('ambulance');
