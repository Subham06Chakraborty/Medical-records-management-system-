/**
 * doctor/prescriptions.js — Prescriptions Management
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc } from '../api.js';
import { formatDate, initSidebar, updateSidebarUser, renderEmptyState } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData, medicineCount = 1;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  initModalCloseButtons();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });
  document.getElementById('new-rx-btn')?.addEventListener('click', () => { document.getElementById('rx-form').reset(); medicineCount = 1; openModal('rx-modal'); });
  document.getElementById('add-medicine-btn')?.addEventListener('click', addMedicineRow);
  document.getElementById('save-rx-btn')?.addEventListener('click', savePrescription);
  await loadPrescriptions();
}

async function loadPrescriptions() {
  const container = document.getElementById('prescriptions-list');
  container.innerHTML = '<div class="skeleton skeleton-text"></div>';
  try {
    const prescriptions = await queryCollection('prescriptions', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 100,
    });
    if (!prescriptions.length) { renderEmptyState(container, { icon: '💊', title: 'No prescriptions issued yet', text: 'Use the button above to issue a new prescription.' }); return; }
    container.innerHTML = prescriptions.map(p => `
      <div class="card" style="margin-bottom:var(--space-4)">
        <div class="card-header">
          <div><div class="card-title">${p.diagnosis || 'Prescription'}</div><div class="card-subtitle">Patient: ${p.patientName || p.patient_UserId} · ${formatDate(p.createdAt)}</div></div>
        </div>
        ${p.medicines?.length ? `
          <div class="table-wrap"><table><thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead><tbody>
            ${p.medicines.map(m => `<tr><td><strong>${m.name||'—'}</strong></td><td>${m.dosage||'—'}</td><td>${m.frequency||'—'}</td><td>${m.duration||'—'}</td><td>${m.instructions||'—'}</td></tr>`).join('')}
          </tbody></table></div>` : ''}
        ${p.notes ? `<p style="font-size:var(--text-sm);color:var(--text-muted);margin-top:var(--space-3)">Notes: ${p.notes}</p>` : ''}
      </div>
    `).join('');
  } catch (err) { container.innerHTML = `<p style="color:var(--text-muted)">Could not load prescriptions.</p>`; console.log(err); }
}

function addMedicineRow() {
  const idx = medicineCount++;
  const list = document.getElementById('medicines-list');
  const row = document.createElement('div');
  row.className = 'medicine-entry card';
  row.style.marginBottom = 'var(--space-3)';
  row.innerHTML = `
    <div style="display:flex;justify-content:flex-end;margin-bottom:var(--space-2)">
      <button type="button" class="btn btn-ghost btn-xs" style="color:var(--color-danger-500)" onclick="this.closest('.medicine-entry').remove()">Remove</button>
    </div>
    <div class="form-row"><div class="form-group"><label class="form-label">Medicine Name</label><input type="text" name="med-name-${idx}" class="form-input" placeholder="e.g. Ibuprofen"></div><div class="form-group"><label class="form-label">Dosage</label><input type="text" name="med-dose-${idx}" class="form-input" placeholder="e.g. 400mg"></div></div>
    <div class="form-row"><div class="form-group"><label class="form-label">Frequency</label><input type="text" name="med-freq-${idx}" class="form-input" placeholder="e.g. Three times daily"></div><div class="form-group"><label class="form-label">Duration</label><input type="text" name="med-dur-${idx}" class="form-input" placeholder="e.g. 3 days"></div></div>
    <div class="form-group"><label class="form-label">Instructions</label><input type="text" name="med-instr-${idx}" class="form-input" placeholder="e.g. Before meals"></div>
  `;
  list.appendChild(row);
}

async function savePrescription() {
  const form = document.getElementById('rx-form');
  const patient_UserId = form.patientId.value.trim();
  const diagnosis = form.diagnosis.value.trim();
  if (!patient_UserId || !diagnosis) return toast.warning('Required', 'Patient ID and diagnosis are required.');

  let patient;
  try {

    const patients =
      await queryCollection('patients', {
        filters: [
          {
            field: 'patient_UserId',
            op: '==',
            value: patient_UserId
          }
        ],
        limitCount: 1
      });

    if (!patients.length) {

      return toast.warning(
        'Patient not found',
        `No patient found with ID ${patient_UserId}.`
      );

    }

    patient = patients[0];

  } catch (err) {

    console.error(
      'Patient lookup failed:',
      err
    );

    return toast.error(
      'Error',
      'Could not find the patient.'
    );

  }

  // Firebase UID of the patient
  const patientUid =
    patient.uid || patient.id;

  // Collect medicines
  const entries = document.querySelectorAll('.medicine-entry');
  const medicines = [];
  entries.forEach((entry, i) => {
    const idx = entry.querySelector('input[type="text"]')?.name?.split('-').pop() || i;
    const name = form[`med-name-${idx}`]?.value.trim();
    if (name) medicines.push({
      name, dosage: form[`med-dose-${idx}`]?.value.trim() || '',
      frequency: form[`med-freq-${idx}`]?.value.trim() || '',
      duration:  form[`med-dur-${idx}`]?.value.trim() || '',
      instructions: form[`med-instr-${idx}`]?.value.trim() || '',
    });
  });

  const btn = document.getElementById('save-rx-btn');
  btn.disabled = true;
  try {
    await createDoc('prescriptions', {
      patientUid, patient_UserId, diagnosis, medicines, notes: form.notes.value.trim(),
      doctorId: currentUser.uid, doctorName: `${userData.firstName} ${userData.lastName}`,
    });
    toast.success('Prescription issued!');
    closeModal('rx-modal');
    await loadPrescriptions();
  } catch (err) { toast.error('Error', err.message); }
  finally { btn.disabled = false; }
}

init();
