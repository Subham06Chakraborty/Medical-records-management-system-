import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc } from '../api.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';
import { formatDate } from '../ui.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireRole: 'nurse' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  document.getElementById('sidebar-username').textContent = userData?.displayName || 'Nurse';
  document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

  initModalCloseButtons();
  
  document.getElementById('new-vitals-btn')?.addEventListener('click', () => {
    document.getElementById('vitals-form').reset();
    openModal('vitals-modal');
  });
  
  document.getElementById('save-vitals-btn')?.addEventListener('click', saveVitals);

  await loadVitals();
}

async function loadVitals() {
  const tbody = document.getElementById('vitals-tbody');
  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Loading...</td></tr>';
  try {
    const vitals = await queryCollection('vitals', { orderField: 'recordedAt', orderDir: 'desc', limitCount: 50 });
    if (!vitals.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">No vitals recorded.</td></tr>`;
      return;
    }
    tbody.innerHTML = vitals.map(v => `
      <tr>
        <td><strong>${v.patientId || 'Unknown'}</strong></td>
        <td>${v.hr} bpm</td>
        <td>${v.bp}</td>
        <td>${v.o2}%</td>
        <td>${v.temp}°F</td>
        <td>${formatDate(v.recordedAt)}</td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-danger)">Failed to load vitals.</td></tr>`;
    console.error(err);
  }
}

async function saveVitals() {
  const form = document.getElementById('vitals-form');
  const patientId = form.patientId.value.trim();
  const hr = parseInt(form.hr.value, 10);
  const bp = form.bp.value.trim();
  const o2 = parseInt(form.o2.value, 10);
  const temp = parseFloat(form.temp.value);

  if (!patientId || isNaN(hr) || !bp || isNaN(o2) || isNaN(temp)) {
    return toast.warning('Missing Fields', 'Please fill in all vitals fields correctly.');
  }

  const btn = document.getElementById('save-vitals-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    await createDoc('vitals', {
      patientId,
      hr, bp, o2, temp,
      recordedBy: currentUser.uid,
      recordedAt: new Date().toISOString()
    });
    
    toast.success('Vitals Logged', `Vitals for ${patientId} have been saved.`);
    closeModal('vitals-modal');
    await loadVitals();
  } catch (err) {
    toast.error('Log Failed', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Vitals';
  }
}

init();
