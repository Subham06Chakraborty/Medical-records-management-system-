import { initAnimations } from '../animations.js';
/**
 * admin/dashboard.js — Admin Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { db } from '../firebase.js';
import { collection, getCountFromServer, getDocs, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { showToast } from '../toast.js';

const { user, userData } = await initRouteGuard({ requireRole: 'admin' }) || {};
if (!user) throw new Error('Unauthorized');

// Set user info in sidebar
document.getElementById('sidebar-username').textContent = userData?.displayName || 'Admin';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Admin'}`;

// Logout
document.getElementById('logout-btn').addEventListener('click', async () => {
  await logout();
  window.location.replace('/index.html');
});

// Load stats
async function loadStats() {
  try {
    const [staffSnap, patientSnap, doctorSnap] = await Promise.all([
      getCountFromServer(collection(db, 'staff')),
      getCountFromServer(collection(db, 'patients')),
      getCountFromServer(collection(db, 'doctors')),
    ]);

    const statsGrid = document.getElementById('stats-grid');
    statsGrid.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon" style="font-size:1.75rem;margin-bottom:8px">👥</div>
        <div class="stat-value">${staffSnap.data().count}</div>
        <div class="stat-label">Total Staff</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="font-size:1.75rem;margin-bottom:8px">🏥</div>
        <div class="stat-value">${patientSnap.data().count}</div>
        <div class="stat-label">Registered Patients</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="font-size:1.75rem;margin-bottom:8px">👨‍⚕️</div>
        <div class="stat-value">${doctorSnap.data().count}</div>
        <div class="stat-label">Doctors</div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="font-size:1.75rem;margin-bottom:8px">🏛️</div>
        <div class="stat-value">Active</div>
        <div class="stat-label">System Status</div>
      </div>
    `;
  } catch (err) {
    console.error('Stats error:', err);
  }
}

// Load recent staff
async function loadStaff() {
  try {
    const snap = await getDocs(query(collection(db, 'staff'), orderBy('createdAt', 'desc'), limit(5)));
    const el = document.getElementById('staff-list');
    if (snap.empty) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No staff registered yet.</p>'; return; }
    el.innerHTML = snap.docs.map(d => {
      const s = d.data();
      return `<div class="list-item"><div class="list-item-avatar">${(s.profile?.firstName?.[0] || '?').toUpperCase()}</div><div class="list-item-content"><div class="list-item-title">${s.profile?.firstName || ''} ${s.profile?.lastName || ''}</div><div class="list-item-subtitle">${s.role}</div></div><span class="badge ${s.isApproved ? 'badge-success' : 'badge-warning'}">${s.isApproved ? 'Active' : 'Pending'}</span></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

loadStats();
loadStaff();
document.getElementById('dept-list').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">Department data coming soon.</p>';
document.getElementById('bed-status').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">Bed occupancy data coming soon.</p>';

// Initialize animations & role theme
initAnimations('admin');
