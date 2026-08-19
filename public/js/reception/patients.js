import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc } from '../api.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireRole: 'reception' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  document.getElementById('sidebar-username').textContent = userData?.displayName || 'Receptionist';
  document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

  initModalCloseButtons();
  
  document.getElementById('new-patient-btn')?.addEventListener('click', () => {
    document.getElementById('patient-form').reset();
    openModal('patient-modal');
  });
  
  document.getElementById('save-patient-btn')?.addEventListener('click', savePatient);

  await loadPatients();
}

async function loadPatients() {
  const tbody = document.getElementById('patients-tbody');
  tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Loading...</td></tr>';
  try {
    const patients = await queryCollection('patients', { orderField: 'createdAt', orderDir: 'desc', limitCount: 50 });
    if (!patients.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">No patients registered.</td></tr>`;
      return;
    }
    tbody.innerHTML = patients.map(p => `
      <tr>
        <td><strong>${p.name || 'Unknown'}</strong></td>
        <td>${p.phone || '—'}</td>
        <td>${p.gender || '—'}</td>
        <td><span class="badge badge-success">Active</span></td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-danger)">Failed to load patients.</td></tr>`;
    console.error(err);
  }
}

async function savePatient() {
  const form = document.getElementById('patient-form');
  const name = form.name.value.trim();
  const phone = form.phone.value.trim();
  const gender = form.gender.value;

  if (!name || !phone) return toast.warning('Missing Fields', 'Please provide name and phone number.');

  const btn = document.getElementById('save-patient-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    await createDoc('patients', {
      name,
      phone,
      gender,
      status: 'active',
      registeredBy: currentUser.uid
    });
    toast.success('Patient Registered', `${name} has been added to the system.`);
    closeModal('patient-modal');
    await loadPatients();
  } catch (err) {
    toast.error('Registration Failed', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Patient';
  }
}

init();
