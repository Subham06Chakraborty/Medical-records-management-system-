/**
 * doctor/consultations.js — Consultation Notes Management
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, createDoc, updateDocument, fetchDoc } from '../api.js';
import { formatDate, statusBadge, initSidebar, updateSidebarUser, renderEmptyState } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData, editingId = null;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  initModalCloseButtons();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });
  document.getElementById('new-consult-btn')?.addEventListener('click', () => { editingId = null; document.getElementById('consult-modal-title').textContent = 'New Consultation'; document.getElementById('consult-form').reset(); openModal('consult-modal'); });
  document.getElementById('save-consult-btn')?.addEventListener('click', saveConsultation);
  await loadConsultations();
}

async function loadConsultations() {
  const container = document.getElementById('consultations-list');
  container.innerHTML = '<div class="skeleton skeleton-text"></div>';
  try {
    const consultations = await queryCollection('consultations', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 100,
    });
    if (!consultations.length) { renderEmptyState(container, { icon: '💬', title: 'No consultations yet', text: 'Create consultation notes after completing appointments.' }); return; }
    container.innerHTML = consultations.map(c => `
      <div class="card" style="margin-bottom:var(--space-4)">
        <div class="card-header">
          <div>
            <div class="card-title">${c.diagnosis || 'Consultation'}</div>
            <div class="card-subtitle">Patient: ${c.patientName || c.patientId || '—'} · ${formatDate(c.createdAt)}</div>
          </div>
          <div style="display:flex;gap:var(--space-2);align-items:center">
            ${statusBadge(c.status)}
            <button class="btn btn-ghost btn-xs" onclick="editConsultation('${c.id}', ${JSON.stringify(c).replace(/'/g,"\\'")}  )">Edit</button>
          </div>
        </div>
        ${c.treatment ? `<div style="margin-bottom:var(--space-3)"><span style="font-size:var(--text-xs);color:var(--text-muted);text-transform:uppercase">Treatment</span><p style="font-size:var(--text-sm);margin-top:4px">${c.treatment}</p></div>` : ''}
        ${c.notes ? `<div><span style="font-size:var(--text-xs);color:var(--text-muted);text-transform:uppercase">Notes</span><p style="font-size:var(--text-sm);margin-top:4px">${c.notes}</p></div>` : ''}
      </div>
    `).join('');
  } catch (err) { container.innerHTML = `<p style="color:var(--text-muted)">Could not load consultations.</p>`; console.log(err); }
}

window.editConsultation = (id, data) => {
  editingId = id;
  const form = document.getElementById('consult-form');
  form.patientId.value  = data.patientId  || '';
  form.diagnosis.value  = data.diagnosis  || '';
  form.treatment.value  = data.treatment  || '';
  form.notes.value      = data.notes      || '';
  form.status.value     = data.status     || 'draft';
  document.getElementById('consult-modal-title').textContent = 'Edit Consultation';
  openModal('consult-modal');
};

async function saveConsultation() {
  const form = document.getElementById('consult-form');

  const patient_UserId = form.patientId.value.trim().toUpperCase();
  const diagnosis = form.diagnosis.value.trim();
  const treatment = form.treatment.value.trim();
  const notes = form.notes.value.trim();
  const status = form.status.value;

  if (!patient_UserId || !diagnosis) {
    return toast.warning(
      'Required fields',
      'Patient ID and diagnosis are required.'
    );
  }

  const btn = document.getElementById('save-consult-btn');
  btn.disabled = true;

  try {

    // ------------------------------------------
    // Find patient using human-readable Patient ID
    // ------------------------------------------

    const patients = await queryCollection('patients', {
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
      toast.error(
        'Patient not found',
        `No patient found with ID ${patient_UserId}.`
      );

      btn.disabled = false;
      return;
    }

    const patient = patients[0];

    // Firebase UID
    const patientUid = patient.uid || patient.id;

    // Patient name
    const patientName =
      `${patient.profile?.firstName || ''} ${patient.profile?.lastName || ''}`.trim();


    // ------------------------------------------
    // Consultation data
    // ------------------------------------------

    const data = {

      // Human-readable ID
      patient_UserId: patient_UserId,

      // Internal Firebase UID
      patientUid: patientUid,

      // Patient name
      patientName: patientName,

      // Doctor information
      doctorId: currentUser.uid,

      doctorName:
        `${userData.firstName} ${userData.lastName}`,

      // Consultation information
      diagnosis,
      treatment,
      notes,
      status
    };


    // ------------------------------------------
    // Save / update
    // ------------------------------------------

    if (editingId) {

      await updateDocument(
        'consultations',
        editingId,
        data
      );

      toast.success(
        'Consultation updated'
      );

    } else {

      await createDoc(
        'consultations',
        data
      );

      toast.success(
        'Consultation saved'
      );
    }


    closeModal('consult-modal');

    await loadConsultations();

  } catch (err) {

    console.error(
      'Save consultation error:',
      err
    );

    toast.error(
      'Error',
      err.message
    );

  } finally {

    btn.disabled = false;

  }
}

init();
