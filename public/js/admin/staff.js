import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc } from '../api.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireRole: 'admin' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  document.getElementById('sidebar-username').textContent = userData?.displayName || 'Admin';
  document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

  initModalCloseButtons();
  
  document.getElementById('new-staff-btn')?.addEventListener('click', () => {
    document.getElementById('staff-form').reset();
    openModal('staff-modal');
  });
  
  document.getElementById('save-staff-btn')?.addEventListener('click', saveStaff);

  await loadStaff();
}

async function loadStaff() {
  const tbody = document.getElementById('staff-tbody');
  tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Loading...</td></tr>';
  try {
    const staffMembers = await queryCollection('users', { orderField: 'firstName', limitCount: 50 });
    if (!staffMembers.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">No staff found.</td></tr>`;
      return;
    }
    // Filter out patients if we only want staff, or just rely on roles
    const staffOnly = staffMembers.filter(s => s.role !== 'patient');
    
    tbody.innerHTML = staffOnly.map(s => `
      <tr>
        <td><strong>${s.firstName} ${s.lastName || ''}</strong></td>
        <td><span class="badge badge-primary">${s.role}</span></td>
        <td>${s.department || 'General'}</td>
        <td><span class="badge badge-success">Active</span></td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-danger)">Failed to load staff.</td></tr>`;
    console.error(err);
  }
}

async function saveStaff() {
  const form = document.getElementById('staff-form');
  const name = form.name.value.trim();
  const role = form.role.value;
  const department = form.department.value.trim();

  if (!name) return toast.warning('Missing Fields', 'Please provide a name.');

  const btn = document.getElementById('save-staff-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    // In a real app, adding staff might require creating auth credentials. 
    // Here we just write to the users collection for the MVP representation.
    const [firstName, ...rest] = name.split(' ');
    await createDoc('users', {
      firstName,
      lastName: rest.join(' '),
      role,
      department,
      displayName: name,
      createdAt: new Date().toISOString()
    });
    
    toast.success('Staff Added', `${name} has been added to the system.`);
    closeModal('staff-modal');
    await loadStaff();
  } catch (err) {
    toast.error('Add Failed', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Staff';
  }
}

init();
