/**
 * doctor/appointments.js — Doctor Appointments Management
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, updateDocument, createDoc } from '../api.js';
import { formatDate, formatTime, statusBadge, initSidebar, updateSidebarUser, renderEmptyState, renderTableSkeleton, initTabs } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { confirmDialog, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  initTabs();
  initModalCloseButtons();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });
  await loadAll();
}

async function loadAll() {
  const pendingTbody   = document.getElementById('pending-tbody');
  const todayTbody     = document.getElementById('today-tbody');
  const upcomingTbody  = document.getElementById('upcoming-tbody');
  const completedTbody = document.getElementById('completed-tbody');

  renderTableSkeleton(pendingTbody, 5);

  try {
    const all = await queryCollection('appointments', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 200,
    });

    const todayStr  = new Date().toISOString().split('T')[0];
    const pending   = all.filter(a => a.status === 'pending');
    const today     = all.filter(a => a.date === todayStr && a.status === 'confirmed');
    const upcoming  = all.filter(a => a.date > todayStr && ['pending','confirmed'].includes(a.status));
    const completed = all.filter(a => a.status === 'completed');

    renderPending(pendingTbody, pending);
    renderToday(todayTbody, today);
    renderUpcoming(upcomingTbody, upcoming);
    renderCompleted(completedTbody, completed);
  } catch (err) {
    pendingTbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">Could not load appointments.</td></tr>`;
    console.log(err);
  }
}

function renderPending(tbody, rows) {
  if (!rows.length) { tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-title">No pending requests</div></div></td></tr>`; return; }
  tbody.innerHTML = rows.map(a => `
    <tr>
      <td><strong>${a.patientName || 'Patient'}</strong></td>
      <td>${formatDate(a.date)}</td>
      <td>${a.time || '—'}</td>
      <td style="max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a.reason || '—'}</td>
      <td>
        <div style="display:flex;gap:var(--space-2)">
          <button class="btn btn-success btn-xs" onclick="respondAppointment('${a.id}','confirmed')">✓ Confirm</button>
          <button class="btn btn-danger btn-xs" onclick="respondAppointment('${a.id}','rejected')">✕ Reject</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderToday(tbody, rows) {
  if (!rows.length) { tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="empty-state-icon">☀️</div><div class="empty-state-title">No appointments today</div></div></td></tr>`; return; }
  tbody.innerHTML = rows.map(a => `
    <tr>
      <td>${a.time || '—'}</td>
      <td><strong>${a.patientName || 'Patient'}</strong></td>
      <td>${statusBadge(a.status)}</td>
      <td>
        <button class="btn btn-primary btn-xs" onclick="completeAppointment('${a.id}')">Mark Complete</button>
      </td>
    </tr>
  `).join('');
}

function renderUpcoming(tbody, rows) {
  if (!rows.length) { tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-title">No upcoming appointments</div></div></td></tr>`; return; }
  tbody.innerHTML = rows.map(a => `
    <tr>
      <td><strong>${a.patientName || 'Patient'}</strong></td>
      <td>${formatDate(a.date)}</td>
      <td>${a.time || '—'}</td>
      <td>${statusBadge(a.status)}</td>
      <td>${a.status === 'confirmed' ? `<button class="btn btn-danger btn-xs" onclick="respondAppointment('${a.id}','cancelled')">Cancel</button>` : '—'}</td>
    </tr>
  `).join('');
}

function renderCompleted(tbody, rows) {
  if (!rows.length) { tbody.innerHTML = `<tr><td colspan="3"><div class="empty-state"><div class="empty-state-icon">✅</div><div class="empty-state-title">No completed appointments</div></div></td></tr>`; return; }
  tbody.innerHTML = rows.map(a => `
    <tr>
      <td><strong>${a.patientName || 'Patient'}</strong></td>
      <td>${formatDate(a.date)}</td>
      <td><a href="consultations.html" class="btn btn-ghost btn-xs">View Notes</a></td>
    </tr>
  `).join('');
}

window.respondAppointment = async (id, status) => {
  const label = status === 'confirmed' ? 'confirm' : status === 'rejected' ? 'reject' : 'cancel';
  const ok = await confirmDialog({ title: `${label.charAt(0).toUpperCase() + label.slice(1)} Appointment`, message: `Are you sure you want to ${label} this appointment?`, confirmLabel: label.charAt(0).toUpperCase() + label.slice(1), variant: status === 'confirmed' ? 'primary' : 'danger' });
  if (!ok) return;
  try {
    await updateDocument('appointments', id, { status, respondedAt: new Date().toISOString() });
    // Create notification for patient
    const appts = await queryCollection('appointments', { filters: [{ field: 'doctorId', op: '==', value: '' }], limitCount: 1 });
    toast.success('Done', `Appointment ${status}.`);
    await loadAll();
  } catch (err) { toast.error('Error', err.message); console.log(err); }
};

window.completeAppointment = async (id) => {
  const ok = await confirmDialog({ title: 'Complete Appointment', message: 'Mark this appointment as completed?', confirmLabel: 'Complete', variant: 'primary' });
  if (!ok) return;
  try {
    await updateDocument('appointments', id, { status: 'completed', completedAt: new Date().toISOString() });
    toast.success('Appointment completed');
    await loadAll();
  } catch (err) { toast.error('Error', err.message); }
};

init();
