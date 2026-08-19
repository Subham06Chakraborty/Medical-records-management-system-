/**
 * doctor/test-requests.js — Lab/Diagnostic Test Request Management
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc, updateDocument } from '../api.js';
import { formatDate, statusBadge, initSidebar, updateSidebarUser, renderTableSkeleton } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  initModalCloseButtons();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });
  document.getElementById('new-test-btn')?.addEventListener('click', () => { document.getElementById('test-form').reset(); openModal('test-modal'); });
  document.getElementById('save-test-btn')?.addEventListener('click', saveTestRequest);
  await loadTests();
}

async function loadTests() {
  const tbody = document.getElementById('tests-tbody');
  renderTableSkeleton(tbody, 6);
  try {
    const tests = await queryCollection('test_requests', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 100,
    });
    if (!tests.length) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-state-icon">🔬</div><div class="empty-state-title">No test requests yet</div><p class="empty-state-text">Use the button above to request a lab or diagnostic test.</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = tests.map(t => `
      <tr>
        <td><strong>${t.patientName || t.patientId || '—'}</strong></td>
        <td>${t.testName || '—'}</td>
        <td><span class="badge badge-info">${t.testType === 'diagnostic' ? 'Diagnostic' : 'Lab'}</span></td>
        <td>${formatDate(t.createdAt)}</td>
        <td>${statusBadge(t.status)}</td>
        <td>${t.status === 'pending' ? `<button class="btn btn-danger btn-xs" onclick="cancelTest('${t.id}')">Cancel</button>` : '—'}</td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Could not load test requests.</td></tr>`;
    console.log(err);
  }
}

async function saveTestRequest() {
  const form = document.getElementById('test-form');
  const data = {
    patientId:  form.patientId.value.trim(),
    testName:   form.testName.value.trim(),
    testType:   form.testType.value,
    notes:      form.notes.value.trim(),
    status:     'pending',
    doctorId:   currentUser.uid,
    doctorName: `${userData.firstName} ${userData.lastName}`,
  };
  if (!data.patientId || !data.testName) return toast.warning('Required', 'Patient ID and test name are required.');
  const btn = document.getElementById('save-test-btn');
  btn.disabled = true;
  try {
    await createDoc('test_requests', data);
    toast.success('Test request sent!', 'The patient will be notified.');
    closeModal('test-modal');
    await loadTests();
  } catch (err) { toast.error('Error', err.message); }
  finally { btn.disabled = false; }
}

window.cancelTest = async (id) => {
  const { confirmDialog } = await import('../modal.js');
  const ok = await confirmDialog({ title: 'Cancel Test Request', message: 'Cancel this test request?', confirmLabel: 'Cancel Request', variant: 'danger' });
  if (!ok) return;
  try {
    await updateDocument('test_requests', id, { status: 'cancelled' });
    toast.success('Request cancelled');
    await loadTests();
  } catch (err) { toast.error('Error', err.message); }
};

init();
