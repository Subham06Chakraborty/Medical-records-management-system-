import { initAnimations } from '../animations.js';
/**
 * nurse/dashboard.js — Nurse Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { db } from '../firebase.js';
import { collection, query, where, orderBy, limit, getDocs, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'nurse' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Nurse';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Nurse'}`;
document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

async function loadStats() {
  try {
    const [patientSnap, taskSnap] = await Promise.all([
      getCountFromServer(collection(db, 'patients')),
      getCountFromServer(query(collection(db, 'vitals'), where('recordedBy', '==', user.uid))),
    ]);
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🛏️</div><div class="stat-value">${patientSnap.data().count}</div><div class="stat-label">Total Patients</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">❤️</div><div class="stat-value">${taskSnap.data().count}</div><div class="stat-label">Vitals Recorded</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">✅</div><div class="stat-value">—</div><div class="stat-label">Tasks Completed</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">⏳</div><div class="stat-value">—</div><div class="stat-label">Pending Tasks</div></div>
    `;
  } catch (err) { console.error(err); }
}

async function loadPatients() {
  try {
    const snap = await getDocs(query(collection(db, 'patients'), orderBy('createdAt', 'desc'), limit(5)));
    const el = document.getElementById('assigned-patients');
    if (snap.empty) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No patients assigned yet.</p>'; return; }
    el.innerHTML = snap.docs.map(d => {
      const p = d.data();
      const name = `${p.profile?.firstName || ''} ${p.profile?.lastName || ''}`.trim() || 'Patient';
      return `<div class="list-item"><div class="list-item-avatar">${name[0]}</div><div class="list-item-content"><div class="list-item-title">${name}</div><div class="list-item-subtitle">${p.profile?.gender || '—'}</div></div></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

loadStats();
loadPatients();
document.getElementById('pending-tasks').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No pending tasks.</p>';
document.getElementById('recent-vitals').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No vitals recorded yet.</p>';

// Initialize animations & role theme
initAnimations('nurse');
