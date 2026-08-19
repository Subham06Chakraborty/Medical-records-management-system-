/**
 * patient/appointments.js — Appointments Logic
 */
import { initRouteGuard }  from '../router.js';
import { queryCollection, createDoc, updateDocument, fetchAll } from '../api.js';
import { formatDate, formatTime, statusBadge, initSidebar, updateSidebarUser, renderEmptyState, renderTableSkeleton, initTabs } from '../ui.js';
import { toast }           from '../toast.js';
import { logout }          from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'patient' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  updateSidebarUser(userData);
  initSidebar();
  initModalCloseButtons();
  initTabs();

  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });
  document.getElementById('book-btn')?.addEventListener('click', () => openModal('book-modal'));
  document.getElementById('confirm-book-btn')?.addEventListener('click', bookAppointment);

  // Doctor search
  document.getElementById('doctor-search')?.addEventListener('input', debounce(searchDoctors, 300));

  // Set min date to today
  const dateInput = document.getElementById('appt-date');
  if (dateInput) dateInput.min = new Date().toISOString().split('T')[0];

  await loadAppointments();
}

async function loadAppointments() {
  const upcomingTbody   = document.getElementById('upcoming-tbody');
  const pastTbody       = document.getElementById('past-tbody');
  const cancelledTbody  = document.getElementById('cancelled-tbody');

  renderTableSkeleton(upcomingTbody, 6);

  try {
    const all = await queryCollection('appointments', {
      filters:    [{ field: 'patientId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt',
      orderDir:   'desc',
      limitCount: 100,
    });

    const upcoming  = all.filter(a => ['pending','confirmed'].includes(a.status));
    const past      = all.filter(a => a.status === 'completed');
    const cancelled = all.filter(a => ['cancelled','rejected'].includes(a.status));

    renderUpcoming(upcomingTbody, upcoming);
    renderPast(pastTbody, past);
    renderCancelled(cancelledTbody, cancelled);
  } catch (err) {
    upcomingTbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Could not load appointments.</td></tr>`;
    console.log("hiii");
    console.log(err);
  }
}

function renderUpcoming(tbody, rows) {
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-title">No upcoming appointments</div><p class="empty-state-text">Book an appointment with a doctor to get started.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(a => `
    <tr>
      <td><strong>${a.doctorName || '—'}</strong></td>
      <td>${a.specialization || '—'}</td>
      <td>${formatDate(a.date)}</td>
      <td>${a.time || '—'}</td>
      <td>${statusBadge(a.status)}</td>
      <td>
        ${a.status === 'pending' ? `<button class="btn btn-danger btn-xs" onclick="cancelAppointment('${a.id}')">Cancel</button>` : '—'}
      </td>
    </tr>
  `).join('');
}

function renderPast(tbody, rows) {
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">✅</div><div class="empty-state-title">No completed appointments yet</div></div></td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(a => `
    <tr>
      <td><strong>${a.doctorName || '—'}</strong></td>
      <td>${a.specialization || '—'}</td>
      <td>${formatDate(a.date)}</td>
      <td>${statusBadge(a.status)}</td>
      <td><a href="consultations.html" class="btn btn-ghost btn-xs">View Notes</a></td>
    </tr>
  `).join('');
}

function renderCancelled(tbody, rows) {
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="3"><div class="empty-state"><div class="empty-state-icon">🚫</div><div class="empty-state-title">No cancelled appointments</div></div></td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map(a => `
    <tr>
      <td>${a.doctorName || '—'}</td>
      <td>${formatDate(a.date)}</td>
      <td>${a.cancelReason || '—'}</td>
    </tr>
  `).join('');
}

// Expose globally for inline onclick
window.cancelAppointment = async (id) => {
  const { confirmDialog } = await import('../modal.js');
  const ok = await confirmDialog({ title: 'Cancel Appointment', message: 'Are you sure you want to cancel this appointment?', confirmLabel: 'Yes, Cancel', variant: 'danger' });
  if (!ok) return;
  try {
    await updateDocument('appointments', id, { status: 'cancelled', cancelReason: 'Patient cancelled', cancelledAt: new Date().toISOString() });
    toast.success('Appointment cancelled');
    await loadAppointments();
  } catch (err) {
    toast.error('Error', err.message);
  }
};

async function searchDoctors(e) {
  const query = e.target.value.trim().toLowerCase();
  const results = document.getElementById('doctor-results');

  if (query.length < 2) { results.innerHTML = ''; return; }

  try {
    const doctors = await fetchAll('doctors');
    const filtered = doctors.filter(d =>
      (d.profile?.firstName + ' ' + d.profile?.lastName).toLowerCase().includes(query) ||
      d.professional?.specialization?.toLowerCase().includes(query)
    );

    if (!filtered.length) {
      results.innerHTML = `<p style="color:var(--text-muted);font-size:var(--text-sm);padding:var(--space-2)">No doctors found matching "${query}"</p>`;
      return;
    }

    results.innerHTML = filtered.slice(0, 8).map(d => `
      <div class="list-item card-interactive" style="margin-bottom:4px;border-radius:var(--radius-md);border:1px solid var(--surface-border);cursor:pointer"
           onclick="selectDoctor('${d.uid}', '${d.profile?.firstName} ${d.profile?.lastName}', '${d.professional?.specialization || ''}', '${d.professional?.consultationFee || 0}')">
        <div>
          <div style="font-weight:var(--weight-medium);color:var(--text-primary);font-size:var(--text-sm)">Dr. ${d.profile?.firstName} ${d.profile?.lastName}</div>
          <div style="font-size:var(--text-xs);color:var(--text-muted)">${d.professional?.specialization || ''} · ₹${d.professional?.consultationFee || 0} fee</div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    results.innerHTML = `<p style="color:var(--text-danger);font-size:var(--text-sm)">Error searching doctors.</p>`;
  }
}

window.selectDoctor = (id, name, spec, fee) => {
  document.getElementById('selected-doctor-id').value = id;
  document.getElementById('doctor-search').value = `Dr. ${name}`;
  document.getElementById('doctor-results').innerHTML = '';
  const info = document.getElementById('selected-doctor-info');
  info.style.display = 'block';
  info.innerHTML = `
    <div style="display:flex;align-items:center;gap:var(--space-3)">
      <div class="avatar avatar-md" style="background:var(--gradient-brand);color:white;display:flex;align-items:center;justify-content:center">D</div>
      <div><div style="font-weight:var(--weight-medium)">Dr. ${name}</div><div style="font-size:var(--text-sm);color:var(--text-muted)">${spec} · ₹${fee} consultation fee</div></div>
    </div>
  `;
};

async function bookAppointment() {
  const form      = document.getElementById('book-form');
  const doctorId  = document.getElementById('selected-doctor-id').value;
  const date      = form.date.value;
  const time      = form.time.value;
  const reason    = form.reason.value.trim();
  const doctorName = document.getElementById('doctor-search').value.replace('Dr. ', '');

  if (!doctorId) return toast.warning('Select a doctor', 'Please search and select a doctor first.');
  if (!date || !time) return toast.warning('Pick a date & time', 'Please select your preferred appointment date and time.');

  const btn = document.getElementById('confirm-book-btn');
  btn.classList.add('loading'); btn.disabled = true;

  try {
    await createDoc('appointments', {
      patientId:  currentUser.uid,
      patientName: userData.displayName,
      doctorId,
      doctorName,
      date,
      time,
      reason,
      status: 'pending',
    });
    closeModal('book-modal');
    form.reset();
    document.getElementById('selected-doctor-info').style.display = 'none';
    toast.success('Appointment booked!', 'Your request has been sent to the doctor.');
    await loadAppointments();
  } catch (err) {
    toast.error('Booking failed', err.message);
  } finally {
    btn.classList.remove('loading'); btn.disabled = false;
  }
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

init();
