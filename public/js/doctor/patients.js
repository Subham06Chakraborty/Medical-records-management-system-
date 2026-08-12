/**
 * doctor/patients.js — Doctor's Patient List
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, fetchDoc } from '../api.js';
import { formatDate, initSidebar, updateSidebarUser, renderEmptyState, getInitials } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData, allPatients = [];

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  initModalCloseButtons();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });

  const searchInput = document.getElementById('patient-search');
  searchInput?.addEventListener('input', (e) => filterPatients(e.target.value));

  await loadPatients();
}

async function loadPatients() {
  const container = document.getElementById('patients-list');
  container.innerHTML = '<div class="skeleton skeleton-text"></div><div class="skeleton skeleton-text" style="width:70%"></div>';

  try {
    // Get unique patients from appointments
    const appointments = await queryCollection('appointments', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 500,
    });

    const seen = new Set();
    allPatients = [];
    for (const a of appointments) {
      if (!seen.has(a.patientId)) {
        seen.add(a.patientId);
        allPatients.push({ id: a.patientId, name: a.patientName, lastVisit: a.date });
      }
    }

    renderPatients(allPatients, container);
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted)">Could not load patients.</p>`;
  }
}

function renderPatients(patients, container) {
  if (!patients.length) {
    renderEmptyState(container, { icon: '👥', title: 'No patients yet', text: 'Patients who book appointments with you will appear here.' });
    return;
  }

  container.innerHTML = `
    <div class="grid-auto">
      ${patients.map(p => `
        <div class="card card-interactive" onclick="viewPatient('${p.id}')">
          <div style="display:flex;align-items:center;gap:var(--space-3)">
            <div class="avatar avatar-lg" style="background:var(--gradient-brand);color:white;display:flex;align-items:center;justify-content:center;font-size:var(--text-base)">${getInitials(p.name || 'P')}</div>
            <div style="flex:1">
              <div style="font-weight:var(--weight-semibold);color:var(--text-primary)">${p.name || 'Patient'}</div>
              <div style="font-size:var(--text-xs);color:var(--text-muted)">Last visit: ${formatDate(p.lastVisit)}</div>
            </div>
          </div>
          <div class="card-footer" style="margin-top:var(--space-3)">
            <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();viewPatient('${p.id}')">View Profile</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function filterPatients(query) {
  const filtered = allPatients.filter(p =>
    (p.name || '').toLowerCase().includes(query.toLowerCase())
  );
  renderPatients(filtered, document.getElementById('patients-list'));
}

window.viewPatient = async (uid) => {
  const body = document.getElementById('patient-detail-body');
  body.innerHTML = '<div class="spinner" style="margin:2rem auto"></div>';
  openModal('patient-modal');

  try {
    const [patient, appointments, prescriptions] = await Promise.all([
      fetchDoc('patients', uid),
      queryCollection('appointments', { filters: [{ field: 'patientId', op: '==', value: uid }, { field: 'doctorId', op: '==', value: currentUser.uid }], orderField: 'createdAt', orderDir: 'desc', limitCount: 10 }),
      queryCollection('prescriptions', { filters: [{ field: 'patientId', op: '==', value: uid }, { field: 'doctorId', op: '==', value: currentUser.uid }], orderField: 'createdAt', orderDir: 'desc', limitCount: 5 }),
    ]);

    if (!patient) { body.innerHTML = '<p class="text-center">Patient data not found.</p>'; return; }

    const { profile, medicalInfo, emergencyContact } = patient;
    body.innerHTML = `
      <div style="display:flex;align-items:center;gap:var(--space-4);margin-bottom:var(--space-6)">
        <div class="avatar avatar-xl" style="background:var(--gradient-brand);color:white;display:flex;align-items:center;justify-content:center;font-size:var(--text-2xl)">${getInitials(`${profile.firstName} ${profile.lastName}`)}</div>
        <div>
          <h3>${profile.firstName} ${profile.lastName}</h3>
          <p style="color:var(--text-muted);font-size:var(--text-sm)">${profile.gender || ''} ${profile.dateOfBirth ? '· DOB: ' + formatDate(profile.dateOfBirth) : ''}</p>
          <p style="color:var(--text-muted);font-size:var(--text-sm)">${profile.phone || ''}</p>
        </div>
      </div>

      <div class="grid-2" style="gap:var(--space-4);margin-bottom:var(--space-5)">
        <div class="card">
          <div class="card-title" style="margin-bottom:var(--space-3)">Medical Info</div>
          <div style="font-size:var(--text-sm)">
            <div><strong>Blood Group:</strong> ${medicalInfo?.bloodGroup || '—'}</div>
            <div style="margin-top:var(--space-2)"><strong>Allergies:</strong> ${(medicalInfo?.allergies || []).join(', ') || 'None'}</div>
            <div style="margin-top:var(--space-2)"><strong>Conditions:</strong> ${(medicalInfo?.chronicConditions || []).join(', ') || 'None'}</div>
            <div style="margin-top:var(--space-2)"><strong>Medications:</strong> ${(medicalInfo?.currentMedications || []).join(', ') || 'None'}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-title" style="margin-bottom:var(--space-3)">Emergency Contact</div>
          <div style="font-size:var(--text-sm)">
            <div><strong>Name:</strong> ${emergencyContact?.name || '—'}</div>
            <div style="margin-top:var(--space-2)"><strong>Relation:</strong> ${emergencyContact?.relation || '—'}</div>
            <div style="margin-top:var(--space-2)"><strong>Phone:</strong> ${emergencyContact?.phone || '—'}</div>
          </div>
        </div>
      </div>

      <div style="margin-bottom:var(--space-4)">
        <div class="card-title" style="margin-bottom:var(--space-3)">Appointment History (with you)</div>
        ${appointments.length ? `
          <div class="table-wrap"><table><thead><tr><th>Date</th><th>Time</th><th>Status</th><th>Reason</th></tr></thead><tbody>
            ${appointments.map(a => `<tr><td>${formatDate(a.date)}</td><td>${a.time||'—'}</td><td>${statusBadge(a.status)}</td><td>${a.reason||'—'}</td></tr>`).join('')}
          </tbody></table></div>
        ` : '<p style="color:var(--text-muted);font-size:var(--text-sm)">No appointment history.</p>'}
      </div>
    `;
  } catch (err) {
    body.innerHTML = `<p style="color:var(--color-danger-500)">Error: ${err.message}</p>`;
  }
};

init();
