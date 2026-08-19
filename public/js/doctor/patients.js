/**
 * doctor/patients.js — Doctor's Patient List
 */
import { initRouteGuard } from '../router.js';
import { queryCollection, fetchDoc } from '../api.js';
import { formatDate, statusBadge, initSidebar, updateSidebarUser, renderEmptyState, getInitials } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { openModal, closeModal, initModalCloseButtons } from '../modal.js';

let currentUser, userData, allPatients = [];

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  initModalCloseButtons();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });

  const searchInput = document.getElementById('patient-search');
  searchInput?.addEventListener('input', (e) => filterPatients(e.target.value));

  await loadPatients();
}

async function loadPatients() {
  const container = document.getElementById('patients-list');
  container.innerHTML = '<div class="skeleton skeleton-text"></div><div class="skeleton skeleton-text" style="width:70%"></div>';

  try {
    // Get unique patients from appointments
    const appointments = await queryCollection('appointments', {
      filters: [{ field: 'doctorId', op: '==', value: currentUser.uid }],
      orderField: 'createdAt', orderDir: 'desc', limitCount: 500,
    });

    const seen = new Set();
    allPatients = [];
    for (const a of appointments) {
      if (!seen.has(a.patientId)) {
        seen.add(a.patientId);
        allPatients.push({ id: a.patientId, name: a.patientName, lastVisit: a.date });
      }
    }

    renderPatients(allPatients, container);
  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-muted)">Could not load patients.</p>`;
    console.log(err);
  }
}

function renderPatients(patients, container) {
  if (!patients.length) {
    renderEmptyState(container, { icon: '👥', title: 'No patients yet', text: 'Patients who book appointments with you will appear here.' });
    return;
  }

  container.innerHTML = `
    <div class="grid-auto">
      ${patients.map(p => `
        <div class="card card-interactive" onclick="viewPatient('${p.id}')">
          <div style="display:flex;align-items:center;gap:var(--space-3)">
            <div class="avatar avatar-lg" style="background:var(--gradient-brand);color:white;display:flex;align-items:center;justify-content:center;font-size:var(--text-base)">${getInitials(p.name || 'P')}</div>
            <div style="flex:1">
              <div style="font-weight:var(--weight-semibold);color:var(--text-primary)">${p.name || 'Patient'}</div>
              <div style="font-size:var(--text-xs);color:var(--text-muted)">Last visit: ${formatDate(p.lastVisit)}</div>
            </div>
          </div>
          <div class="card-footer" style="margin-top:var(--space-3)">
            <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();viewPatient('${p.id}')">View Profile</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function filterPatients(query) {
  const filtered = allPatients.filter(p =>
    (p.name || '').toLowerCase().includes(query.toLowerCase())
  );
  renderPatients(filtered, document.getElementById('patients-list'));
}


window.viewPatient = async (uid) => {

  const body = document.getElementById('patient-detail-body');

  body.innerHTML =
    '<div class="spinner" style="margin:2rem auto"></div>';

  openModal('patient-modal');

  try {

    /*
     * ============================================================
     * LOAD PATIENT DATA
     * ============================================================
     *
     * Patient document:
     *   patients/{uid}
     *
     * Appointments:
     *   patientId = Firebase UID
     *
     * Previous uploaded prescriptions:
     *   patientId = Firebase UID
     *   fileUrl = uploaded prescription image
     *
     * New digital prescriptions:
     *   patientUid = Firebase UID
     *   medicines / diagnosis / notes
     *
     * We load both prescription types separately.
     */

    const [
      patient,
      appointments,
      previousPrescriptions,
      digitalPrescriptions
    ] = await Promise.all([

      // Patient profile
      fetchDoc('patients', uid),

      // Appointment history
      queryCollection('appointments', {
        filters: [
          {
            field: 'patientId',
            op: '==',
            value: uid
          },
          {
            field: 'doctorId',
            op: '==',
            value: currentUser.uid
          }
        ],
        orderField: 'createdAt',
        orderDir: 'desc',
        limitCount: 10
      }),

      // Previous uploaded prescriptions
      queryCollection('prescriptions', {
        filters: [
          {
            field: 'patientId',
            op: '==',
            value: uid
          },
          {
            field: 'doctorId',
            op: '==',
            value: currentUser.uid
          }
        ],
        orderField: 'createdAt',
        orderDir: 'desc',
        limitCount: 100
      }),

      // New digital prescriptions
      queryCollection('prescriptions', {
        filters: [
          {
            field: 'patientUid',
            op: '==',
            value: uid
          },
          {
            field: 'doctorId',
            op: '==',
            value: currentUser.uid
          }
        ],
        orderField: 'createdAt',
        orderDir: 'desc',
        limitCount: 100
      })

    ]);


    if (!patient) {

      body.innerHTML =
        '<p class="text-center">Patient data not found.</p>';

      return;
    }


    /*
     * ============================================================
     * MERGE DUAL PRESCRIPTION SYSTEM
     * ============================================================
     */

    const prescriptionMap = new Map();

    [
      ...previousPrescriptions,
      ...digitalPrescriptions
    ].forEach(p => {

      const key =
        p.id ||
        p.fileUrl ||
        `${p.createdAt}`;

      if (!prescriptionMap.has(key)) {
        prescriptionMap.set(key, p);
      }

    });


    const allPrescriptions =
      Array.from(prescriptionMap.values());


    /*
     * Newest first
     */

    allPrescriptions.sort((a, b) => {

      const dateA =
        a.createdAt?.toDate?.() ||
        new Date(a.createdAt || 0);

      const dateB =
        b.createdAt?.toDate?.() ||
        new Date(b.createdAt || 0);

      return dateB - dateA;

    });


    /*
     * Show only latest 5 in patient profile
     */

    const recentPrescriptions =
      allPrescriptions.slice(0, 5);


    const {
      profile,
      medicalInfo,
      emergencyContact
    } = patient;


    body.innerHTML = `

      <!-- ========================= -->
      <!-- PATIENT HEADER -->
      <!-- ========================= -->

      <div
        style="
          display:flex;
          align-items:center;
          gap:var(--space-4);
          margin-bottom:var(--space-6)
        "
      >

        <div
          class="avatar avatar-xl"
          style="
            background:var(--gradient-brand);
            color:white;
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:var(--text-2xl)
          "
        >
          ${getInitials(
            `${profile.firstName} ${profile.lastName}`
          )}
        </div>

        <div>

          <h3>
            ${profile.firstName}
            ${profile.lastName}
          </h3>

          <p
            style="
              color:var(--text-muted);
              font-size:var(--text-sm)
            "
          >
            ${profile.gender || ''}

            ${
              profile.dateOfBirth
                ? ' · DOB: ' +
                  formatDate(profile.dateOfBirth)
                : ''
            }
          </p>

          <p
            style="
              color:var(--text-muted);
              font-size:var(--text-sm)
            "
          >
            ${profile.phone || ''}
          </p>

        </div>

      </div>


      <!-- ========================= -->
      <!-- MEDICAL + EMERGENCY -->
      <!-- ========================= -->

      <div
        class="grid-2"
        style="
          gap:var(--space-4);
          margin-bottom:var(--space-5)
        "
      >

        <div class="card">

          <div
            class="card-title"
            style="margin-bottom:var(--space-3)"
          >
            Medical Info
          </div>

          <div style="font-size:var(--text-sm)">

            <div>
              <strong>Blood Group:</strong>
              ${medicalInfo?.bloodGroup || '—'}
            </div>

            <div style="margin-top:var(--space-2)">
              <strong>Allergies:</strong>
              ${
                (medicalInfo?.allergies || [])
                  .join(', ') || 'None'
              }
            </div>

            <div style="margin-top:var(--space-2)">
              <strong>Conditions:</strong>
              ${
                (medicalInfo?.chronicConditions || [])
                  .join(', ') || 'None'
              }
            </div>

            <div style="margin-top:var(--space-2)">
              <strong>Medications:</strong>
              ${
                (medicalInfo?.currentMedications || [])
                  .join(', ') || 'None'
              }
            </div>

          </div>

        </div>


        <div class="card">

          <div
            class="card-title"
            style="margin-bottom:var(--space-3)"
          >
            Emergency Contact
          </div>

          <div style="font-size:var(--text-sm)">

            <div>
              <strong>Name:</strong>
              ${emergencyContact?.name || '—'}
            </div>

            <div style="margin-top:var(--space-2)">
              <strong>Relation:</strong>
              ${emergencyContact?.relation || '—'}
            </div>

            <div style="margin-top:var(--space-2)">
              <strong>Phone:</strong>
              ${emergencyContact?.phone || '—'}
            </div>

          </div>

        </div>

      </div>


      <!-- ========================= -->
      <!-- APPOINTMENT HISTORY -->
      <!-- ========================= -->

      <div style="margin-bottom:var(--space-5)">

        <div
            class="card-title"
            style="margin-bottom:var(--space-3)"
          >
                Appointment History (with you)
              </div>

              ${
                appointments.length
                  ? `

                    <div class="table-wrap">

                      <table>

                        <thead>

                          <tr>
                            <th>Date</th>
                            <th>Time</th>
                            <th>Status</th>
                            <th>Reason</th>
                          </tr>

                        </thead>

                        <tbody>

                          ${appointments.map(a => `

                            <tr>

                              <td>
                                ${formatDate(a.date)}
                              </td>

                              <td>
                                ${a.time || '—'}
                              </td>

                              <td>
                                ${statusBadge(a.status)}
                              </td>

                              <td>
                                ${a.reason || '—'}
                              </td>

                            </tr>

                          `).join('')}

                        </tbody>

                      </table>

                    </div>

                  `
                  : `
                    <p
                      style="
                        color:var(--text-muted);
                        font-size:var(--text-sm)
                      "
                    >
                      No appointment history.
                    </p>
                  `
              }

            </div>

            <div style="margin-top:var(--space-5)">

        <button
          class="btn btn-primary"
          onclick="viewPrescriptionHistory('${uid}')"
        >
          💊 View All Prescriptions
        </button>

      </div>


      <!-- ========================= -->
      <!-- PRESCRIPTION HISTORY -->
      <!-- ========================= -->

      <div style="margin-bottom:var(--space-5)">

        <div
          style="
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:var(--space-3);
            margin-bottom:var(--space-3)
          "
        >

          <div class="card-title">
            Prescription History (with you)
          </div>

          ${
            recentPrescriptions.length > 0
              ? `
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  onclick="viewAllPrescriptions('${uid}')"
                >
                  View All Prescriptions
                </button>
              `
              : ''
          }

        </div>


        ${
          recentPrescriptions.length
            ? `

              <div class="table-wrap">

                <table>

                  <thead>

                    <tr>
                      <th>Date</th>
                      <th>Diagnosis</th>
                      <th>Medicines</th>
                      <th>Action</th>
                    </tr>

                  </thead>

                  <tbody>

                    ${recentPrescriptions.map(p => `

                      <tr>

                        <td>
                          ${formatDate(p.createdAt)}
                        </td>

                        <td>
                          ${p.diagnosis || '—'}
                        </td>

                        <td>
                          ${
                            p.medicines?.length
                              ? `${p.medicines.length} medicine(s)`
                              : '—'
                          }
                        </td>

                        <td>

                          <button
                            type="button"
                            class="btn btn-ghost btn-sm"
                            onclick="viewPrescription('${p.id}')"
                          >
                            View
                          </button>

                        </td>

                      </tr>

                    `).join('')}

                  </tbody>

                </table>

              </div>

              ${
                recentPrescriptions.length === 5
                  ? `
                    <p
                      style="
                        margin-top:var(--space-2);
                        font-size:var(--text-xs);
                        color:var(--text-muted)
                      "
                    >
                      Showing the latest 5 prescriptions.
                    </p>
                  `
                  : ''
              }

            `
            : `
              <p
                style="
                  color:var(--text-muted);
                  font-size:var(--text-sm)
                "
              >
                No prescriptions found.
              </p>
            `
        }

      </div>

    `;

  } catch (err) {

    body.innerHTML = `
      <p style="color:var(--color-danger-500)">
        Error: ${err.message}
      </p>
    `;

    console.log(err);
  }
};

window.viewPrescriptionHistory = async (uid) => {
  const body = document.getElementById('patient-detail-body');

  if (!body) return;

  body.innerHTML = '<div class="spinner" style="margin:2rem auto"></div>';

  try {

  /*
   * ============================================================
   * DUAL PRESCRIPTION SYSTEM
   *
   * Previous uploaded prescription:
   *   patientId = Firebase UID
   *   fileUrl   = uploaded prescription
   *
   * New digital prescription:
   *   patientUid = Firebase UID
   *   medicines / diagnosis / notes
   * ============================================================
   */

  const [
    previousPrescriptions,
    digitalPrescriptions
  ] = await Promise.all([

    // Previous uploaded prescriptions
    queryCollection('prescriptions', {
      filters: [
        {
          field: 'patientId',
          op: '==',
          value: uid
        }
      ],
      orderField: 'createdAt',
      orderDir: 'desc',
      limitCount: 100
    }),

    // New digital prescriptions
    queryCollection('prescriptions', {
      filters: [
        {
          field: 'patientUid',
          op: '==',
          value: uid
        }
      ],
      orderField: 'createdAt',
      orderDir: 'desc',
      limitCount: 100
    })

  ]);


  /*
   * ============================================================
   * MERGE BOTH TYPES
   * ============================================================
   */

  const prescriptionMap = new Map();

  [
    ...previousPrescriptions,
    ...digitalPrescriptions
  ].forEach(p => {

    const key =
      p.id ||
      p.fileUrl ||
      `${p.createdAt}`;

    if (!prescriptionMap.has(key)) {
      prescriptionMap.set(key, p);
    }

  });


  const prescriptions =
    Array.from(prescriptionMap.values());


  /*
   * Newest first
   */

  prescriptions.sort((a, b) => {

    const dateA =
      a.createdAt?.toDate?.() ||
      new Date(a.createdAt || 0);

    const dateB =
      b.createdAt?.toDate?.() ||
      new Date(b.createdAt || 0);

    return dateB - dateA;

  });


    if (!prescriptions.length) {

      body.innerHTML = `
        <div style="text-align:center;padding:2rem">

          <div style="font-size:2rem">💊</div>

          <h3>No Prescription History</h3>

          <p style="color:var(--text-muted)">
            This patient does not have any prescriptions yet.
          </p>

        </div>
      `;

      return;
    }


    body.innerHTML = `

      <div style="margin-bottom:var(--space-5)">

        <div
          style="
            display:flex;
            align-items:center;
            justify-content:space-between
          "
        >

          <div>

            <h3>Prescription History</h3>

            <p
              style="
                color:var(--text-muted);
                font-size:var(--text-sm)
              "
            >
              All prescriptions issued or uploaded for this patient
            </p>

          </div>

          <span class="badge badge-primary">
            ${prescriptions.length}
            Prescription${prescriptions.length !== 1 ? 's' : ''}
          </span>

        </div>

      </div>


      ${prescriptions.map(p => {

        /*
         * Determine prescription type
         *
         * Uploaded prescription:
         * has fileUrl
         *
         * Digital prescription:
         * has patientUid / medicines / diagnosis
         */

        const isUploaded =
          !!p.fileUrl;

        const isDigital =
          !!p.patientUid ||
          Array.isArray(p.medicines);


        return `

          <div
            class="card"
            style="margin-bottom:var(--space-4)"
          >

            <!-- HEADER -->

            <div class="card-header">

              <div>

                <div class="card-title">

                  ${
                    isUploaded
                      ? '📄 Previous Prescription'
                      : '💊 Digital Prescription'
                  }

                </div>

                <div
                  class="card-subtitle"
                  style="margin-top:4px"
                >

                  ${
                    p.doctorName
                      ? `Dr. ${p.doctorName} · `
                      : ''
                  }

                  ${formatDate(p.createdAt)}

                </div>

              </div>


              <span
                class="badge ${
                  isUploaded
                    ? 'badge-warning'
                    : 'badge-success'
                }"
              >

                ${
                  isUploaded
                    ? 'Uploaded'
                    : 'Digital'
                }

              </span>

            </div>


            <!-- DIAGNOSIS -->

            ${
              p.diagnosis
                ? `

                  <div
                    style="
                      margin-top:var(--space-4)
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
                        margin-top:4px;
                        font-weight:var(--weight-medium)
                      "
                    >
                      ${p.diagnosis}
                    </p>

                  </div>

                `
                : ''
            }


            <!-- DIGITAL MEDICINES -->

            ${
              p.medicines?.length
                ? `

                  <div
                    style="
                      margin-top:var(--space-4)
                    "
                  >

                    <div
                      style="
                        font-size:var(--text-xs);
                        color:var(--text-muted);
                        text-transform:uppercase;
                        margin-bottom:var(--space-2)
                      "
                    >
                      Medicines
                    </div>


                    <div class="table-wrap">

                      <table>

                        <thead>

                          <tr>

                            <th>Medicine</th>
                            <th>Dosage</th>
                            <th>Frequency</th>
                            <th>Duration</th>
                            <th>Instructions</th>

                          </tr>

                        </thead>


                        <tbody>

                          ${p.medicines.map(m => `

                            <tr>

                              <td>
                                <strong>
                                  ${m.name || '—'}
                                </strong>
                              </td>

                              <td>
                                ${m.dosage || '—'}
                              </td>

                              <td>
                                ${m.frequency || '—'}
                              </td>

                              <td>
                                ${m.duration || '—'}
                              </td>

                              <td>
                                ${m.instructions || '—'}
                              </td>

                            </tr>

                          `).join('')}

                        </tbody>

                      </table>

                    </div>

                  </div>

                `
                : ''
            }


            <!-- NOTES -->

            ${
              p.notes
                ? `

                  <div
                    style="
                      margin-top:var(--space-4);
                      padding-top:var(--space-3);
                      border-top:1px solid var(--surface-border-subtle)
                    "
                  >

                    <span
                      style="
                        font-size:var(--text-xs);
                        color:var(--text-muted)
                      "
                    >
                      Doctor Notes:
                    </span>

                    <p
                      style="
                        font-size:var(--text-sm);
                        margin-top:4px
                      "
                    >
                      ${p.notes}
                    </p>

                  </div>

                `
                : ''
            }


            <!-- UPLOADED PRESCRIPTION IMAGE -->

            ${
              p.fileUrl
                ? `

                  <div
                    style="
                      margin-top:var(--space-4);
                      padding-top:var(--space-4);
                      border-top:1px solid var(--surface-border-subtle)
                    "
                  >

                    <div
                      style="
                        font-size:var(--text-xs);
                        color:var(--text-muted);
                        text-transform:uppercase;
                        margin-bottom:var(--space-2)
                      "
                    >
                      Uploaded Prescription
                    </div>


                    ${
                      p.fileType?.startsWith('image/')
                        ? `

                          <img
                            src="${p.fileUrl}"
                            alt="Uploaded prescription"
                            style="
                              max-width:350px;
                              max-height:450px;
                              width:auto;
                              height:auto;
                              display:block;
                              border:1px solid var(--surface-border-subtle);
                              border-radius:var(--radius-md);
                              object-fit:contain;
                              margin-bottom:var(--space-3)
                            "
                          >

                        `
                        : ''
                    }


                    <a
                      href="${p.fileUrl}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn btn-primary btn-sm"
                    >
                      📄 View Prescription
                    </a>

                  </div>

                `
                : ''
            }


            <!-- PATIENT IDENTIFIERS -->

            <div
              style="
                margin-top:var(--space-4);
                padding-top:var(--space-3);
                border-top:1px solid var(--surface-border-subtle);
                font-size:var(--text-xs);
                color:var(--text-muted)
              "
            >

              Patient ID:
              <strong>
                ${p.patient_UserId || '—'}
              </strong>

            </div>

          </div>

        `;

      }).join('')}

    `;


  } catch (err) {

    console.error(
      'Failed to load prescription history:',
      err
    );

    body.innerHTML = `
      <p style="color:var(--color-danger-500)">
        Could not load prescription history.
      </p>
    `;

  }
};

window.viewAllPrescriptions = async (uid) => {

  const body =
    document.getElementById('patient-detail-body');

  if (!body) return;

  body.innerHTML =
    '<div class="spinner" style="margin:2rem auto"></div>';

  try {

    /*
     * ============================================================
     * DUAL PRESCRIPTION SYSTEM
     *
     * Previous uploaded prescription:
     *   patientId = Firebase UID
     *   fileUrl   = Cloudinary image
     *
     * New digital prescription:
     *   patientUid = Firebase UID
     *   medicines
     *   diagnosis
     *   notes
     * ============================================================
     */

    const [
      previousPrescriptions,
      digitalPrescriptions
    ] = await Promise.all([

      // Previous uploaded prescriptions
      queryCollection('prescriptions', {
        filters: [
          {
            field: 'patientId',
            op: '==',
            value: uid
          },
          {
            field: 'doctorId',
            op: '==',
            value: currentUser.uid
          }
        ],
        orderField: 'createdAt',
        orderDir: 'desc',
        limitCount: 100
      }),

      // New digital prescriptions
      queryCollection('prescriptions', {
        filters: [
          {
            field: 'patientUid',
            op: '==',
            value: uid
          },
          {
            field: 'doctorId',
            op: '==',
            value: currentUser.uid
          }
        ],
        orderField: 'createdAt',
        orderDir: 'desc',
        limitCount: 100
      })

    ]);


    /*
     * ============================================================
     * MERGE BOTH TYPES
     * ============================================================
     */

    const prescriptionMap = new Map();

    [
      ...previousPrescriptions,
      ...digitalPrescriptions
    ].forEach(p => {

      const key =
        p.id ||
        p.fileUrl ||
        `${p.createdAt}`;

      if (!prescriptionMap.has(key)) {
        prescriptionMap.set(key, p);
      }

    });


    const prescriptions =
      Array.from(prescriptionMap.values());


    /*
     * Newest first
     */

    prescriptions.sort((a, b) => {

      const dateA =
        a.createdAt?.toDate?.() ||
        new Date(a.createdAt || 0);

      const dateB =
        b.createdAt?.toDate?.() ||
        new Date(b.createdAt || 0);

      return dateB - dateA;

    });


    body.innerHTML = `

      <div
        style="
          display:flex;
          align-items:center;
          justify-content:space-between;
          margin-bottom:var(--space-5)
        "
      >

        <div>

          <h3>
            All Prescriptions
          </h3>

          <p
            style="
              color:var(--text-muted);
              font-size:var(--text-sm)
            "
          >
            Previous uploaded and new digital prescriptions
          </p>

        </div>

        <button
          type="button"
          class="btn btn-ghost btn-sm"
          onclick="viewPatient('${uid}')"
        >
          ← Back
        </button>

      </div>


      ${
        prescriptions.length
          ? prescriptions.map(p => {

              const isUploaded =
                !!p.fileUrl;

              const isDigital =
                !!p.patientUid ||
                Array.isArray(p.medicines);

              return `

                <div
                  class="card"
                  style="margin-bottom:var(--space-4)"
                >

                  <!-- HEADER -->

                  <div class="card-header">

                    <div>

                      <div class="card-title">

                        ${
                          isUploaded
                            ? '📄 Previous Prescription'
                            : '💊 Digital Prescription'
                        }

                      </div>

                      <div
                        class="card-subtitle"
                        style="margin-top:4px"
                      >

                        ${
                          p.doctorName
                            ? `Dr. ${p.doctorName} · `
                            : ''
                        }

                        ${formatDate(p.createdAt)}

                      </div>

                    </div>


                    <span
                      class="badge ${
                        isUploaded
                          ? 'badge-warning'
                          : 'badge-success'
                      }"
                    >

                      ${
                        isUploaded
                          ? 'Uploaded'
                          : 'Digital'
                      }

                    </span>

                  </div>


                  <!-- DIAGNOSIS -->

                  ${
                    p.diagnosis
                      ? `

                        <div
                          style="
                            margin-top:var(--space-4)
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
                              margin-top:4px;
                              font-weight:var(--weight-medium)
                            "
                          >
                            ${p.diagnosis}
                          </p>

                        </div>

                      `
                      : ''
                  }


                  <!-- DIGITAL MEDICINES -->

                  ${
                    p.medicines?.length
                      ? `

                        <div
                          style="
                            margin-top:var(--space-4)
                          "
                        >

                          <div
                            style="
                              font-size:var(--text-xs);
                              color:var(--text-muted);
                              text-transform:uppercase;
                              margin-bottom:var(--space-2)
                            "
                          >
                            Medicines
                          </div>

                          <div class="table-wrap">

                            <table>

                              <thead>

                                <tr>
                                  <th>Medicine</th>
                                  <th>Dosage</th>
                                  <th>Frequency</th>
                                  <th>Duration</th>
                                  <th>Instructions</th>
                                </tr>

                              </thead>

                              <tbody>

                                ${p.medicines.map(m => `

                                  <tr>

                                    <td>
                                      <strong>
                                        ${m.name || '—'}
                                      </strong>
                                    </td>

                                    <td>
                                      ${m.dosage || '—'}
                                    </td>

                                    <td>
                                      ${m.frequency || '—'}
                                    </td>

                                    <td>
                                      ${m.duration || '—'}
                                    </td>

                                    <td>
                                      ${m.instructions || '—'}
                                    </td>

                                  </tr>

                                `).join('')}

                              </tbody>

                            </table>

                          </div>

                        </div>

                      `
                      : ''
                  }


                  <!-- NOTES -->

                  ${
                    p.notes
                      ? `

                        <div
                          style="
                            margin-top:var(--space-4);
                            padding-top:var(--space-3);
                            border-top:1px solid var(--surface-border-subtle)
                          "
                        >

                          <span
                            style="
                              font-size:var(--text-xs);
                              color:var(--text-muted)
                            "
                          >
                            Doctor Notes:
                          </span>

                          <p
                            style="
                              font-size:var(--text-sm);
                              margin-top:4px
                            "
                          >
                            ${p.notes}
                          </p>

                        </div>

                      `
                      : ''
                  }


                  <!-- UPLOADED IMAGE -->

                  ${
                    p.fileUrl
                      ? `

                        <div
                          style="
                            margin-top:var(--space-4);
                            padding-top:var(--space-4);
                            border-top:1px solid var(--surface-border-subtle)
                          "
                        >

                          <div
                            style="
                              font-size:var(--text-xs);
                              color:var(--text-muted);
                              text-transform:uppercase;
                              margin-bottom:var(--space-2)
                            "
                          >
                            Previous Uploaded Prescription
                          </div>


                          ${
                            p.fileType?.startsWith('image/')
                              ? `

                                <img
                                  src="${p.fileUrl}"
                                  alt="Uploaded prescription"
                                  style="
                                    max-width:350px;
                                    max-height:450px;
                                    width:auto;
                                    height:auto;
                                    display:block;
                                    border:1px solid var(--surface-border-subtle);
                                    border-radius:var(--radius-md);
                                    object-fit:contain;
                                    margin-bottom:var(--space-3)
                                  "
                                >

                              `
                              : ''
                          }


                          <a
                            href="${p.fileUrl}"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="btn btn-primary btn-sm"
                          >
                            📄 View Prescription
                          </a>

                        </div>

                      `
                      : ''
                  }


                  <!-- PATIENT IDENTIFIERS -->

                  <div
                    style="
                      margin-top:var(--space-4);
                      padding-top:var(--space-3);
                      border-top:1px solid var(--surface-border-subtle);
                      font-size:var(--text-xs);
                      color:var(--text-muted)
                    "
                  >

                    Patient ID:
                    <strong>
                      ${p.patient_UserId || '—'}
                    </strong>

                  </div>

                </div>

              `;

            }).join('')

          : `

            <p
              style="
                color:var(--text-muted);
                font-size:var(--text-sm)
              "
            >
              No prescriptions found.
            </p>

          `
      }

    `;

  } catch (err) {

    body.innerHTML = `
      <p style="color:var(--color-danger-500)">
        Error loading prescriptions:
        ${err.message}
      </p>
    `;

    console.error(
      'Error loading prescriptions:',
      err
    );
  }
};

init();
