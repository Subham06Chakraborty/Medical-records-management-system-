/**
 * ============================================================
 * FILE: authService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for doctor authentication.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.doctors
 * - mockStore.otpStore
 * - 
 * - mockStore.tokenBlacklist
 *
 * EXPORTS:
 * - registerDoctor — [Exported component]
 * - verifyDoctorOTP — [Exported component]
 * - loginDoctor — [Exported component]
 * - logoutDoctor — [Exported component]
 *
 * DEPENDENCIES:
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

const {
  doctors,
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
 * Return a doctor object with the password field removed.
 * @param {object} doctor
 * @returns {object}
 */
const sanitize = (doctor) => {
  if (!doctor) return null;
  const { password, ...safe } = doctor;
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
 * Register a new doctor account.
 * Validates email uniqueness, hashes the password, creates the doctor
 * object in the store (isApproved: false), generates an OTP, and sends a verification email.
 *
 * @param {{
 *   email: string, password: string,
 *   firstName: string, lastName: string,
 *   phone: string, registrationNumber: string,
 *   specialization: string
 * }} data
 * @returns {object} Sanitized doctor object (no password)
 * @throws {Error} 409 if email already exists
 */
const registerDoctor = async (data) => {
  const { email, password, firstName, lastName, phone, registrationNumber, specialization } = data;
  const normalizedEmail = email.toLowerCase().trim();

  // Uniqueness check
  if (findByEmail(doctors, normalizedEmail)) {
    throw Object.assign(
      new Error('An account with this email address already exists.'),
      { statusCode: 409 }
    );
  }

  const hashedPassword = await hashPassword(password);
  const now            = new Date().toISOString();
  const doctorId       = generateId();

  const doctor = {
    id:         doctorId,
    email:      normalizedEmail,
    password:   hashedPassword,
    role:       ROLES.DOCTOR,
    isVerified: false,
    isApproved: false, // Admin must approve before doctor can login
    isActive:   true,

    profile: {
      firstName:    firstName.trim(),
      lastName:     lastName.trim(),
      dateOfBirth:  '',
      gender:       '',
      phone:        phone.trim(),
      profilePhoto: '',
      bio:          ''
    },

    professional: {
      registrationNumber: registrationNumber.trim(),
      specialization:     specialization.trim(),
      qualification:      [],
      experience:         0,
      consultationFee:    0,
      hospital:           '',
      clinicAddress:      '',
      city:               '',
      state:              ''
    },

    availability: [],
    createdAt: now,
    updatedAt: now,
  };

  addToStore(doctors, doctor);

  // Generate and dispatch OTP
  const otp = generateOTP();
  storeOTP(normalizedEmail, otp);
  await sendOTPEmail(normalizedEmail, otp);

  return sanitize(doctor);
};

/**
 * Verify a doctor's email using the 6-digit OTP.
 * Sets isVerified = true on success and sends a welcome email.
 *
 * @param {string} email
 * @param {string} otp
 * @returns {object} Sanitized doctor
 * @throws {Error} 404 if doctor not found; 400 if OTP invalid/expired
 */
const verifyDoctorOTP = async (email, otp) => {
  const normalizedEmail = email.toLowerCase().trim();

  const doctor = findByEmail(doctors, normalizedEmail);
  if (!doctor) {
    throw Object.assign(new Error('No account found with this email address.'), { statusCode: 404 });
  }

  if (doctor.isVerified) {
    throw Object.assign(new Error('This account is already verified. Please wait for admin approval.'), { statusCode: 400 });
  }

  validateAndClearOTP(normalizedEmail, otp);

  const updated = updateInStore(doctors, doctor.id, {
    isVerified: true,
    updatedAt:  new Date().toISOString(),
  });

  // Send async welcome email — do not await to avoid blocking response
  sendWelcomeEmail(normalizedEmail, doctor.profile.firstName, ROLES.DOCTOR).catch(() => {});

  return sanitize(updated);
};

/**
 * Authenticate a doctor with email and password.
 * Checks for isVerified and isApproved. Returns a signed JWT.
 *
 * @param {string} email
 * @param {string} password
 * @returns {{ token: string, doctor: object }}
 * @throws {Error} 401 for bad credentials; 403 for unverified/unapproved account
 */
const loginDoctor = async (email, password) => {
  const normalizedEmail = email.toLowerCase().trim();
  const doctor          = findByEmail(doctors, normalizedEmail);

  if (!doctor) {
    throw Object.assign(new Error('Invalid email or password.'), { statusCode: 401 });
  }

  if (!doctor.isActive) {
    throw Object.assign(new Error('Your account has been deactivated. Please contact support.'), { statusCode: 403 });
  }

  if (!doctor.isVerified) {
    throw Object.assign(
      new Error('Please verify your email address before logging in. Check your inbox for the OTP.'),
      { statusCode: 403 }
    );
  }

  if (!doctor.isApproved) {
    throw Object.assign(
      new Error('Your account is pending approval by the admin. Please try again later.'),
      { statusCode: 403 }
    );
  }

  const passwordMatch = await comparePassword(password, doctor.password);
  if (!passwordMatch) {
    throw Object.assign(new Error('Invalid email or password.'), { statusCode: 401 });
  }

  const token = generateToken({
    id:    doctor.id,
    email: doctor.email,
    role:  doctor.role,
  });

  return { token, doctor: sanitize(doctor) };
};

/**
 * Invalidate a JWT by adding it to the token blacklist.
 *
 * @param {string} token
 */
const logoutDoctor = (token) => {
  tokenBlacklist.add(token);
};

/**
 * Initiate password reset: generate OTP, store it, and email it.
 *
 * @param {string} email
 */
const forgotPassword = async (email) => {
  const normalizedEmail = email.toLowerCase().trim();
  const doctor          = findByEmail(doctors, normalizedEmail);

  if (!doctor) return;

  const otp = generateOTP();
  storeOTP(normalizedEmail, otp);
  await sendOTPEmail(normalizedEmail, otp);
};

/**
 * Reset a doctor's password after verifying the OTP.
 *
 * @param {string} email
 * @param {string} otp
 * @param {string} newPassword
 */
const resetPassword = async (email, otp, newPassword) => {
  const normalizedEmail = email.toLowerCase().trim();

  const doctor = findByEmail(doctors, normalizedEmail);
  if (!doctor) {
    throw Object.assign(new Error('No account found with this email address.'), { statusCode: 404 });
  }

  validateAndClearOTP(normalizedEmail, otp);

  const hashedPassword = await hashPassword(newPassword);

  updateInStore(doctors, doctor.id, {
    password:  hashedPassword,
    updatedAt: new Date().toISOString(),
  });
};

/**
 * Fetch a doctor's profile by ID.
 *
 * @param {string} doctorId
 * @returns {object} Sanitized doctor
 */
const getDoctorProfile = (doctorId) => {
  const doctor = findById(doctors, doctorId);
  if (!doctor) {
    throw Object.assign(new Error('Doctor profile not found.'), { statusCode: 404 });
  }
  return sanitize(doctor);
};

module.exports = {
  registerDoctor,
  verifyDoctorOTP,
  loginDoctor,
  logoutDoctor,
  forgotPassword,
  resetPassword,
  getDoctorProfile,
};
