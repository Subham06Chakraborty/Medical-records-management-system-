/**
 * doctor/profile.js — Doctor Profile Management
 */
import { initRouteGuard } from '../router.js';
import { fetchDoc, updateDocument } from '../api.js';
import { initSidebar, updateSidebarUser, getInitials } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';
import { storage } from '../firebase.js';

let currentUser, userData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'doctor' });
  if (!result) return;
  ({ user: currentUser, userData } = result);
  updateSidebarUser(userData);
  initSidebar();
  document.getElementById('logout-btn')?.addEventListener('click', async () => { await logout(); window.location.href = '/index.html'; });
  document.getElementById('save-profile-btn')?.addEventListener('click', saveProfile);
  document.getElementById('save-professional-btn')?.addEventListener('click', saveProfessional);
  document.getElementById('photo-upload')?.addEventListener('change', handlePhotoUpload);
  await loadProfile();
}

async function loadProfile() {
  const doctor = await fetchDoc('doctors', currentUser.uid);
  if (!doctor) return;
  const { profile, professional } = doctor;

  document.getElementById('profile-name').textContent = `Dr. ${profile.firstName} ${profile.lastName}`;
  document.getElementById('profile-spec').textContent = professional?.specialization || '';
  document.getElementById('sidebar-username').textContent = `Dr. ${profile.firstName} ${profile.lastName}`;

  const avatarEl = document.getElementById('profile-avatar');
  if (profile.profilePhoto) {
    avatarEl.innerHTML = `<img src="${profile.profilePhoto}" alt="Profile" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
  } else {
    avatarEl.textContent = getInitials(`${profile.firstName} ${profile.lastName}`);
  }

  const pf = document.getElementById('profile-form');
  pf.firstName.value = profile.firstName || '';
  pf.lastName.value  = profile.lastName  || '';
  pf.phone.value     = profile.phone     || '';
  pf.bio.value       = profile.bio       || '';

  if (professional) {
    const pr = document.getElementById('professional-form');
    pr.specialization.value     = professional.specialization     || '';
    pr.experience.value         = professional.experience         || '';
    pr.consultationFee.value    = professional.consultationFee    || '';
    pr.registrationNumber.value = professional.registrationNumber || '';
    pr.hospital.value           = professional.hospital           || '';
    pr.clinicAddress.value      = professional.clinicAddress      || '';
  }
}

async function saveProfile() {
  const form = document.getElementById('profile-form');
  try {
    await updateDocument('doctors', currentUser.uid, {
      'profile.firstName': form.firstName.value.trim(),
      'profile.lastName':  form.lastName.value.trim(),
      'profile.phone':     form.phone.value.trim(),
      'profile.bio':       form.bio.value.trim(),
    });
    toast.success('Profile updated');
  } catch (err) { toast.error('Error', err.message); }
}

async function saveProfessional() {
  const form = document.getElementById('professional-form');
  try {
    await updateDocument('doctors', currentUser.uid, {
      'professional.specialization':  form.specialization.value.trim(),
      'professional.experience':      parseInt(form.experience.value) || 0,
      'professional.consultationFee': parseInt(form.consultationFee.value) || 0,
      'professional.hospital':        form.hospital.value.trim(),
      'professional.clinicAddress':   form.clinicAddress.value.trim(),
    });
    toast.success('Professional info updated');
  } catch (err) { toast.error('Error', err.message); }
}

async function handlePhotoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) return toast.error('Too large', 'Max 5MB.');
  try {
    const storageRef = ref(storage, `profiles/${currentUser.uid}/photo`);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    await updateDocument('doctors', currentUser.uid, { 'profile.profilePhoto': url });
    const avatarEl = document.getElementById('profile-avatar');
    avatarEl.innerHTML = `<img src="${url}" alt="Profile" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    toast.success('Photo updated!');
  } catch (err) { toast.error('Upload failed', err.message); }
}

init();
