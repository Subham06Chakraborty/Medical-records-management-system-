import { initAnimations } from '../animations.js';
/**
 * radiology/dashboard.js — Radiology Dashboard Logic (Med Spectra Theme)
 */
import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { sanitizeData } from '../api.js';
import { db } from '../firebase.js';
import { collection, query, where, getCountFromServer } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const { user, userData } = await initRouteGuard({ requireRole: 'radiology' }) || {};
if (!user) throw new Error('Unauthorized');

document.getElementById('sidebar-username').textContent = userData?.displayName || 'Radiologist';
document.getElementById('dash-subtitle').textContent = `Medical insights Overview`;
document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/auth.html'); });

async function loadStats() {
  try {
    const [pendingSnap, completedSnap] = await Promise.all([
      getCountFromServer(query(collection(db, 'test_requests'), where('status', '==', 'pending'))),
      getCountFromServer(query(collection(db, 'test_requests'), where('status', '==', 'completed'))),
    ]);
    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card" style="border-left: 4px solid #3b82f6;"><div class="stat-label">Scans Completed</div><div class="stat-value" style="font-size: 2rem;">${completedSnap.data().count}</div></div>
      <div class="stat-card" style="border-left: 4px solid #8b5cf6;"><div class="stat-label">Pending Reviews</div><div class="stat-value" style="font-size: 2rem;">${pendingSnap.data().count}</div><button class="btn btn-ghost btn-sm" style="margin-top: 8px;">Review Now</button></div>
      <div class="stat-card" style="border-left: 4px solid #f59e0b;"><div class="stat-label">Flagged Anomalies</div><div class="stat-value" style="font-size: 2rem;">0</div><button class="btn btn-ghost btn-sm" style="margin-top: 8px;" disabled>View Anomalies</button></div>
      <div class="stat-card" style="border-left: 4px solid #10b981;"><div class="stat-label">System Performance</div><div class="stat-value" style="font-size: 2rem;">99.2%</div><div class="stat-label" style="font-size:0.7em;">Avg processing time: 3.2 secs</div></div>
    `;
  } catch (err) { console.error(err); }
}

function renderCharts() {
  Chart.defaults.color = 'rgba(255, 255, 255, 0.5)';
  Chart.defaults.font.family = "'Inter', sans-serif";

  // 1. Anomalies Line Chart
  const ctx1 = document.getElementById('anomaliesChart').getContext('2d');
  const gradientRed = ctx1.createLinearGradient(0, 0, 0, 300);
  gradientRed.addColorStop(0, 'rgba(239, 68, 68, 0.3)');
  gradientRed.addColorStop(1, 'rgba(239, 68, 68, 0.0)');
  
  const gradientBlue = ctx1.createLinearGradient(0, 0, 0, 300);
  gradientBlue.addColorStop(0, 'rgba(59, 130, 246, 0.3)');
  gradientBlue.addColorStop(1, 'rgba(59, 130, 246, 0.0)');

  new Chart(ctx1, {
    type: 'line',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [
        {
          label: 'Critical Anomalies',
          data: [5, 20, 35, 25, 45, 20, 35, 55, 45, 30, 40, 50],
          borderColor: '#ef4444', backgroundColor: gradientRed, fill: true, tension: 0.4, borderWidth: 2, pointRadius: 4
        },
        {
          label: 'Total Detected',
          data: [0, 25, 10, 15, 25, 15, 35, 45, 35, 20, 25, 35],
          borderColor: '#3b82f6', backgroundColor: gradientBlue, fill: true, tension: 0.4, borderWidth: 2, pointRadius: 4
        }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { grid: { color: 'rgba(255,255,255,0.05)' } }, x: { grid: { display: false } } } }
  });

  // 2. Pending Reviews Bar Chart
  const ctx2 = document.getElementById('pendingReviewsChart').getContext('2d');
  new Chart(ctx2, {
    type: 'bar',
    data: {
      labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      datasets: [{
        label: 'Pending',
        data: [120, 150, 100, 190, 110, 180, 210, 160, 160, 140, 100, 130],
        backgroundColor: '#0ea5e9', borderRadius: 4
      }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { grid: { color: 'rgba(255,255,255,0.05)' } }, x: { grid: { display: false } } } }
  });

  // 3. AI Usage Doughnut
  const ctx3 = document.getElementById('aiUsageChart').getContext('2d');
  new Chart(ctx3, {
    type: 'doughnut',
    data: {
      labels: ['Radiology', 'Oncology', 'Cardiology'],
      datasets: [{
        data: [60, 25, 15],
        backgroundColor: ['#6366f1', '#a855f7', '#ec4899'],
        borderWidth: 0, hoverOffset: 4
      }]
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: '75%', plugins: { legend: { position: 'bottom', labels: { color: '#cbd5e1', padding: 20, usePointStyle: true } } } }
  });
}

loadStats();

// Initialize animations & role theme
initAnimations('radiology');

if (window.Chart) {
  renderCharts();
} else {
  setTimeout(renderCharts, 500);
}
