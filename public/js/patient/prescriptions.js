/**
 * patient/prescriptions.js — Prescriptions + Notifications Logic
 */
import { initRouteGuard }  from '../router.js';
import { queryCollection, updateDocument } from '../api.js';
import { formatDate, initSidebar, updateSidebarUser, renderEmptyState, timeAgo } from '../ui.js';
import { toast }           from '../toast.js';
import { logout }          from '../auth.js';

let currentUser, userData;
const PAGE = window.location.pathname;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'patient' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });

  if (PAGE.includes('prescriptions')) loadPrescriptions();
  else if (PAGE.includes('notifications')) loadNotifications();
}

async function loadPrescriptions() {
  const container = document.getElementById('prescriptions-list');
  if (!container) return;
  container.innerHTML = '<div class="skeleton skeleton-text"></div><div class="skeleton skeleton-text" style="width:70%"></div>';
  try {
    const prescriptions = await queryCollection('prescriptions', {
      filters:    [{ field: 'patientId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 100,
    });
    if (!prescriptions.length) {
      renderEmptyState(container, { icon: '💊', title: 'No prescriptions yet', text: 'Prescriptions from your doctors will appear here.' });
      return;
    }
    container.innerHTML = prescriptions.map(p => `
      <div class="card" style="margin-bottom:var(--space-4)">
        <div class="card-header">
          <div>
            <div class="card-title">${p.diagnosis || 'Prescription'}</div>
            <div class="card-subtitle">Dr. ${p.doctorName || '—'} · ${formatDate(p.createdAt)}</div>
          </div>
          <span class="badge badge-success">Active</span>
        </div>
        ${p.medicines?.length ? `
          <div>
            <div style="font-size:var(--text-xs);color:var(--text-muted);text-transform:uppercase;margin-bottom:var(--space-2)">Medicines</div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead>
                <tbody>
                  ${p.medicines.map(m => `
                    <tr>
                      <td><strong>${m.name || '—'}</strong></td>
                      <td>${m.dosage || '—'}</td>
                      <td>${m.frequency || '—'}</td>
                      <td>${m.duration || '—'}</td>
                      <td>${m.instructions || '—'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : ''}
        ${p.notes ? `<div style="margin-top:var(--space-3);padding-top:var(--space-3);border-top:1px solid var(--surface-border-subtle)"><span style="font-size:var(--text-xs);color:var(--text-muted)">Doctor Notes: </span><span style="font-size:var(--text-sm)">${p.notes}</span></div>` : ''}
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted)">Could not load prescriptions.</p>`;
  }
}

async function loadNotifications() {
  const container = document.getElementById('notifications-list');
  if (!container) return;

  document.getElementById('mark-all-read-btn')?.addEventListener('click', markAllRead);

  try {
    const notifications = await queryCollection('notifications', {
      filters:    [{ field: 'userId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 50,
    });

    if (!notifications.length) {
      renderEmptyState(container, { icon: '🔔', title: 'No notifications', text: 'Your notifications will appear here.' });
      return;
    }

    container.innerHTML = notifications.map(n => `
      <div class="notif-item ${n.isRead ? '' : 'unread'}" id="notif-${n.id}" onclick="markRead('${n.id}')">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:var(--space-3)">
          <div style="flex:1">
            <div style="font-size:var(--text-sm);font-weight:var(--weight-medium);color:var(--text-primary)">${n.title || 'Notification'}</div>
            <div style="font-size:var(--text-sm);color:var(--text-secondary);margin-top:2px">${n.message || ''}</div>
            <div style="font-size:var(--text-xs);color:var(--text-disabled);margin-top:var(--space-2)">${timeAgo(n.createdAt)}</div>
          </div>
          ${!n.isRead ? '<span class="badge badge-primary" style="flex-shrink:0">New</span>' : ''}
        </div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted);padding:var(--space-4)">Could not load notifications.</p>`;
  }
}

window.markRead = async (id) => {
  try {
    await updateDocument('notifications', id, { isRead: true });
    const el = document.getElementById(`notif-${id}`);
    el?.classList.remove('unread');
    el?.querySelector('.badge-primary')?.remove();
  } catch {}
};

async function markAllRead() {
  try {
    const unread = await queryCollection('notifications', {
      filters: [{ field: 'userId', op: '==', value: currentUser.uid }, { field: 'isRead', op: '==', value: false }],
    });
    await Promise.all(unread.map(n => updateDocument('notifications', n.id, { isRead: true })));
    document.querySelectorAll('.notif-item.unread').forEach(el => {
      el.classList.remove('unread');
      el.querySelector('.badge-primary')?.remove();
    });
    toast.success('All notifications marked as read');
  } catch (err) {
    toast.error('Error', err.message);
  }
}

init();
