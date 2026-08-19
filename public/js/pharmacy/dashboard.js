import { initAnimations } from '../animations.js';
/**
 * pharmacy/dashboard.js — Pharmacy Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { sanitizeData, queryCollection } from '../api.js';
import { db } from '../firebase.js';
import { collection, query, where, orderBy, limit, getDocs, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'pharmacy' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Pharmacist';
document.getElementById('dash-subtitle').textContent = `Welcome back, ${userData?.firstName || 'Pharmacist'}`;

document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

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
      const p = sanitizeData(d.data());
      return `<div class="list-item"><div class="list-item-avatar">💊</div><div class="list-item-content"><div class="list-item-title">${p.patientName || 'Patient'}</div><div class="list-item-subtitle">Dr. ${p.doctorName || '—'}</div></div><span class="badge badge-warning">Pending</span></div>`;
    }).join('');
  } catch (err) { console.error(err); }
}

async function loadLowStock() {
  try {
    const items = await queryCollection('inventory', {
      filters: [{ field: 'quantity', op: '<', value: 10 }],
      limitCount: 5
    });
    const el = document.getElementById('low-stock');
    if (!items.length) { el.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No low stock items.</p>'; return; }
    el.innerHTML = items.map(i => `<div class="list-item"><div class="list-item-avatar" style="background:rgba(239,68,68,0.1);color:#ef4444">⚠️</div><div class="list-item-content"><div class="list-item-title">${i.itemName}</div><div class="list-item-subtitle">${i.category} · Last restocked: ${new Date(i.lastRestocked).toLocaleDateString()}</div></div><span class="badge badge-danger">${i.quantity} left</span></div>`).join('');
  } catch (err) { console.error(err); }
}

loadStats();
loadPendingRx();
loadLowStock();
document.getElementById('recent-dispensed').innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No recent dispensing records.</p>';

// Initialize animations & role theme
initAnimations('pharmacy');

function renderPharmacyChart() {
  const ctx = document.getElementById('pharmacyChart').getContext('2d');
  
  // Premium dark theme chart with neon accents
  Chart.defaults.color = 'rgba(255, 255, 255, 0.5)';
  Chart.defaults.font.family = "'Inter', sans-serif";
  
  const gradientFill = ctx.createLinearGradient(0, 0, 0, 300);
  gradientFill.addColorStop(0, 'rgba(16, 185, 129, 0.4)'); // Emerald green
  gradientFill.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

  new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      datasets: [{
        label: 'Prescriptions Dispensed',
        data: [12, 19, 15, 25, 22, 30, 28],
        borderColor: '#10b981', // Emerald-500
        backgroundColor: gradientFill,
        borderWidth: 3,
        pointBackgroundColor: '#064e3b',
        pointBorderColor: '#10b981',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4 // Smooth curves
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          titleColor: '#fff',
          bodyColor: '#cbd5e1',
          borderColor: 'rgba(16, 185, 129, 0.3)',
          borderWidth: 1,
          padding: 10,
          displayColors: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(255, 255, 255, 0.05)', drawBorder: false }
        },
        x: {
          grid: { display: false, drawBorder: false }
        }
      },
      animation: {
        y: { duration: 2000, easing: 'easeOutElastic' }
      }
    }
  });
}

// Ensure Chart.js is loaded before rendering
if (window.Chart) {
  renderPharmacyChart();
} else {
  setTimeout(renderPharmacyChart, 500);
}
