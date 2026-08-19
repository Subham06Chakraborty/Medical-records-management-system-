/**
 * patient/health-records.js — Health Records + Consultations + Emergency Card Logic
 */
import { initRouteGuard }  from '../router.js';
import { queryCollection, fetchDoc, updateDocument } from '../api.js';
import { formatDate, initSidebar, updateSidebarUser, renderEmptyState, renderTableSkeleton } from '../ui.js';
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

  if (PAGE.includes('health-records')) loadHealthRecords();
  else if (PAGE.includes('consultations')) loadConsultations();
  else if (PAGE.includes('emergency')) loadEmergencyCard();
}

async function loadHealthRecords() {
  const container = document.getElementById('records-timeline');

  if (!container) return;

  container.innerHTML = `
    <div class="records-loading">
      Loading health records...
    </div>
  `;

  try {
    const records = await queryCollection('consultations', {
      filters: [
        {
          field: 'patientId',
          op: '==',
          value: currentUser.uid
        }
      ],
      orderField: 'createdAt',
      orderDir: 'desc',
      limitCount: 100,
    });

    if (!records.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>

          <div class="empty-state-title">
            No health records yet
          </div>

          <p class="empty-state-text">
            Your health records from consultations will appear here.
          </p>
        </div>
      `;

      return;
    }

    container.innerHTML = records.map(record => {

      const doctorName = record.doctorName || 'Doctor';

      // Create initials from doctor's name
      const doctorInitials = doctorName
        .replace(/^Dr\.?\s*/i, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(name => name.charAt(0).toUpperCase())
        .join('') || 'DR';

      const date = record.createdAt
        ? formatDate(record.createdAt)
        : 'Date unavailable';

      const status = record.status || 'draft';

      return `
        <div class="record-card">

          <!-- Header -->
          <div class="record-card-header">

            <div class="record-type">

              <div class="record-type-icon consultation">
                🩺
              </div>

              <div>
                <span class="record-type-label">
                  Consultation
                </span>

                <h3>
                  ${record.diagnosis || 'Medical Consultation'}
                </h3>
              </div>

            </div>


            <span class="record-status ${
              status === 'finalized'
                ? 'completed'
                : 'available'
            }">
              ${
                status === 'finalized'
                  ? 'Completed'
                  : status
              }
            </span>

          </div>


          <!-- Doctor + Date -->
          <div class="record-doctor">

            <div class="doctor-avatar">
              ${doctorInitials}
            </div>

            <div>
              <strong>
                ${doctorName}
              </strong>

              <span>
                Consultation • ${date}
              </span>
            </div>

          </div>


          <!-- Medical Information -->
          <div class="record-information">

            <div class="info-item">

              <span>
                Diagnosis
              </span>

              <strong>
                ${record.diagnosis || '—'}
              </strong>

            </div>


            <div class="info-item">

              <span>
                Treatment
              </span>

              <strong>
                ${record.treatment || '—'}
              </strong>

            </div>


            <div class="info-item">

              <span>
                Doctor Notes
              </span>

              <strong>
                ${record.notes || 'No additional notes'}
              </strong>

            </div>

          </div>


          <!-- Footer -->
          <div class="record-card-footer">

            <div class="record-date">
              ${date}
            </div>

            <button
              type="button"
              class="view-record"
              data-record-id="${record.id}"
            >
              View Details
              <span>→</span>
            </button>

          </div>

        </div>
      `;

    }).join('');

  } catch (err) {

    console.error(
      'Could not load health records:',
      err
    );

    container.innerHTML = `
      <div class="empty-state">

        <div class="empty-state-icon">
          ⚠️
        </div>

        <div class="empty-state-title">
          Could not load health records
        </div>

        <p class="empty-state-text">
          Please try again later.
        </p>

      </div>
    `;
  }
}

async function loadConsultations() {
  const container = document.getElementById('consultations-list');
  if (!container) return;
  container.innerHTML = '<div class="skeleton skeleton-text"></div><div class="skeleton skeleton-text" style="width:80%"></div>';
  try {
    const consultations = await queryCollection('consultations', {
      filters:    [{ field: 'patientId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 50,
    });
    if (!consultations.length) {
      renderEmptyState(container, { icon: '💬', title: 'No consultations yet', text: 'Consultation notes from your doctors will appear here after your appointments.' });
      return;
    }
    container.innerHTML = consultations.map(c => `
      <div class="card" style="margin-bottom:var(--space-4)">
        <div class="card-header">
          <div><div class="card-title">${c.diagnosis || 'Consultation'}</div><div class="card-subtitle">Dr. ${c.doctorName || '—'} · ${formatDate(c.createdAt)}</div></div>
          <span class="badge ${c.status === 'finalized' ? 'badge-success' : 'badge-neutral'}">${c.status || 'draft'}</span>
        </div>
        ${c.treatment ? `<div style="margin-bottom:var(--space-3)"><span style="font-size:var(--text-xs);color:var(--text-muted);text-transform:uppercase">Treatment</span><p style="font-size:var(--text-sm);margin-top:4px">${c.treatment}</p></div>` : ''}
        ${c.notes ? `<div><span style="font-size:var(--text-xs);color:var(--text-muted);text-transform:uppercase">Doctor Notes</span><p style="font-size:var(--text-sm);margin-top:4px">${c.notes}</p></div>` : ''}
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted)">Could not load consultations.</p>`;
    console.log(err);
  }
}

async function loadEmergencyCard() {
  try {
    const patient = await fetchDoc('patients', currentUser.uid);
    if (!patient) return;
    const { profile, medicalInfo, emergencyContact } = patient;

    document.getElementById('ec-name').textContent      = `${profile.firstName} ${profile.lastName}`;
    document.getElementById('ec-blood').textContent     = medicalInfo?.bloodGroup || 'Unknown';
    document.getElementById('ec-gender').textContent    = profile.gender || '—';
    document.getElementById('ec-allergies').textContent   = (medicalInfo?.allergies || []).join(', ') || 'None reported';
    document.getElementById('ec-conditions').textContent  = (medicalInfo?.chronicConditions || []).join(', ') || 'None reported';
    document.getElementById('ec-meds').textContent        = (medicalInfo?.currentMedications || []).join(', ') || 'None reported';
    document.getElementById('ec-contact').textContent     = emergencyContact?.name
      ? `${emergencyContact.name} (${emergencyContact.relation}) · ${emergencyContact.phone}`
      : 'Not provided';

    // Emergency link
    const token = patient.emergencyToken;
    const link  = `${window.location.origin}/emergency.html?token=${token}`;
    const linkInput = document.getElementById('emergency-link');
    if (linkInput) linkInput.value = link;

    document.getElementById('copy-link-btn')?.addEventListener('click', () => {
      navigator.clipboard.writeText(link);
      toast.success('Link copied!', 'Share this link in an emergency — no login needed.');
    });
  } catch (err) {
    toast.error('Error', 'Could not load emergency info.');
  }
}

init();
