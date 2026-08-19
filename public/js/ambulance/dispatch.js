import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc, updateDocument } from '../api.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireRole: 'ambulance' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  document.getElementById('sidebar-username').textContent = userData?.displayName || 'Dispatcher';
  document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

  initModalCloseButtons();
  
  document.getElementById('new-dispatch-btn')?.addEventListener('click', () => {
    document.getElementById('dispatch-form').reset();
    openModal('dispatch-modal');
  });
  
  document.getElementById('save-dispatch-btn')?.addEventListener('click', saveDispatch);

  await loadDispatches();
}

async function loadDispatches() {
  const tbody = document.getElementById('dispatch-tbody');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Loading...</td></tr>';
  try {
    const dispatches = await queryCollection('dispatches', { orderField: 'dispatchedAt', orderDir: 'desc', limitCount: 50 });
    if (!dispatches.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No active dispatches.</td></tr>`;
      return;
    }
    
    tbody.innerHTML = dispatches.map(d => `
      <tr>
        <td><strong>${d.location || 'Unknown'}</strong></td>
        <td>${d.patientName || 'Unknown'}</td>
        <td><span class="badge badge-info">${d.vehicleId || 'Pending'}</span></td>
        <td>
          <span class="badge ${d.status === 'completed' ? 'badge-success' : 'badge-danger'}">${d.status || 'dispatched'}</span>
        </td>
        <td>
          ${d.status !== 'completed' ? `<button class="btn btn-primary btn-xs" onclick="window.markCompleted('${d.id}')">Mark Complete</button>` : '—'}
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-danger)">Failed to load dispatches.</td></tr>`;
    console.error(err);
  }
}

window.markCompleted = async (id) => {
  try {
    await updateDocument('dispatches', id, {
      status: 'completed',
      completedAt: new Date().toISOString()
    });
    toast.success('Incident Cleared', 'Ambulance is now available.');
    await loadDispatches();
  } catch (err) {
    toast.error('Failed', err.message);
  }
};

async function saveDispatch() {
  const form = document.getElementById('dispatch-form');
  const location = form.location.value.trim();
  const patientName = form.patientName.value.trim();
  const vehicleId = form.vehicleId.value;

  if (!location || !patientName) {
    return toast.warning('Missing Fields', 'Please provide location and patient info.');
  }

  const btn = document.getElementById('save-dispatch-btn');
  btn.disabled = true;
  btn.textContent = 'Sending...';

  try {
    await createDoc('dispatches', {
      location,
      patientName,
      vehicleId,
      status: 'dispatched',
      driverName: 'Assigned Driver',
      dispatchedAt: new Date().toISOString()
    });
    
    toast.success('Unit Dispatched', `${vehicleId} is en route to ${location}.`);
    closeModal('dispatch-modal');
    await loadDispatches();
  } catch (err) {
    toast.error('Dispatch Failed', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send Unit';
  }
}

init();
