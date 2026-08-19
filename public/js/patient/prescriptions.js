/**
 * patient/prescriptions.js — Prescriptions + Notifications Logic
 */
import { initRouteGuard }  from '../router.js';
import { queryCollection, updateDocument } from '../api.js';
import { formatDate, initSidebar, updateSidebarUser, renderEmptyState, timeAgo } from '../ui.js';
import { toast }           from '../toast.js';
import { logout }          from '../auth.js';
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
  addDoc,
  collection
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

import { CLOUDINARY_CONFIG } from '../config.js';

import { auth, db } from '../firebase.js';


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

  container.innerHTML =
    '<div class="skeleton skeleton-text"></div>' +
    '<div class="skeleton skeleton-text" style="width:70%"></div>';

  try {

    // =====================================================
    // 1. Get prescriptions using the current Firebase UID
    // =====================================================

    const patientUid = currentUser.uid;

    // New digital prescriptions use patientUid
    const digitalPrescriptions = await queryCollection('prescriptions', {
      filters: [
        {
          field: 'patientUid',
          op: '==',
          value: patientUid
        }
      ],
      orderField: 'createdAt',
      orderDir: 'desc',
      limitCount: 100
    });


    // =====================================================
    // 2. Get old uploaded prescriptions
    //    Old records use patientId
    // =====================================================

    const uploadedPrescriptions = await queryCollection('prescriptions', {
      filters: [
        {
          field: 'patientId',
          op: '==',
          value: patientUid
        }
      ],
      orderField: 'createdAt',
      orderDir: 'desc',
      limitCount: 100
    });


    // =====================================================
    // 3. Combine both types
    // =====================================================

    const prescriptionMap = new Map();

    [...digitalPrescriptions, ...uploadedPrescriptions].forEach(p => {
      prescriptionMap.set(p.id, p);
    });

    const prescriptions = Array.from(
      prescriptionMap.values()
    ).sort((a, b) => {

      const getTime = (value) => {
        if (!value) return 0;

        if (value?.seconds) {
          return value.seconds * 1000;
        }

        if (value instanceof Date) {
          return value.getTime();
        }

        return new Date(value).getTime() || 0;
      };

      return getTime(b.createdAt) - getTime(a.createdAt);
    });


    // =====================================================
    // 4. No prescriptions
    // =====================================================

    if (!prescriptions.length) {

      renderEmptyState(container, {
        icon: '💊',
        title: 'No prescriptions yet',
        text: 'Prescriptions from your doctors will appear here.'
      });

      return;
    }


    // =====================================================
    // 5. Render both prescription types
    // =====================================================

    container.innerHTML = prescriptions.map(p => {

      // ---------------------------------------------------
      // Determine prescription type
      // ---------------------------------------------------

      const isUploadedPrescription =
        !!p.fileUrl;

      const isDigitalPrescription =
        Array.isArray(p.medicines) &&
        p.medicines.length > 0;


      // ---------------------------------------------------
      // Doctor information
      // ---------------------------------------------------

      const doctorName =
        p.doctorName ||
        'Doctor';


      // ---------------------------------------------------
      // Prescription title
      // ---------------------------------------------------

      const title =
        isUploadedPrescription && !isDigitalPrescription
          ? 'Previous Prescription'
          : p.diagnosis || 'Digital Prescription';


      return `

        <div
          class="card"
          style="margin-bottom:var(--space-4)"
        >

          <!-- ========================================= -->
          <!-- HEADER -->
          <!-- ========================================= -->

          <div class="card-header">

            <div>

              <div class="card-title">

                ${isUploadedPrescription && !isDigitalPrescription
                  ? '📄 Previous Prescription'
                  : '💊 ' + title
                }

              </div>

              <div
                class="card-subtitle"
              >
                ${doctorName !== 'Doctor'
                  ? `Dr. ${doctorName}`
                  : 'Doctor'
                }

                ·

                ${formatDate(p.createdAt)}

              </div>

            </div>


            <span class="badge badge-success">

              ${isUploadedPrescription && !isDigitalPrescription
                ? 'Uploaded'
                : 'Digital'
              }

            </span>

          </div>


          <!-- ========================================= -->
          <!-- DIGITAL PRESCRIPTION -->
          <!-- ========================================= -->

          ${isDigitalPrescription ? `

            <div
              style="
                margin-top:var(--space-3);
              "
            >

              ${p.diagnosis ? `

                <div
                  style="
                    margin-bottom:var(--space-4);
                  "
                >

                  <div
                    style="
                      font-size:var(--text-xs);
                      color:var(--text-muted);
                      text-transform:uppercase;
                      margin-bottom:4px;
                    "
                  >
                    Diagnosis
                  </div>

                  <div
                    style="
                      font-size:var(--text-sm);
                      font-weight:var(--weight-medium);
                    "
                  >
                    ${p.diagnosis}
                  </div>

                </div>

              ` : ''}


              <div
                style="
                  font-size:var(--text-xs);
                  color:var(--text-muted);
                  text-transform:uppercase;
                  margin-bottom:var(--space-2);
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


              ${p.notes ? `

                <div
                  style="
                    margin-top:var(--space-4);
                    padding-top:var(--space-3);
                    border-top:1px solid var(--surface-border-subtle);
                  "
                >

                  <div
                    style="
                      font-size:var(--text-xs);
                      color:var(--text-muted);
                      text-transform:uppercase;
                      margin-bottom:4px;
                    "
                  >
                    Doctor Notes
                  </div>

                  <div
                    style="
                      font-size:var(--text-sm);
                    "
                  >
                    ${p.notes}
                  </div>

                </div>

              ` : ''}

            </div>

          ` : ''}


          <!-- ========================================= -->
          <!-- PREVIOUS / UPLOADED PRESCRIPTION -->
          <!-- ========================================= -->

          ${isUploadedPrescription ? `

            <div
              style="
                margin-top:var(--space-4);
                padding-top:var(--space-4);
                border-top:1px solid var(--surface-border-subtle);
              "
            >

              <div
                style="
                  font-size:var(--text-xs);
                  color:var(--text-muted);
                  text-transform:uppercase;
                  margin-bottom:var(--space-2);
                "
              >
                Uploaded Prescription
              </div>


              <!-- IMAGE PREVIEW -->

              ${p.fileType?.startsWith('image/') ? `

                <div
                  style="
                    margin-bottom:var(--space-3);
                  "
                >

                  <img
                    src="${p.fileUrl}"
                    alt="Uploaded prescription"
                    style="
                      max-width:100%;
                      width:auto;
                      max-height:500px;
                      height:auto;
                      display:block;
                      border:1px solid var(--surface-border-subtle);
                      border-radius:var(--radius-md);
                      object-fit:contain;
                    "
                  >

                </div>

              ` : ''}


              <!-- PDF -->

              ${p.fileType === 'application/pdf' ? `

                <div
                  style="
                    margin-bottom:var(--space-3);
                  "
                >

                  <div
                    style="
                      padding:var(--space-4);
                      border:1px solid var(--surface-border-subtle);
                      border-radius:var(--radius-md);
                      background:var(--surface-secondary);
                    "
                  >

                    📄 PDF Prescription

                  </div>

                </div>

              ` : ''}


              <!-- VIEW BUTTON -->

              <a
                href="${p.fileUrl}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-primary btn-sm"
              >
                📄 View Prescription
              </a>


              ${p.fileName ? `

                <span
                  style="
                    margin-left:var(--space-3);
                    font-size:var(--text-xs);
                    color:var(--text-muted);
                  "
                >
                  ${p.fileName}
                </span>

              ` : ''}

            </div>

          ` : ''}


        </div>

      `;

    }).join('');


  } catch (err) {

    console.error(
      'Failed to load prescriptions:',
      err
    );

    container.innerHTML = `
      <p style="color:var(--text-muted)">
        Could not load prescriptions.
      </p>
    `;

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
    console.log(err);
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
    console.log(err);
  }
}



// ===============================
// PRESCRIPTION UPLOAD
// ===============================

const uploadPrescriptionBtn = document.getElementById(
  "upload-prescription-btn"
);

const prescriptionFileInput = document.getElementById(
  "prescription-file-input"
);

if (uploadPrescriptionBtn && prescriptionFileInput) {

  // Open file picker
  uploadPrescriptionBtn.addEventListener("click", () => {
    prescriptionFileInput.click();
  });

  // Handle selected file
  prescriptionFileInput.addEventListener("change", async (event) => {

    const file = event.target.files[0];

    if (!file) return;

    const result = await storePrescription(file);

    if (result.success) {

      alert("Prescription uploaded successfully.");

      console.log("Prescription URL:", result.fileUrl);

      // Reload prescription list
      // loadPrescriptions();

    } else {

      alert("Upload failed: " + result.error);

    }

    prescriptionFileInput.value = "";

  });
}

const compressImage = async (file) => {
  const targetWidth = 1200;

  // createImageBitmap method
  if (window.createImageBitmap) {
    try {
      const bitmap = await createImageBitmap(file);

      let width = bitmap.width;
      let height = bitmap.height;

      // Resize only if image is larger than target width
      if (width > targetWidth) {
        const scale = targetWidth / width;
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");

      ctx.drawImage(
        bitmap,
        0,
        0,
        width,
        height
      );

      bitmap.close();

      return new Promise((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error("Image compression failed."));
            }
          },
          "image/jpeg",
          0.7
        );
      });

    } catch (error) {
      console.log("Bitmap compression failed. Using fallback.", error);
    }
  }

  // Fallback method
  return new Promise((resolve, reject) => {

    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {

      let width = img.width;
      let height = img.height;

      if (width > targetWidth) {
        const scale = targetWidth / width;
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement("canvas");

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");

      ctx.drawImage(
        img,
        0,
        0,
        width,
        height
      );

      URL.revokeObjectURL(url);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Image compression failed."));
          }
        },
        "image/jpeg",
        0.7
      );
    };

    img.onerror = (error) => {
      URL.revokeObjectURL(url);
      reject(error);
    };

    img.src = url;
  });
};


// ==========================================
// STORE PRESCRIPTION
// ==========================================

// ==========================================
// STORE PRESCRIPTION
// Cloudinary + Firestore
// ==========================================

async function storePrescription(file) {

  try {

    // ------------------------------------------
    // 1. Check user login
    // ------------------------------------------

    const user = auth.currentUser;

    if (!user) {
      throw new Error("User is not logged in.");
    }


    // ------------------------------------------
    // 2. Validate file
    // ------------------------------------------

    if (!file) {
      throw new Error("No prescription file selected.");
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error(
        "Only PDF, JPG, JPEG and PNG files are allowed."
      );
    }

    // ------------------------------------------
    // 2.5 Magic Number (File Signature) validation
    // ------------------------------------------
    const isValidSignature = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = function(e) {
        const arr = (new Uint8Array(e.target.result)).subarray(0, 4);
        let header = "";
        for (let i = 0; i < arr.length; i++) {
          header += arr[i].toString(16).toUpperCase();
        }
        // JPEG: FFD8FF..., PNG: 89504E47, PDF: 25504446
        if (header.startsWith("FFD8FF") || header.startsWith("89504E47") || header.startsWith("25504446")) {
          resolve(true);
        } else {
          resolve(false);
        }
      };
      reader.onerror = () => reject(new Error("Error reading file to validate signature."));
      reader.readAsArrayBuffer(file.slice(0, 4));
    });

    if (!isValidSignature) {
      throw new Error("File content does not match allowed types. This file might be corrupted or malicious.");
    }


    // ------------------------------------------
    // 3. Maximum original file size = 10 MB
    // ------------------------------------------

    const maxSize = 10 * 1024 * 1024;

    if (file.size > maxSize) {
      throw new Error(
        "File size must be less than 10 MB."
      );
    }


    // ------------------------------------------
    // 4. Prepare file
    // ------------------------------------------

    let uploadFile = file;
    let uploadFileName = file.name;
    let uploadContentType = file.type;


    // ------------------------------------------
    // 5. Compress image
    // ------------------------------------------

    if (file.type.startsWith("image/")) {

      console.log("Compressing prescription image...");

      uploadFile = await compressImage(file);

      // Compression converts image → JPEG
      uploadFileName =
        `${Date.now()}_prescription.jpg`;

      uploadContentType = "image/jpeg";

      console.log(
        "Original size:",
        (file.size / 1024 / 1024).toFixed(2),
        "MB"
      );

      console.log(
        "Compressed size:",
        (uploadFile.size / 1024 / 1024).toFixed(2),
        "MB"
      );
    }


    // ------------------------------------------
    // 6. Cloudinary configuration
    // ------------------------------------------


    // ------------------------------------------
    // 7. Cloudinary upload URL
    // ------------------------------------------

    const cloudinaryUrl =
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/upload`;

    const formData = new FormData();

    formData.append("file", uploadFile);
    formData.append(
        "upload_preset",
        CLOUDINARY_CONFIG.uploadPreset
    );


    // Optional: organize files
    formData.append(
      "folder",
      `medivault/prescriptions/${user.uid}`
    );


    // ------------------------------------------
    // 9. Upload to Cloudinary
    // ------------------------------------------

    console.log("Uploading prescription to Cloudinary...");

    const response = await fetch(
      cloudinaryUrl,
      {
        method: "POST",
        body: formData
      }
    );


    // ------------------------------------------
    // 10. Check Cloudinary response
    // ------------------------------------------

    const cloudinaryData =
      await response.json();

    if (!response.ok) {

      console.error(
        "Cloudinary error:",
        cloudinaryData
      );

      throw new Error(
        cloudinaryData.error?.message ||
        "Cloudinary upload failed."
      );
    }


    // ------------------------------------------
    // 11. Get Cloudinary URL
    // ------------------------------------------

    const fileUrl =
      cloudinaryData.secure_url;

    const publicId =
      cloudinaryData.public_id;


    console.log(
      "Cloudinary upload successful."
    );

    console.log(
      "File URL:",
      fileUrl
    );


    // ------------------------------------------
    // 12. Store metadata in Firestore
    // ------------------------------------------

    const prescriptionData = {

      patientId: user.uid,

      // Original filename
      fileName: file.name,

      // Filename used/uploaded
      storedFileName: uploadFileName,

      // Cloudinary URL
      fileUrl: fileUrl,

      // MIME type after compression
      fileType: uploadContentType,

      // Uploaded file size
      fileSize: uploadFile.size,

      // Cloudinary ID
      cloudinaryPublicId: publicId,

      // Upload timestamp
      createdAt: serverTimestamp()

    };


    const prescriptionRef =
      await addDoc(
        collection(db, "prescriptions"),
        prescriptionData
      );


    console.log(
      "Prescription stored successfully:",
      prescriptionRef.id
    );


    // ------------------------------------------
    // 13. Return result
    // ------------------------------------------

    return {

      success: true,

      id: prescriptionRef.id,

      fileUrl: fileUrl

    };


  } catch (error) {

    console.error(
      "Prescription upload failed:",
      error
    );

    return {

      success: false,

      error: error.message

    };

  }

}




init();
