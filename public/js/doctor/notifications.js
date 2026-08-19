/**
 * doctor/notifications.js — Doctor Notifications
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, updateDocument } from '../api.js';
import { timeAgo, initSidebar, updateSidebarUser, renderEmptyState } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });
  document.getElementById('mark-all-read-btn')?.addEventListener('click', markAllRead);
  await loadNotifications();
}

async function loadNotifications() {
  const container = document.getElementById('notifications-list');
  try {
    const notifications = await queryCollection('notifications', {
      filters: [{ field: 'userId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 100,
    });
    if (!notifications.length) { renderEmptyState(container, { icon: '🔔', title: 'No notifications', text: 'You have no notifications yet.' }); return; }
    container.innerHTML = notifications.map(n => `
      <div class="notif-item ${n.isRead ? '' : 'unread'}" id="notif-${n.id}" onclick="markRead('${n.id}')">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:var(--space-3)">
          <div>
            <div style="font-size:var(--text-sm);font-weight:var(--weight-medium);color:var(--text-primary)">${n.title || 'Notification'}</div>
            <div style="font-size:var(--text-sm);color:var(--text-secondary);margin-top:2px">${n.message || ''}</div>
            <div style="font-size:var(--text-xs);color:var(--text-disabled);margin-top:var(--space-2)">${timeAgo(n.createdAt)}</div>
          </div>
          ${!n.isRead ? '<span class="badge badge-primary">New</span>' : ''}
        </div>
      </div>
    `).join('');
  } catch { container.innerHTML = `<p style="color:var(--text-muted);padding:var(--space-4)">Could not load notifications.</p>`; console.log(err); }
}

window.markRead = async (id) => {
  try { await updateDocument('notifications', id, { isRead: true }); document.getElementById(`notif-${id}`)?.classList.remove('unread'); } catch {}
};

async function markAllRead() {
  try {
    const unread = await queryCollection('notifications', { filters: [{ field: 'userId', op: '==', value: currentUser.uid }, { field: 'isRead', op: '==', value: false }] });
    await Promise.all(unread.map(n => updateDocument('notifications', n.id, { isRead: true })));
    document.querySelectorAll('.notif-item.unread').forEach(el => { el.classList.remove('unread'); el.querySelector('.badge-primary')?.remove(); });
    toast.success('All read');
  } catch (err) { toast.error('Error', err.message); console.log(err); }
}

init();
