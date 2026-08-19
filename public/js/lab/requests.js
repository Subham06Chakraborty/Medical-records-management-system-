import { initRouteGuard } from '../router.js';
import { queryCollection, updateDocument } from '../api.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireRole: 'lab' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  document.getElementById('sidebar-username').textContent = userData?.displayName || 'Lab Tech';
  document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

  initModalCloseButtons();
  
  document.getElementById('save-result-btn')?.addEventListener('click', saveResult);

  await loadRequests();
}

async function loadRequests() {
  const tbody = document.getElementById('requests-tbody');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Loading...</td></tr>';
  try {
    const requests = await queryCollection('test_requests', { orderField: 'createdAt', orderDir: 'desc', limitCount: 50 });
    if (!requests.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No test requests found.</td></tr>`;
      return;
    }
    
    // Filter to only show lab tests (not diagnostic/radiology)
    const labOnly = requests.filter(r => r.testType !== 'diagnostic');

    tbody.innerHTML = labOnly.map(r => `
      <tr>
        <td><strong>${r.patientId || 'Unknown'}</strong></td>
        <td>${r.testName || '—'}</td>
        <td>${r.doctorName || '—'}</td>
        <td>
          <span class="badge ${r.status === 'completed' ? 'badge-success' : 'badge-warning'}">${r.status || 'pending'}</span>
        </td>
        <td>
          ${r.status !== 'completed' ? `<button class="btn btn-primary btn-xs" onclick="window.enterResult('${r.id}')">Complete</button>` : '—'}
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-danger)">Failed to load requests.</td></tr>`;
    console.error(err);
  }
}

window.enterResult = (id) => {
  document.getElementById('request-id').value = id;
  document.getElementById('result-notes').value = '';
  openModal('result-modal');
};

async function saveResult() {
  const id = document.getElementById('request-id').value;
  const notes = document.getElementById('result-notes').value.trim();

  if (!notes) return toast.warning('Missing Fields', 'Please enter the findings or notes.');

  const btn = document.getElementById('save-result-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    await updateDocument('test_requests', id, {
      status: 'completed',
      resultNotes: notes,
      completedAt: new Date().toISOString()
    });
    
    toast.success('Test Completed', 'The results have been recorded.');
    closeModal('result-modal');
    await loadRequests();
  } catch (err) {
    toast.error('Update Failed', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Complete Test';
  }
}

init();
