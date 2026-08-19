/**
 * patient/dashboard.js — Patient Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, fetchDoc } from '../api.js';
import { formatDate, timeAgo, statusBadge, initSidebar, updateSidebarUser, renderEmptyState } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'patient' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  updateSidebarUser(userData);
  initSidebar();
  setGreeting();

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    await logout();
    window.location.href = '/index.html';
  });

  await Promise.all([loadStats(), loadUpcomingAppointments(), loadRecentPrescriptions(), loadRecentNotifications()]);
}

function setGreeting() {
  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? 'Good morning'
      : hour < 17
        ? 'Good afternoon'
        : 'Good evening';

  const name = userData.firstName || 'there';

  const el = document.getElementById('page-greeting');

  if (el) {
    el.textContent = `${greeting}, ${name} 👋`;
  }

  const title = document.getElementById('dash-title');

  if (title) {
    title.textContent = `Welcome back, ${name}`;
  }

  // Show Patient ID
  const patientIdEl = document.getElementById('patient-id');

  if (patientIdEl) {
    patientIdEl.textContent =
      userData.patient_UserId || 'Not assigned';
  }
}

async function loadStats() {
  const uid = currentUser.uid;
  const grid = document.getElementById('stats-grid');

  try {
    const [appointments, prescriptions, reports, notifications] = await Promise.all([
      queryCollection('appointments', { filters: [{ field: 'patientId', op: '==', value: uid }], limitCount: 100 }),
      queryCollection('prescriptions', { filters: [{ field: 'patientId', op: '==', value: uid }], limitCount: 100 }),
      queryCollection('labReports', { filters: [{ field: 'patientId', op: '==', value: uid }], limitCount: 100 }),
      queryCollection('notifications', { filters: [{ field: 'userId', op: '==', value: uid }, { field: 'isRead', op: '==', value: false }], limitCount: 100 }),
    ]);

    const upcoming = appointments.filter(a => a.status === 'confirmed' || a.status === 'pending').length;
    const unread   = notifications.length;

    grid.innerHTML = `
      ${statCard('📅', 'Appointments', upcoming, 'Upcoming', 'primary')}
      ${statCard('💊', 'Prescriptions', prescriptions.length, 'Total received', 'success')}
      ${statCard('📄', 'Lab Reports', reports.length, 'Uploaded', 'warning')}
      ${statCard('🔔', 'Notifications', unread, 'Unread', unread > 0 ? 'danger' : 'neutral')}
    `;

    // Update badge
    const badge = document.getElementById('notif-badge');
    if (badge && unread > 0) { badge.textContent = unread; badge.style.display = 'inline-flex'; }
  } catch (err) {
    console.error('Stats error:', err);
    grid.innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm)">Could not load stats.</p>';
  }
}

function statCard(icon, title, value, label, variant) {
  return `
    <div class="stat-card ${variant}">
      <div class="stat-icon ${variant}">${icon}</div>
      <div class="stat-value">${value}</div>
      <div class="stat-label">${title}</div>
      <div class="stat-trend">${label}</div>
    </div>
  `;
}

async function loadUpcomingAppointments() {
  const container = document.getElementById('upcoming-appointments');
  try {
    const appointments = await queryCollection('appointments', {
      filters:    [{ field: 'patientId', op: '==', value: currentUser.uid }],
      orderField: 'date',
      orderDir:   'asc',
      limitCount: 5,
    });

    const upcoming = appointments.filter(a => ['pending','confirmed'].includes(a.status));

    if (!upcoming.length) {
      renderEmptyState(container, { icon: '📅', title: 'No upcoming appointments', text: 'Book your first appointment with a doctor.' });
      return;
    }

    container.innerHTML = upcoming.map(a => `
      <div class="list-item">
        <div style="flex:1">
          <div style="font-weight:var(--weight-medium);color:var(--text-primary);font-size:var(--text-sm)">${a.doctorName || 'Doctor'}</div>
          <div style="font-size:var(--text-xs);color:var(--text-muted)">${formatDate(a.date)} · ${a.time || ''}</div>
        </div>
        ${statusBadge(a.status)}
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm)">Could not load appointments.</p>';
    console.log(err);
  }
}

async function loadRecentPrescriptions() {
  const container = document.getElementById('recent-prescriptions');
  try {
    const prescriptions = await queryCollection('prescriptions', {
      filters:    [{ field: 'patientId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt',
      orderDir:   'desc',
      limitCount: 3,
    });

    if (!prescriptions.length) {
      renderEmptyState(container, { icon: '💊', title: 'No prescriptions yet', text: 'Your prescriptions from doctors will appear here.' });
      return;
    }

    container.innerHTML = prescriptions.map(p => `
      <div class="list-item">
        <div style="flex:1">
          <div style="font-weight:var(--weight-medium);color:var(--text-primary);font-size:var(--text-sm)">${p.diagnosis || 'Prescription'}</div>
          <div style="font-size:var(--text-xs);color:var(--text-muted)">Dr. ${p.doctorName || '—'} · ${formatDate(p.createdAt)}</div>
        </div>
        <span class="badge badge-success">Active</span>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm)">Could not load prescriptions.</p>';
    console.log(err);
  }
}

async function loadRecentNotifications() {
  const container = document.getElementById('recent-notifications');
  try {
    const notifications = await queryCollection('notifications', {
      filters:    [{ field: 'userId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt',
      orderDir:   'desc',
      limitCount: 4,
    });

    if (!notifications.length) {
      container.innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm);padding:var(--space-4)">No notifications yet.</p>';
      return;
    }

    container.innerHTML = notifications.map(n => `
      <div class="notif-item ${n.isRead ? '' : 'unread'}">
        <div style="font-size:var(--text-sm);color:var(--text-primary);font-weight:var(--weight-medium)">${n.title || 'Notification'}</div>
        <div style="font-size:var(--text-xs);color:var(--text-muted);margin-top:2px">${n.message || ''}</div>
        <div style="font-size:var(--text-xs);color:var(--text-disabled);margin-top:4px">${timeAgo(n.createdAt)}</div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm);padding:var(--space-4)">Could not load notifications.</p>';
    console.log(err);
  }
}

init();
