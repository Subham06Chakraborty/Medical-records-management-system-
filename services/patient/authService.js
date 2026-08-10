/**
 * ============================================================
 * FILE: authService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for patient authentication.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.patients
 * - mockStore.otpStore
 * - 
 * - mockStore.tokenBlacklist
 *
 * EXPORTS:
 * - registerPatient — [Exported component]
 * - verifyPatientOTP — [Exported component]
 * - loginPatient — [Exported component]
 * - logoutPatient — [Exported component]
 *
 * DEPENDENCIES:
 * - uuid
 * - ../../utils/mockStore
 * - ../../utils/tokenHelper
 * - ../../utils/emailHelper
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const { v4: uuidv4 } = require('uuid');

const {
  patients,
  otpStore,
  tokenBlacklist,
  findByEmail,
  findById,
  addToStore,
  updateInStore,
  generateId,
} = require('../../utils/mockStore');

const {
  hashPassword,
  comparePassword,
  generateToken,
  generateOTP,
} = require('../../utils/tokenHelper');

const { sendOTPEmail, sendWelcomeEmail } = require('../../utils/emailHelper');
const { OTP_EXPIRY_MINUTES, ROLES } = require('../../config/constants');

/* ============================================================
 *  PRIVATE HELPERS
 * ============================================================ */

/**
 * Return a patient object with the password field removed.
 * Never expose hashed passwords to the caller.
 * @param {object} patient
 * @returns {object}
 */
const sanitize = (patient) => {
  if (!patient) return null;
  const { password, ...safe } = patient;
  return safe;
};

/**
 * Store an OTP for the given email with an expiry timestamp.
 * @param {string} email
 * @param {string} otp
 */
const storeOTP = (email, otp) => {
  const expiresAt = new Date(
    Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000
  ).toISOString();
  otpStore.set(email.toLowerCase(), { otp, expiresAt });
};

/**
 * Validate that an OTP exists for the email and has not expired.
 * Clears the OTP from the store on success.
 * @param {string} email
 * @param {string} otp
 * @throws {Error} If OTP is missing, wrong, or expired.
 */
const validateAndClearOTP = (email, otp) => {
  const key    = email.toLowerCase();
  const record = otpStore.get(key);

  if (!record) {
    throw Object.assign(new Error('No OTP found for this email. Please request a new one.'), { statusCode: 400 });
  }

  if (new Date() > new Date(record.expiresAt)) {
    otpStore.delete(key);
    throw Object.assign(new Error('OTP has expired. Please request a new one.'), { statusCode: 400 });
  }

  if (record.otp !== String(otp)) {
    throw Object.assign(new Error('Invalid OTP. Please check the code and try again.'), { statusCode: 400 });
  }

  otpStore.delete(key);
};

/* ============================================================
 *  SERVICE FUNCTIONS
 * ============================================================ */

/**
 * Register a new patient account.
 * Validates email uniqueness, hashes the password, creates the patient
 * object in the store, generates an OTP, and sends a verification email.
 *
 * @param {{
 *   email: string, password: string,
 *   firstName: string, lastName: string,
 *   phone: string
 * }} data
 * @returns {object} Sanitized patient object (no password)
 * @throws {Error} 409 if email already exists
 */
const registerPatient = async (data) => {
  const { email, password, firstName, lastName, phone } = data;
  const normalizedEmail = email.toLowerCase().trim();

  // Uniqueness check
  if (findByEmail(patients, normalizedEmail)) {
    throw Object.assign(
      new Error('An account with this email address already exists.'),
      { statusCode: 409 }
    );
  }

  const hashedPassword = await hashPassword(password);
  const now            = new Date().toISOString();
  const patientId      = generateId();

  const patient = {
    id:         patientId,
    email:      normalizedEmail,
    password:   hashedPassword,
    role:       ROLES.PATIENT,
    isVerified: false,
    isActive:   true,

    profile: {
      firstName:    firstName.trim(),
      lastName:     lastName.trim(),
      dateOfBirth:  '',
      gender:       '',
      phone:        phone.trim(),
      address:      '',
      city:         '',
      state:        '',
      pincode:      '',
      profilePhoto: '',
    },

    medicalInfo: {
      bloodGroup:         '',
      allergies:          [],
      chronicConditions:  [],
      currentMedications: [],
      emergencyContact: {
        name:     '',
        relation: '',
        phone:    '',
      },
    },

    // UUID used for the public emergency card (no auth needed to read it)
    emergencyToken: uuidv4(),

    notificationPreferences: {
      appointments:  true,
      prescriptions: true,
      reports:       true,
      general:       true,
    },

    createdAt: now,
    updatedAt: now,
  };

  addToStore(patients, patient);

  // Generate and dispatch OTP
  const otp = generateOTP();
  storeOTP(normalizedEmail, otp);
  await sendOTPEmail(normalizedEmail, otp);

  return sanitize(patient);
};

/**
 * Verify a patient's email using the 6-digit OTP.
 * Sets isVerified = true on success and sends a welcome email.
 *
 * @param {string} email
 * @param {string} otp
 * @returns {object} Sanitized patient
 * @throws {Error} 404 if patient not found; 400 if OTP invalid/expired
 */
const verifyPatientOTP = async (email, otp) => {
  const normalizedEmail = email.toLowerCase().trim();

  const patient = findByEmail(patients, normalizedEmail);
  if (!patient) {
    throw Object.assign(new Error('No account found with this email address.'), { statusCode: 404 });
  }

  if (patient.isVerified) {
    throw Object.assign(new Error('This account is already verified. Please log in.'), { statusCode: 400 });
  }

  validateAndClearOTP(normalizedEmail, otp);

  const updated = updateInStore(patients, patient.id, {
    isVerified: true,
    updatedAt:  new Date().toISOString(),
  });

  // Send async welcome email — do not await to avoid blocking response
  sendWelcomeEmail(normalizedEmail, patient.profile.firstName, ROLES.PATIENT).catch(() => {});

  return sanitize(updated);
};

/**
 * Authenticate a patient with email and password.
 * Returns a signed JWT along with the sanitized patient profile.
 *
 * @param {string} email
 * @param {string} password  Plaintext password from request
 * @returns {{ token: string, patient: object }}
 * @throws {Error} 401 for bad credentials; 403 for unverified account
 */
const loginPatient = async (email, password) => {
  const normalizedEmail = email.toLowerCase().trim();
  const patient         = findByEmail(patients, normalizedEmail);

  // Generic message — avoid leaking whether email exists
  if (!patient) {
    throw Object.assign(new Error('Invalid email or password.'), { statusCode: 401 });
  }

  if (!patient.isActive) {
    throw Object.assign(new Error('Your account has been deactivated. Please contact support.'), { statusCode: 403 });
  }

  if (!patient.isVerified) {
    throw Object.assign(
      new Error('Please verify your email address before logging in. Check your inbox for the OTP.'),
      { statusCode: 403 }
    );
  }

  const passwordMatch = await comparePassword(password, patient.password);
  if (!passwordMatch) {
    throw Object.assign(new Error('Invalid email or password.'), { statusCode: 401 });
  }

  const token = generateToken({
    id:    patient.id,
    email: patient.email,
    role:  patient.role,
  });

  return { token, patient: sanitize(patient) };
};

/**
 * Invalidate a JWT by adding it to the token blacklist.
 * The authenticate middleware checks this blacklist on every request.
 *
 * @param {string} token  Raw JWT string (from req.token set by authMiddleware)
 */
const logoutPatient = (token) => {
  tokenBlacklist.add(token);
};

/**
 * Initiate password reset: generate OTP, store it, and email it.
 * Deliberately returns the same success message whether or not the
 * email is found — prevents user enumeration.
 *
 * @param {string} email
 */
const forgotPassword = async (email) => {
  const normalizedEmail = email.toLowerCase().trim();
  const patient         = findByEmail(patients, normalizedEmail);

  // Silently succeed if email not found to prevent enumeration
  if (!patient) return;

  const otp = generateOTP();
  storeOTP(normalizedEmail, otp);
  await sendOTPEmail(normalizedEmail, otp);
};

/**
 * Reset a patient's password after verifying the OTP.
 *
 * @param {string} email
 * @param {string} otp         6-digit OTP from email
 * @param {string} newPassword Plaintext new password
 * @throws {Error} 404 if account not found; 400 if OTP invalid
 */
const resetPassword = async (email, otp, newPassword) => {
  const normalizedEmail = email.toLowerCase().trim();

  const patient = findByEmail(patients, normalizedEmail);
  if (!patient) {
    throw Object.assign(new Error('No account found with this email address.'), { statusCode: 404 });
  }

  validateAndClearOTP(normalizedEmail, otp);

  const hashedPassword = await hashPassword(newPassword);

  updateInStore(patients, patient.id, {
    password:  hashedPassword,
    updatedAt: new Date().toISOString(),
  });
};

/**
 * Fetch a patient's profile by ID (password excluded).
 *
 * @param {string} patientId
 * @returns {object} Sanitized patient
 * @throws {Error} 404 if not found
 */
const getPatientProfile = (patientId) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient profile not found.'), { statusCode: 404 });
  }
  return sanitize(patient);
};

/* ============================================================
 *  EXPORTS
 * ============================================================ */
module.exports = {
  registerPatient,
  verifyPatientOTP,
  loginPatient,
  logoutPatient,
  forgotPassword,
  resetPassword,
  getPatientProfile,
};
