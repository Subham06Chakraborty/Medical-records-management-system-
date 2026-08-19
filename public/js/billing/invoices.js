import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc, updateDocument } from '../api.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireRole: 'billing' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  document.getElementById('sidebar-username').textContent = userData?.displayName || 'Billing Staff';
  document.getElementById('logout-btn').addEventListener('click', async () => { await logout(); window.location.replace('/index.html'); });

  initModalCloseButtons();
  
  document.getElementById('new-invoice-btn')?.addEventListener('click', () => {
    document.getElementById('invoice-form').reset();
    openModal('invoice-modal');
  });
  
  document.getElementById('save-invoice-btn')?.addEventListener('click', saveInvoice);

  await loadInvoices();
}

async function loadInvoices() {
  const tbody = document.getElementById('invoices-tbody');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Loading...</td></tr>';
  try {
    const invoices = await queryCollection('invoices', { orderField: 'generatedAt', orderDir: 'desc', limitCount: 50 });
    if (!invoices.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No invoices found.</td></tr>`;
      return;
    }
    
    tbody.innerHTML = invoices.map(i => `
      <tr>
        <td><strong>${i.patientName || 'Unknown'}</strong></td>
        <td>${i.type || 'General'}</td>
        <td>₹${i.amount}</td>
        <td>
          <span class="badge ${i.status === 'paid' ? 'badge-success' : 'badge-warning'}">${i.status || 'unpaid'}</span>
        </td>
        <td>
          ${i.status !== 'paid' ? `<button class="btn btn-primary btn-xs" onclick="window.markPaid('${i.id}')">Mark Paid</button>` : '—'}
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-danger)">Failed to load invoices.</td></tr>`;
    console.error(err);
  }
}

window.markPaid = async (id) => {
  try {
    await updateDocument('invoices', id, {
      status: 'paid',
      paidAt: new Date().toISOString(),
      processedBy: currentUser.uid
    });
    toast.success('Payment Received', 'Invoice has been marked as paid.');
    await loadInvoices();
  } catch (err) {
    toast.error('Payment Failed', err.message);
  }
};

async function saveInvoice() {
  const form = document.getElementById('invoice-form');
  const patientName = form.patientName.value.trim();
  const type = form.type.value;
  const amount = parseFloat(form.amount.value);

  if (!patientName || isNaN(amount)) {
    return toast.warning('Missing Fields', 'Please provide a valid patient name and amount.');
  }

  const btn = document.getElementById('save-invoice-btn');
  btn.disabled = true;
  btn.textContent = 'Saving...';

  try {
    await createDoc('invoices', {
      patientName,
      type,
      amount,
      status: 'unpaid',
      insuranceClaim: false,
      generatedAt: new Date().toISOString()
    });
    
    toast.success('Invoice Created', `Invoice for ${patientName} generated.`);
    closeModal('invoice-modal');
    await loadInvoices();
  } catch (err) {
    toast.error('Creation Failed', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Create Invoice';
  }
}

init();
