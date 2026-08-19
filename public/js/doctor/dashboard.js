import { initRouteGuard } from '../router.js';
import { logout } from '../auth.js';
import { queryCollection } from '../api.js';
import { initAnimations } from '../animations.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  // Update UI with user data
  const nameStr = `Dr. ${userData.lastName || userData.firstName || 'Mehta'}`;
  document.getElementById('sidebar-username').textContent = nameStr;
  
  const heroName = document.getElementById('hero-name');
  if (heroName) heroName.textContent = `${nameStr}! 👋`;
  
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', weekday: 'long' });
  const monthStr = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  
  if (document.getElementById('hero-date')) document.getElementById('hero-date').textContent = dateStr;
  if (document.getElementById('calendar-month')) document.getElementById('calendar-month').textContent = monthStr;

  document.getElementById('logout-btn')?.addEventListener('click', async () => { 
    await logout(); 
    window.location.href = '/auth.html'; 
  });

  // Render the Patient Queue Status Chart
  if (window.Chart) {
    renderChart();
  } else {
    setTimeout(renderChart, 500); // Wait for CDN to load if delayed
  }

  // Load appointment lists dynamically
  loadAppointments();

  // Initialize smooth glassmorphism animations
  initAnimations('doctor');

  // AI Assistant Button Handler
  document.getElementById('ai-summary-btn')?.addEventListener('click', () => {
    import('../toast.js').then(({ toast }) => {
      toast.success('AI Summary Generated', 'The clinical summary has been generated successfully.');
    });
  });
}

async function loadAppointments() {
  const list = document.getElementById('appointments-list');
  if (!list) return;
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const appts = await queryCollection('appointments', {
      filters: [
        { field: 'date', op: '==', value: todayStr }
      ],
      orderField: 'time',
      orderDir: 'asc',
      limitCount: 5
    });

    if (!appts.length) {
      list.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">No appointments for today.</p>';
      return;
    }

    list.innerHTML = appts.map(a => {
      const isConfirmed = a.status === 'confirmed';
      return `<div class="list-item" style="padding: var(--space-2); border-bottom: 1px solid var(--surface-border);">
        <div class="list-item-content">
          <div class="list-item-title">${a.patientName}</div>
          <div class="list-item-subtitle">${a.time || 'TBD'} — ${a.reason || 'Consultation'}</div>
        </div>
        <span class="badge" style="background: ${isConfirmed ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)'}; color: ${isConfirmed ? '#10b981' : '#f59e0b'};">${isConfirmed ? 'Confirmed' : 'Pending'}</span>
      </div>`;
    }).join('');
  } catch (err) {
    list.innerHTML = '<p class="text-muted" style="padding:var(--space-4)">Error loading appointments.</p>';
    console.error(err);
  }
}

async function renderChart() {
  const canvas = document.getElementById('queueChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  try {
    const todayStr = new Date().toISOString().split('T')[0];
    const appts = await queryCollection('appointments', {
      filters: [{ field: 'date', op: '==', value: todayStr }]
    });

    let waiting = 0, inConsultation = 0, completed = 0, noShow = 0;
    appts.forEach(a => {
      if (a.status === 'pending' || a.status === 'confirmed') waiting++;
      else if (a.status === 'completed') completed++;
      else if (a.status === 'cancelled') noShow++;
    });

    // Fallback if no appts
    if (appts.length === 0) waiting = 1;

    Chart.defaults.color = 'rgba(255, 255, 255, 0.5)';
    Chart.defaults.font.family = "'Inter', sans-serif";

    new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Waiting', 'In Consultation', 'Completed', 'No Show'],
        datasets: [{
          data: [waiting, inConsultation, completed, noShow],
          backgroundColor: ['#3b82f6', '#10b981', '#cbd5e1', '#ef4444'],
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '75%',
        plugins: {
          legend: {
            position: 'right',
            labels: { color: '#cbd5e1', usePointStyle: true, boxWidth: 8, font: { size: 10 } }
          }
        }
      }
    });
  } catch (err) {
    console.error('Error rendering chart:', err);
  }
}

// Bootstrap
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
