/**
 * doctor/dashboard.js — Doctor Dashboard Logic
 */
import { initRouteGuard } from '../router.js';
import { queryCollection } from '../api.js';
import { formatDate, formatTime, statusBadge, initSidebar, updateSidebarUser, renderEmptyState } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  updateSidebarUser(userData);
  initSidebar();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  document.getElementById('page-greeting')?.textContent != null &&
    (document.getElementById('page-greeting').textContent = `${greeting}, Dr. ${userData.firstName || ''} 👋`);
  document.getElementById('dash-title').textContent = `Welcome, Dr. ${userData.firstName || ''} ${userData.lastName || ''}`;
  document.getElementById('today-date').textContent = new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });

  await Promise.all([loadStats(), loadTodaysAppointments(), loadPendingRequests(), loadRecentPatients()]);
}

async function loadStats() {
  const grid = document.getElementById('stats-grid');
  try {
    const [appointments, prescriptions, labRequests, patients] = await Promise.all([
      queryCollection('appointments', { filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }], limitCount: 200 }),
      queryCollection('prescriptions', { filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }], limitCount: 200 }),
      queryCollection('labRequests', { filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }], limitCount: 200 }),
      queryCollection('appointments', { filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }], limitCount: 200 }),
    ]);
    const todayStr   = new Date().toISOString().split('T')[0];
    const todayCount = appointments.filter(a => a.date === todayStr).length;
    const pending    = appointments.filter(a => a.status === 'pending').length;
    const uniquePats = new Set(appointments.map(a => a.patientId)).size;

    grid.innerHTML = `
      ${statCard('📅', "Today's Appointments", todayCount, 'Scheduled today', 'primary')}
      ${statCard('⏳', 'Pending Requests', pending, 'Awaiting response', pending > 0 ? 'warning' : 'neutral')}
      ${statCard('👥', 'Total Patients', uniquePats, 'All time', 'success')}
      ${statCard('💊', 'Prescriptions', prescriptions.length, 'Issued total', 'info')}
    `;
  } catch (err) {
    grid.innerHTML = '<p style="color:var(--text-muted)">Could not load stats.</p>';
    console.log(err);
  }
}

function statCard(icon, title, value, label, variant) {
  return `<div class="stat-card ${variant}"><div class="stat-icon ${variant}">${icon}</div><div class="stat-value">${value}</div><div class="stat-label">${title}</div><div class="stat-trend">${label}</div></div>`;
}

async function loadTodaysAppointments() {
  const container = document.getElementById('todays-appointments');
  const todayStr  = new Date().toISOString().split('T')[0];
  try {
    const appts = await queryCollection('appointments', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }, { field: 'date', op: '==', value: todayStr }],
      orderField: 'time', orderDir: 'asc', limitCount: 10,
    });
    if (!appts.length) { renderEmptyState(container, { icon: '✅', title: 'No appointments today', text: 'Your schedule is free today.' }); return; }
    container.innerHTML = appts.map(a => `
      <div class="list-item">
        <div style="flex:1"><div style="font-weight:var(--weight-medium);font-size:var(--text-sm)">${a.patientName || 'Patient'}</div><div style="font-size:var(--text-xs);color:var(--text-muted)">${a.time || '—'}</div></div>
        ${statusBadge(a.status)}
      </div>
    `).join('');
  } catch { container.innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm)">Could not load.</p>'; console.log(err); }
}

async function loadPendingRequests() {
  const container = document.getElementById('pending-requests');
  try {
    const pending = await queryCollection('appointments', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }, { field: 'status', op: '==', value: 'pending' }],
      orderField: 'createdAt', orderDir: 'asc', limitCount: 5,
    });
    if (!pending.length) { renderEmptyState(container, { icon: '📭', title: 'No pending requests', text: '' }); return; }
    container.innerHTML = pending.map(a => `
      <div class="list-item">
        <div style="flex:1"><div style="font-weight:var(--weight-medium);font-size:var(--text-sm)">${a.patientName || 'Patient'}</div><div style="font-size:var(--text-xs);color:var(--text-muted)">${formatDate(a.date)} · ${a.time || ''}</div></div>
        <a href="appointments.html" class="btn btn-primary btn-xs">Review</a>
      </div>
    `).join('');
  } catch { container.innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm)">Could not load.</p>'; console.log(err); }
}

async function loadRecentPatients() {
  const container = document.getElementById('recent-patients');
  try {
    const appts = await queryCollection('appointments', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 20,
    });
    const seen = new Set(); const unique = [];
    for (const a of appts) { if (!seen.has(a.patientId)) { seen.add(a.patientId); unique.push(a); } }
    if (!unique.length) { renderEmptyState(container, { icon: '👥', title: 'No patients yet', text: '' }); return; }
    container.innerHTML = unique.slice(0, 5).map(a => `
      <div class="list-item">
        <div class="avatar avatar-sm" style="background:var(--gradient-brand);color:white;display:flex;align-items:center;justify-content:center;font-size:var(--text-xs)">${(a.patientName||'P')[0]}</div>
        <div style="flex:1"><div style="font-size:var(--text-sm);font-weight:var(--weight-medium)">${a.patientName || 'Patient'}</div><div style="font-size:var(--text-xs);color:var(--text-muted)">${formatDate(a.createdAt)}</div></div>
        <a href="patients.html" class="btn btn-ghost btn-xs">View</a>
      </div>
    `).join('');
  } catch { container.innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm)">Could not load.</p>'; console.log(err); }
}

init();
