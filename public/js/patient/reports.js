/**
 * patient/reports.js — Lab Reports Logic
 */
import { initRouteGuard }  from '../router.js';
import { queryCollection } from '../api.js';
import { formatDate, initSidebar, updateSidebarUser, renderEmptyState, statusBadge } from '../ui.js';
import { toast }           from '../toast.js';
import { logout }          from '../auth.js';
import { ref, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';
import { storage }         from '../firebase.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'patient' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });
  await loadReports();
}

async function loadReports() {
  const container = document.getElementById('reports-list');
  if (!container) return;
  container.innerHTML = '<div class="skeleton skeleton-text"></div><div class="skeleton skeleton-text" style="width:70%"></div>';

  try {
    const [labReports, labRequests] = await Promise.all([
      queryCollection('labReports', {
        filters:    [{ field: 'patientId', op: '==', value: currentUser.uid }],
        orderField: 'createdAt', orderDir: 'desc', limitCount: 100,
      }),
      queryCollection('labRequests', {
        filters:    [{ field: 'patientId', op: '==', value: currentUser.uid }],
        orderField: 'createdAt', orderDir: 'desc', limitCount: 100,
      }),
    ]);

    if (!labReports.length && !labRequests.length) {
      renderEmptyState(container, { icon: '📄', title: 'No reports yet', text: 'Your lab and diagnostic reports will appear here when uploaded by your doctor.' });
      return;
    }

    // Show pending requests first, then uploaded reports
    const pendingHTML = labRequests.filter(r => r.status !== 'completed').map(r => `
      <div class="card" style="margin-bottom:var(--space-4)">
        <div class="card-header">
          <div>
            <div class="card-title">${r.testName || 'Lab Test'}</div>
            <div class="card-subtitle">Requested by Dr. ${r.doctorName || '—'} · ${formatDate(r.createdAt)}</div>
          </div>
          ${statusBadge(r.status)}
        </div>
        <p style="font-size:var(--text-sm);color:var(--text-muted)">Results pending upload by doctor.</p>
      </div>
    `).join('');

    const reportsHTML = labReports.map(r => `
      <div class="card" style="margin-bottom:var(--space-4)">
        <div class="card-header">
          <div>
            <div class="card-title">${r.testName || 'Lab Report'}</div>
            <div class="card-subtitle">Uploaded by Dr. ${r.doctorName || '—'} · ${formatDate(r.createdAt)}</div>
          </div>
          <span class="badge badge-success">Uploaded</span>
        </div>
        ${r.notes ? `<p style="font-size:var(--text-sm);color:var(--text-secondary);margin-bottom:var(--space-3)">${r.notes}</p>` : ''}
        ${r.fileUrl ? `
          <div class="card-footer">
            <a href="${r.fileUrl}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">📥 Download Report</a>
          </div>
        ` : ''}
      </div>
    `).join('');

    container.innerHTML = pendingHTML + reportsHTML;
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted)">Could not load reports.</p>`;
    console.log(err);
  }
}

init();
