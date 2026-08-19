/**
 * patient/consultation.js — Patient Consultation History
 */

import { initRouteGuard } from '../router.js';
import { queryCollection } from '../api.js';
import {
  formatDate,
  statusBadge,
  initSidebar,
  updateSidebarUser,
  renderEmptyState
} from '../ui.js';
import { logout } from '../auth.js';

let currentUser, userData;


/* ============================================================
 * INIT
 * ============================================================ */

async function init() {

  const result = await initRouteGuard({
    requireAuth: true,
    requireRole: 'patient'
  });

  if (!result) return;

  ({ user: currentUser, userData } = result);

  updateSidebarUser(userData);
  initSidebar();

  document
    .getElementById('logout-btn')
    ?.addEventListener('click', async () => {

      await logout();

      window.location.href = '/index.html';

    });

  await loadConsultations();
}


/* ============================================================
 * LOAD PATIENT CONSULTATIONS
 * ============================================================ */

async function loadConsultations() {

  const container =
    document.getElementById('consultations-list');

  container.innerHTML =
    '<div class="skeleton skeleton-text"></div>';

  try {

    /*
     * IMPORTANT:
     *
     * We use patientUid here.
     *
     * patientUid = Firebase Authentication UID
     * patient_UserId = human-readable ID such as AB12CD
     *
     * The patient should see ALL consultations
     * regardless of which doctor created them.
     */

    const consultations = await queryCollection(
      'consultations',
      {
        filters: [
          {
            field: 'patientUid',
            op: '==',
            value: currentUser.uid
          }
        ],

        orderField: 'createdAt',
        orderDir: 'desc',

        limitCount: 100
      }
    );


    /* --------------------------------------------------------
     * No consultations
     * -------------------------------------------------------- */

    if (!consultations.length) {

      renderEmptyState(
        container,
        {
          icon: '💬',
          title: 'No consultations yet',
          text: 'Consultation notes from your doctor visits will appear here.'
        }
      );

      return;
    }


    /* --------------------------------------------------------
     * Render consultations
     * -------------------------------------------------------- */

    container.innerHTML =
      consultations.map(c => `

        <div
          class="card"
          style="margin-bottom:var(--space-4)"
        >

          <!-- Header -->

          <div class="card-header">

            <div>

              <div class="card-title">
                ${escapeHtml(c.diagnosis || 'Consultation')}
              </div>

              <div class="card-subtitle">

                Dr. ${escapeHtml(c.doctorName || 'Doctor')}

                ·

                ${formatDate(c.createdAt)}

              </div>

            </div>


            <div>

              ${statusBadge(c.status || 'completed')}

            </div>

          </div>


          <!-- Patient ID -->

          ${
            c.patient_UserId
              ? `
                <div
                  style="
                    font-size:var(--text-xs);
                    color:var(--text-muted);
                    margin-bottom:var(--space-3)
                  "
                >
                  Patient ID:
                  <strong>
                    ${escapeHtml(c.patient_UserId)}
                  </strong>
                </div>
              `
              : ''
          }


          <!-- Doctor -->

          ${
            c.doctorName
              ? `
                <div
                  style="
                    margin-bottom:var(--space-3)
                  "
                >

                  <span
                    style="
                      font-size:var(--text-xs);
                      color:var(--text-muted);
                      text-transform:uppercase
                    "
                  >
                    Doctor
                  </span>

                  <p
                    style="
                      font-size:var(--text-sm);
                      margin-top:4px
                    "
                  >
                    Dr. ${escapeHtml(c.doctorName)}
                  </p>

                </div>
              `
              : ''
          }


          <!-- Diagnosis -->

          ${
            c.diagnosis
              ? `
                <div
                  style="
                    margin-bottom:var(--space-3)
                  "
                >

                  <span
                    style="
                      font-size:var(--text-xs);
                      color:var(--text-muted);
                      text-transform:uppercase
                    "
                  >
                    Diagnosis
                  </span>

                  <p
                    style="
                      font-size:var(--text-sm);
                      margin-top:4px
                    "
                  >
                    ${escapeHtml(c.diagnosis)}
                  </p>

                </div>
              `
              : ''
          }


          <!-- Treatment -->

          ${
            c.treatment
              ? `
                <div
                  style="
                    margin-bottom:var(--space-3)
                  "
                >

                  <span
                    style="
                      font-size:var(--text-xs);
                      color:var(--text-muted);
                      text-transform:uppercase
                    "
                  >
                    Treatment
                  </span>

                  <p
                    style="
                      font-size:var(--text-sm);
                      margin-top:4px
                    "
                  >
                    ${escapeHtml(c.treatment)}
                  </p>

                </div>
              `
              : ''
          }


          <!-- Notes -->

          ${
            c.notes
              ? `
                <div>

                  <span
                    style="
                      font-size:var(--text-xs);
                      color:var(--text-muted);
                      text-transform:uppercase
                    "
                  >
                    Doctor's Notes
                  </span>

                  <p
                    style="
                      font-size:var(--text-sm);
                      margin-top:4px
                    "
                  >
                    ${escapeHtml(c.notes)}
                  </p>

                </div>
              `
              : ''
          }

        </div>

      `).join('');


  } catch (err) {

    console.error(
      'Load consultations error:',
      err
    );

    container.innerHTML = `
      <p
        style="
          color:var(--text-muted);
          font-size:var(--text-sm)
        "
      >
        Could not load consultations.
      </p>
    `;

  }
}


/* ============================================================
 * HTML ESCAPE
 * ============================================================ */

function escapeHtml(value) {

  if (value === null || value === undefined) {
    return '';
  }

  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

}


/* ============================================================
 * START
 * ============================================================ */

init();