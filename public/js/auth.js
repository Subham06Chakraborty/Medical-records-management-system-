/**
 * ============================================================
 * auth.js — Firebase Authentication Helpers
 * ============================================================
 * Wraps Firebase Auth methods for sign-up, sign-in, sign-out,
 * email verification, and password reset.
 * Also manages writing the initial user document to Firestore
 * on registration.
 * ============================================================
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

import { auth, db } from './firebase.js';
import { showToast } from './toast.js';

/* ============================================================
 *  REGISTRATION
 * ============================================================ */

/**
 * Register a new patient.
 * Creates Firebase Auth account, sends verification email,
 * and writes the user document + patient profile to Firestore.
 *
 * @param {object} data - { email, password, firstName, lastName, phone }
 * @returns {Promise<import('firebase/auth').User>}
 */
export async function registerPatient({firstName, lastName, email, phone, password, dateOfBirth, gender, city, state, pincode}) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  // Generate a short, human-readable Patient ID
  const patientId = await generateUniquePatientId();

  // Update display name
  await updateProfile(user, { displayName: `${firstName} ${lastName}` });

  // Send email verification
  await sendEmailVerification(user);

  const now = serverTimestamp();

  // /users/{uid} — role document
  await setDoc(doc(db, 'users', user.uid), {
    uid:       user.uid,
    patient_UserId: patientId,
    email:     email.toLowerCase(),
    role:      'patient',
    firstName,
    lastName,
    displayName: `${firstName} ${lastName}`,
    createdAt: now,
    updatedAt: now,
  });

  // /patients/{uid} — patient profile document
  await setDoc(doc(db, 'patients', user.uid), {
    uid:   user.uid,
    patient_UserId: patientId,
    email: email.toLowerCase(),
    profile: {
      firstName,
      lastName,
      dateOfBirth:  dateOfBirth,
      gender:       gender,
      phone,
      city:         city,
      state:        state,
      pincode:      pincode,
      profilePhoto: '',
    },
    // medicalInfo: {
    //   bloodGroup:         '',
    //   allergies:          [],
    //   chronicConditions:  [],
    //   currentMedications: [],
    // },
    // emergencyContact: {
    //   name:         '',
    //   relation:     '',
    //   phone:        '',
    // },
    emergencyToken:          crypto.randomUUID(),
    notificationPreferences: {
      appointments:  true,
      prescriptions: true,
      reports:       true,
      general:       true,
    },
    createdAt: now,
    updatedAt: now,
  });

  return user;
}

async function generateUniquePatientId() {

  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  while (true) {

    let id = '';

    for (let i = 0; i < 6; i++) {
      id += chars.charAt(
        Math.floor(Math.random() * chars.length)
      );
    }

    const patientId = `MV-${id}`;

    const existing = await getDoc(
      doc(db, 'patientIds', patientId)
    );

    if (!existing.exists()) {
      return patientId;
    }
  }
}

/**
 * Register a new doctor.
 * Creates Firebase Auth account, sends verification email,
 * and writes the user document + doctor profile to Firestore.
 *
 * @param {object} data - { email, password, firstName, lastName, phone, registrationNumber, specialization }
 * @returns {Promise<import('firebase/auth').User>}
 */
export async function registerDoctor({
  email, password, firstName, lastName, phone,
  registrationNumber, specialization,
}) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  await updateProfile(user, { displayName: `Dr. ${firstName} ${lastName}` });
  await sendEmailVerification(user);

  const now = serverTimestamp();

  await setDoc(doc(db, 'users', user.uid), {
    uid:         user.uid,
    email:       email.toLowerCase(),
    role:        'doctor',
    firstName,
    lastName,
    displayName: `Dr. ${firstName} ${lastName}`,
    createdAt:   now,
    updatedAt:   now,
  });

  await setDoc(doc(db, 'doctors', user.uid), {
    uid:   user.uid,
    email: email.toLowerCase(),
    isApproved: false,   // admin approval required before full access
    profile: {
      firstName,
      lastName,
      phone,
      profilePhoto: '',
      bio:          '',
    },
    professional: {
      registrationNumber,
      specialization,
      qualification:   [],
      experience:      0,
      consultationFee: 0,
      hospital:        '',
      clinicAddress:   '',
      city:            '',
      state:           '',
    },
    availability: [],
    createdAt: now,
    updatedAt: now,
  });

  return user;
}

/**
 * Register a new staff member (admin, pharmacy, lab, radiology,
 * nurse, billing, ambulance, reception).
 * Staff accounts require admin approval before access is granted.
 *
 * @param {object} data - { email, password, firstName, lastName, phone, role, department }
 * @returns {Promise<import('firebase/auth').User>}
 */
export async function registerStaff({
  email, password, firstName, lastName, phone, role, department = '',
}) {
  const VALID_STAFF_ROLES = ['admin','pharmacy','lab','radiology','nurse','billing','ambulance','reception'];
  if (!VALID_STAFF_ROLES.includes(role)) {
    throw new Error(`Invalid staff role: ${role}`);
  }

  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  await updateProfile(user, { displayName: `${firstName} ${lastName}` });
  await sendEmailVerification(user);

  const now = serverTimestamp();

  // /users/{uid} — role document (used by auth guard)
  await setDoc(doc(db, 'users', user.uid), {
    uid:         user.uid,
    email:       email.toLowerCase(),
    role,
    firstName,
    lastName,
    displayName: `${firstName} ${lastName}`,
    createdAt:   now,
    updatedAt:   now,
  });

  // /staff/{uid} — staff profile document
  await setDoc(doc(db, 'staff', user.uid), {
    uid:        user.uid,
    email:      email.toLowerCase(),
    role,
    isApproved: role === 'admin' ? true : false, // first admin auto-approved
    profile: {
      firstName,
      lastName,
      phone,
      department,
      profilePhoto: '',
    },
    createdAt: now,
    updatedAt: now,
  });

  return user;
}

/* ============================================================
 *  SIGN IN
 * ============================================================ */

/**
 * Sign in any user (patient or doctor) with email + password.
 * Returns the Firebase user and their role from Firestore.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ user: User, role: string }>}
 */
export async function signIn(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  if (!user.emailVerified) {
    await signOut(auth);
    throw Object.assign(
      new Error('Please verify your email before logging in. Check your inbox.'),
      { code: 'auth/email-not-verified' }
    );
  }

  // Fetch role from Firestore
  const userSnap = await getDoc(doc(db, 'users', user.uid));
  if (!userSnap.exists()) {
    throw Object.assign(new Error('User profile not found.'), { code: 'not-found' });
  }

  const role = userSnap.data().role;
  return { user, role, userData: userSnap.data() };
}

/* ============================================================
 *  SIGN OUT
 * ============================================================ */

/**
 * Sign out the current user.
 */
export async function logout() {
  await signOut(auth);
}

/* ============================================================
 *  PASSWORD RESET
 * ============================================================ */

/**
 * Send a password reset email.
 * @param {string} email
 */
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

/**
 * Change password (requires recent sign-in / re-authentication).
 * @param {string} currentPassword
 * @param {string} newPassword
 */
export async function changePassword(currentPassword, newPassword) {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

/* ============================================================
 *  AUTH STATE
 * ============================================================ */

/**
 * Get the currently signed-in Firebase user (or null).
 * @returns {import('firebase/auth').User|null}
 */
export function getCurrentUser() {
  return auth.currentUser;
}

/**
 * Subscribe to auth state changes.
 * @param {function} callback - Called with (user | null)
 * @returns {function} Unsubscribe function
 */
export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Fetch the current user's Firestore user document.
 * @returns {Promise<object|null>}
 */
export async function getCurrentUserData() {
  const user = auth.currentUser;
  if (!user) return null;

  const snap = await getDoc(doc(db, 'users', user.uid));
  return snap.exists() ? { uid: user.uid, ...snap.data() } : null;
}

/**
 * Resend email verification to the current user.
 */
export async function resendVerificationEmail() {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated');
  await sendEmailVerification(user);
}

/* ============================================================
 *  AUTH ERROR MESSAGES
 * ============================================================ */

/**
 * Map Firebase Auth error codes to user-friendly messages.
 * @param {Error} error
 * @returns {string}
 */
export function getAuthErrorMessage(error) {
  const map = {
    'auth/email-already-in-use':    'An account with this email already exists.',
    'auth/invalid-email':           'Please enter a valid email address.',
    'auth/weak-password':           'Password must be at least 6 characters.',
    'auth/user-not-found':          'No account found with this email.',
    'auth/wrong-password':          'Incorrect password. Please try again.',
    'auth/invalid-credential':      'Invalid email or password.',
    'auth/too-many-requests':       'Too many attempts. Please wait a moment.',
    'auth/network-request-failed':  'Network error. Check your connection.',
    'auth/email-not-verified':      'Please verify your email first.',
    'auth/user-disabled':           'This account has been disabled.',
    'auth/invalid-login-credentials': 'Invalid email or password.',
    'not-found':                    'User profile not found.',
  };
  // Prevent information leakage: never return raw error.message in production
  // For debugging, we are showing the error code if unmapped.
  return map[error.code] || `An unexpected error occurred (${error.code || error.message}). Please try again later.`;
}
