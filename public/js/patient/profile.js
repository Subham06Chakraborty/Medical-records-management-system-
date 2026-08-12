/**
 * patient/profile.js — Patient Profile Logic
 */
import { initRouteGuard } from '../router.js';
import { fetchDoc, updateDocument } from '../api.js';
import { initSidebar, updateSidebarUser, getInitials } from '../ui.js';
import { toast } from '../toast.js';
import { logout } from '../auth.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js';
import { storage } from '../firebase.js';

let currentUser, userData, patientData;

async function init() {
  const result = await initRouteGuard({ requireAuth: true, requireRole: 'patient' });
  if (!result) return;
  ({ user: currentUser, userData } = result);

  updateSidebarUser(userData);
  initSidebar();

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    await logout(); window.location.href = '/index.html';
  });

  await loadProfile();
  initForms();
  initPhotoUpload();
}

async function loadProfile() {
  patientData = await fetchDoc('patients', currentUser.uid);
  if (!patientData) return;

  const { profile, medicalInfo, emergencyContact } = patientData;

  // Header info
  document.getElementById('profile-name').textContent  = `${profile.firstName} ${profile.lastName}`;
  document.getElementById('profile-email').textContent = currentUser.email;
  document.getElementById('sidebar-username').textContent = `${profile.firstName} ${profile.lastName}`;
  document.getElementById('sidebar-avatar').textContent = getInitials(`${profile.firstName} ${profile.lastName}`);

  const avatarEl = document.getElementById('profile-avatar');
  if (profile.profilePhoto) {
    avatarEl.innerHTML = `<img src="${profile.profilePhoto}" alt="Profile" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
  } else {
    avatarEl.textContent = getInitials(`${profile.firstName} ${profile.lastName}`);
  }

  // Populate profile form
  const pf = document.getElementById('profile-form');
  pf.firstName.value   = profile.firstName   || '';
  pf.lastName.value    = profile.lastName    || '';
  pf.dateOfBirth.value = profile.dateOfBirth || '';
  pf.gender.value      = profile.gender      || '';
  pf.phone.value       = profile.phone       || '';
  pf.address.value     = profile.address     || '';
  pf.city.value        = profile.city        || '';
  pf.state.value       = profile.state       || '';
  pf.pincode.value     = profile.pincode     || '';

  // Medical form
  if (medicalInfo) {
    const mf = document.getElementById('medical-form');
    mf.bloodGroup.value          = medicalInfo.bloodGroup || '';
    mf.allergies.value           = (medicalInfo.allergies || []).join(', ');
    mf.chronicConditions.value   = (medicalInfo.chronicConditions || []).join(', ');
    mf.currentMedications.value  = (medicalInfo.currentMedications || []).join(', ');
  }

  // Emergency form
  if (emergencyContact) {
    const ef = document.getElementById('emergency-form');
    ef.name.value     = emergencyContact.name     || '';
    ef.relation.value = emergencyContact.relation || '';
    ef.phone.value    = emergencyContact.phone    || '';
  }

  updateProgress(profile, medicalInfo, emergencyContact);
}

function updateProgress(profile, medical, emergency) {
  const fields = [
    profile.firstName, profile.lastName, profile.dateOfBirth, profile.gender,
    profile.phone, profile.address, profile.profilePhoto,
    medical?.bloodGroup, emergency?.name, emergency?.phone,
  ];
  const filled = fields.filter(Boolean).length;
  const pct = Math.round((filled / fields.length) * 100);
  document.getElementById('profile-progress').style.width = `${pct}%`;
  document.getElementById('profile-progress-label').textContent = `Profile ${pct}% complete`;
}

function initForms() {
  document.getElementById('save-profile-btn')?.addEventListener('click', saveProfile);
  document.getElementById('save-medical-btn')?.addEventListener('click', saveMedical);
  document.getElementById('save-emergency-btn')?.addEventListener('click', saveEmergency);
}

async function saveProfile() {
  const form = document.getElementById('profile-form');
  const data = {
    'profile.firstName':   form.firstName.value.trim(),
    'profile.lastName':    form.lastName.value.trim(),
    'profile.dateOfBirth': form.dateOfBirth.value,
    'profile.gender':      form.gender.value,
    'profile.phone':       form.phone.value.trim(),
    'profile.address':     form.address.value.trim(),
    'profile.city':        form.city.value.trim(),
    'profile.state':       form.state.value.trim(),
    'profile.pincode':     form.pincode.value.trim(),
  };
  try {
    await updateDocument('patients', currentUser.uid, data);
    toast.success('Profile updated', 'Your personal information has been saved.');
  } catch (err) {
    toast.error('Save failed', err.message);
  }
}

async function saveMedical() {
  const form = document.getElementById('medical-form');
  const split = (str) => str.split(',').map(s => s.trim()).filter(Boolean);
  const data = {
    'medicalInfo.bloodGroup':        form.bloodGroup.value,
    'medicalInfo.allergies':         split(form.allergies.value),
    'medicalInfo.chronicConditions': split(form.chronicConditions.value),
    'medicalInfo.currentMedications': split(form.currentMedications.value),
  };
  try {
    await updateDocument('patients', currentUser.uid, data);
    toast.success('Medical info updated');
  } catch (err) {
    toast.error('Save failed', err.message);
  }
}

async function saveEmergency() {
  const form = document.getElementById('emergency-form');
  const data = {
    'emergencyContact.name':     form.name.value.trim(),
    'emergencyContact.relation': form.relation.value.trim(),
    'emergencyContact.phone':    form.phone.value.trim(),
  };
  try {
    await updateDocument('patients', currentUser.uid, data);
    toast.success('Emergency contact updated');
  } catch (err) {
    toast.error('Save failed', err.message);
  }
}

function initPhotoUpload() {
  const input = document.getElementById('photo-upload');
  input?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error('File too large', 'Max 5MB allowed.');
    try {
      const storageRef = ref(storage, `profiles/${currentUser.uid}/photo`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      await updateDocument('patients', currentUser.uid, { 'profile.profilePhoto': url });

      const avatarEl = document.getElementById('profile-avatar');
      avatarEl.innerHTML = `<img src="${url}" alt="Profile" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
      toast.success('Photo updated!');
    } catch (err) {
      toast.error('Upload failed', err.message);
    }
  });
}

init();
