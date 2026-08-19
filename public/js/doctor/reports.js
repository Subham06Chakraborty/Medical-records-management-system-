/**
 * doctor/reports.js — Lab Report Upload Management
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc, updateDocument } from '../api.js';
import { formatDate, statusBadge, initSidebar, updateSidebarUser, renderEmptyState } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';
import { ref, uploadBytesResumable, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';
import { storage } from '../firebase.js';

let currentUser, userData, selectedFile = null, currentRequestId = null;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  initModalCloseButtons();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });

  document.getElementById('report-file')?.addEventListener('change', (e) => {
    selectedFile = e.target.files[0];
    if (selectedFile) document.getElementById('selected-file-name').textContent = selectedFile.name;
  });

  document.getElementById('upload-report-btn')?.addEventListener('click', uploadReport);
  await loadRequests();
}

async function loadRequests() {
  const container = document.getElementById('reports-list');
  container.innerHTML = '<div class="skeleton skeleton-text"></div>';
  try {
    const [requests, reports] = await Promise.all([
      queryCollection('labRequests', { filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }], orderField: 'createdAt', orderDir: 'desc', limitCount: 100 }),
      queryCollection('labReports',  { filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }], orderField: 'createdAt', orderDir: 'desc', limitCount: 100 }),
    ]);

    if (!requests.length && !reports.length) {
      renderEmptyState(container, { icon: '📄', title: 'No report requests', text: 'Lab reports will appear here after test requests are created.' });
      return;
    }

    // Group: pending requests (need upload) + uploaded reports
    const pendingHTML = requests.filter(r => r.status !== 'cancelled' && r.status !== 'completed').map(r => `
      <div class="card" style="margin-bottom:var(--space-4)">
        <div class="card-header">
          <div><div class="card-title">${r.testName || 'Lab Test'}</div><div class="card-subtitle">Patient: ${r.patientName || r.patientId} · ${formatDate(r.createdAt)}</div></div>
          <div style="display:flex;gap:var(--space-2);align-items:center">${statusBadge(r.status)}<button class="btn btn-primary btn-sm" onclick="openUpload('${r.id}','${r.patientId}','${r.testName}','${r.patientName||''}')">Upload Report</button></div>
        </div>
        ${r.notes ? `<p style="font-size:var(--text-sm);color:var(--text-muted)">${r.notes}</p>` : ''}
      </div>
    `).join('');

    const uploadedHTML = reports.map(r => `
      <div class="card" style="margin-bottom:var(--space-4)">
        <div class="card-header">
          <div><div class="card-title">${r.testName || 'Report'}</div><div class="card-subtitle">Patient: ${r.patientName||r.patientId} · ${formatDate(r.createdAt)}</div></div>
          <span class="badge badge-success">Uploaded</span>
        </div>
        ${r.notes ? `<p style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-3)">${r.notes}</p>` : ''}
        ${r.fileUrl ? `<a href="${r.fileUrl}" target="_blank" class="btn btn-outline btn-sm">📥 View Report</a>` : ''}
      </div>
    `).join('');

    container.innerHTML = (pendingHTML || '') + (uploadedHTML || '');
  } catch (err) { container.innerHTML = `<p style="color:var(--text-muted)">Could not load reports.</p>`; console.log(err); }
}

window.openUpload = (requestId, patientId, testName, patientName) => {
  currentRequestId = requestId;
  document.getElementById('report-request-id').value = requestId;
  selectedFile = null;
  document.getElementById('selected-file-name').textContent = '';
  document.getElementById('upload-form').reset();
  openModal('upload-modal');
};

async function uploadReport() {
  if (!selectedFile) return toast.warning('No file', 'Please select a PDF or image file.');
  if (!currentRequestId) return;

  const btn = document.getElementById('upload-report-btn');
  btn.disabled = true; btn.textContent = 'Uploading…';

  try {
    // Upload file to Storage
    const storageRef = ref(storage, `reports/${currentRequestId}/${selectedFile.name}`);
    const uploadTask = uploadBytesResumable(storageRef, selectedFile);

    await new Promise((resolve, reject) => {
      uploadTask.on('state_changed', null, reject, resolve);
    });

    const fileUrl = await getDownloadURL(storageRef);
    const notes   = document.getElementById('rep-notes').value.trim();

    // Create report doc
    await createDoc('labReports', {
      requestId: currentRequestId, fileUrl, notes,
      doctorId:   currentUser.uid,
      doctorName: `${userData.firstName} ${userData.lastName}`,
      testName:   selectedFile.name,
    });

    // Update request status
    await updateDocument('labRequests', currentRequestId, { status: 'completed' });

    toast.success('Report uploaded!', 'The patient can now view this report.');
    closeModal('upload-modal');
    await loadRequests();
  } catch (err) { toast.error('Upload failed', err.message); }
  finally { btn.disabled = false; btn.textContent = 'Upload Report'; }
}

init();
