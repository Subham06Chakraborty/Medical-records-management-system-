import { initAnimations } from '../animations.js';
/**
 * radiology/dashboard.js — Radiology Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { db } from '../firebase.js';
import { collection, query, where, orderBy, limit, getDocs, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'radiology' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Radiologist';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Radiologist'}`;
document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

async function loadStats() {
  try {
    const [pendingSnap, doneSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'scans'), where('status', '==', 'pending'))),
      getCountFromServer(query(collection(db, 'scans'), where('status', '==', 'completed'))),
    ]);
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">📥</div><div class="stat-value">${pendingSnap.data().count}</div><div class="stat-label">Pending Scans</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">✅</div><div class="stat-value">${doneSnap.data().count}</div><div class="stat-label">Completed Scans</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🩻</div><div class="stat-value">—</div><div class="stat-label">Today's Queue</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">📋</div><div class="stat-value">—</div><div class="stat-label">Reports Issued</div></div>
    `;
  } catch (err) { console.error(err); }
}

async function loadPendingScans() {
  try {
    const snap = await getDocs(query(collection(db, 'scans'), where('status', '==', 'pending'), orderBy('createdAt', 'desc'), limit(5)));
    const el = document.getElementById('pending-scans');
    if (snap.empty) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No pending scan requests.</p>'; return; }
    el.innerHTML = snap.docs.map(d => {
      const s = d.data();
      return `<div class="list-item"><div class="list-item-avatar">🩻</div><div class="list-item-content"><div class="list-item-title">${s.scanType || 'Scan'}</div><div class="list-item-subtitle">${s.patientName || 'Patient'}</div></div><span class="badge badge-warning">Pending</span></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

loadStats();
loadPendingScans();
document.getElementById('scan-queue').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No scans in today\'s queue.</p>';
document.getElementById('recent-scans').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No recent reports.</p>';

// Initialize animations & role theme
initAnimations('radiology');
