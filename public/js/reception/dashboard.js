import { initAnimations } from '../animations.js';
/**
 * reception/dashboard.js — Reception Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { sanitizeData } from '../api.js';
import { db } from '../firebase.js';
import { collection, query, where, orderBy, limit, getDocs, getCountFromServer, Timestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'reception' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Receptionist';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Receptionist'}`;
document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

const todayStr = new Date().toISOString().split('T')[0];

async function loadStats() {
  try {
    const [apptSnap, patientSnap, queueSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'appointments'), where('date', '==', todayStr))),
      getCountFromServer(collection(db, 'patients')),
      getCountFromServer(query(collection(db, 'queue'), where('status', '==', 'waiting'))),
    ]);
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">📅</div><div class="stat-value">${apptSnap.data().count}</div><div class="stat-label">Today's Appointments</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🔢</div><div class="stat-value">${queueSnap.data().count}</div><div class="stat-label">In Queue</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🧑‍🤝‍🧑</div><div class="stat-value">${patientSnap.data().count}</div><div class="stat-label">Registered Patients</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">🚶</div><div class="stat-value">—</div><div class="stat-label">Walk-ins Today</div></div>
    `;
  } catch (err) { console.error(err); }
}

async function loadAppointments() {
  try {
    const snap = await getDocs(query(collection(db, 'appointments'), where('date', '==', todayStr), orderBy('time', 'asc'), limit(5)));
    const el = document.getElementById('todays-appointments');
    if (snap.empty) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No appointments today.</p>'; return; }
    el.innerHTML = snap.docs.map(d => {
      const a = sanitizeData(d.data());
      return `<div class="list-item"><div class="list-item-avatar">📅</div><div class="list-item-content"><div class="list-item-title">${a.patientName || 'Patient'}</div><div class="list-item-subtitle">Dr. ${a.doctorId || '—'}</div></div><span class="badge badge-primary">${a.status || 'Booked'}</span></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

async function loadQueue() {
  try {
    const snap = await getDocs(query(collection(db, 'queue'), where('status', '==', 'waiting'), orderBy('createdAt', 'asc'), limit(5)));
    const el = document.getElementById('live-queue');
    if (snap.empty) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">Queue is empty.</p>'; return; }
    el.innerHTML = snap.docs.map((d, i) => {
      const q = sanitizeData(d.data());
      return `<div class="list-item"><div class="list-item-avatar">${i + 1}</div><div class="list-item-content"><div class="list-item-title">${q.patientName || 'Patient'}</div><div class="list-item-subtitle">${q.purpose || 'General'}</div></div><span class="badge badge-warning">Waiting</span></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

loadStats();
loadAppointments();
loadQueue();
document.getElementById('walkins').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No walk-ins recorded today.</p>';

// Initialize animations & role theme
initAnimations('reception');
