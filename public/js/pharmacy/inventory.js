import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc } from '../api.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireRole: 'pharmacy' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  document.getElementById('sidebar-username').textContent = userData?.displayName || 'Pharmacist';
  document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

  initModalCloseButtons();
  
  document.getElementById('new-item-btn')?.addEventListener('click', () => {
    document.getElementById('inventory-form').reset();
    openModal('inventory-modal');
  });
  
  document.getElementById('save-item-btn')?.addEventListener('click', saveItem);

  await loadInventory();
}

async function loadInventory() {
  const tbody = document.getElementById('inventory-tbody');
  tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Loading...</td></tr>';
  try {
    const items = await queryCollection('inventory', { orderField: 'itemName', limitCount: 50 });
    if (!items.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">No items in inventory.</td></tr>`;
      return;
    }
    tbody.innerHTML = items.map(i => `
      <tr>
        <td><strong>${i.itemName || 'Unknown'}</strong></td>
        <td><span class="badge badge-info">${i.category || 'General'}</span></td>
        <td><span class="badge ${i.stock < 20 ? 'badge-danger' : 'badge-success'}">${i.stock}</span></td>
        <td>₹${i.price || 0}</td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-danger)">Failed to load inventory.</td></tr>`;
    console.error(err);
  }
}

async function saveItem() {
  const form = document.getElementById('inventory-form');
  const itemName = form.itemName.value.trim();
  const category = form.category.value.trim();
  const stock = parseInt(form.stock.value, 10);
  const price = parseFloat(form.price.value);

  if (!itemName || isNaN(stock) || isNaN(price)) {
    return toast.warning('Missing Fields', 'Please provide valid name, stock, and price.');
  }

  const btn = document.getElementById('save-item-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    await createDoc('inventory', { itemName, category, stock, price });
    toast.success('Item Added', `${itemName} has been added to inventory.`);
    closeModal('inventory-modal');
    await loadInventory();
  } catch (err) {
    toast.error('Add Failed', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save Item';
  }
}

init();
