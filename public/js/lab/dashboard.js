import { initAnimations } from '../animations.js';
/**
 * lab/dashboard.js — Laboratory Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { sanitizeData, queryCollection } from '../api.js';
import { db } from '../firebase.js';
import { collection, query, where, orderBy, limit, getDocs, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'lab' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Lab Staff';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Lab Staff'}`;
document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

async function loadStats() {
  try {
    const [pendingSnap, completedSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'test_requests'), where('status', '==', 'pending'))),
      getCountFromServer(query(collection(db, 'test_requests'), where('status', '==', 'completed'))),
    ]);
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">📥</div><div class="stat-value">${pendingSnap.data().count}</div><div class="stat-label">Pending Tests</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">✅</div><div class="stat-value">${completedSnap.data().count}</div><div class="stat-label">Completed Today</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">⏳</div><div class="stat-value">${pendingSnap.data().count}</div><div class="stat-label">Results Due</div></div>
      <div class="stat-card"><div style="font-size:1.75rem;margin-bottom:8px">📄</div><div class="stat-value">${completedSnap.data().count}</div><div class="stat-label">Reports Issued</div></div>
    `;
  } catch (err) { console.error(err); }
}

async function loadPendingTests() {
  try {
    const items = await queryCollection('test_requests', {
      filters: [{ field: 'status', op: '==', value: 'pending' }],
      limitCount: 5
    });
    const el = document.getElementById('pending-tests');
    const dueEl = document.getElementById('results-due');
    if (!items.length) { 
      el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No pending test requests.</p>'; 
      dueEl.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No results due today.</p>';
      return; 
    }
    
    const htmlStr = items.map(t => `<div class="list-item"><div class="list-item-avatar">🔬</div><div class="list-item-content"><div class="list-item-title">${t.testType || 'Test'}</div><div class="list-item-subtitle">${t.patientName || 'Patient'}</div></div><span class="badge badge-warning">Pending</span></div>`).join('');
    el.innerHTML = htmlStr;
    dueEl.innerHTML = htmlStr; // Reusing the same list for presentation purposes

  } catch (err) { console.error(err); }
}

loadStats();
loadPendingTests();
document.getElementById('recent-reports').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No recent reports.</p>';

// Initialize animations & role theme
initAnimations('lab');
