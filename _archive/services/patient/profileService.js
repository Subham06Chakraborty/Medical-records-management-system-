/**
 * ============================================================
 * FILE: profileService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for patient profile & settings.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.patients.
 * - Modifies patient.profile
 * - patient.medicalInfo
 * - patient.notificationPreferences
 * - 
 * - and patient.password.
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - ../../utils/tokenHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const { patients, findById, updateInStore } = require('../../utils/mockStore');
const { hashPassword, comparePassword } = require('../../utils/tokenHelper');

/**
 * Helper to fetch patient and sanitize.
 */
const sanitize = (patient) => {
  if (!patient) return null;
  const { password, ...safe } = patient;
  return safe;
};

/**
 * Get the full patient profile.
 */
const getProfile = (patientId) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }
  return sanitize(patient);
};

/**
 * Update basic personal info.
 * Updates: firstName, lastName, phone, address, city, state, pincode, dateOfBirth, gender
 */
const updateProfile = (patientId, data) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const updatedProfile = { ...patient.profile, ...data };
  const updated = updateInStore(patients, patientId, {
    profile: updatedProfile,
    updatedAt: new Date().toISOString()
  });

  return sanitize(updated);
};

/**
 * Update medical info.
 * Updates: bloodGroup, allergies, chronicConditions, currentMedications, emergencyContact
 */
const updateMedicalInfo = (patientId, data) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  // Deep merge for emergencyContact, shallow merge for arrays
  const updatedMedicalInfo = { ...patient.medicalInfo };
  if (data.bloodGroup !== undefined) updatedMedicalInfo.bloodGroup = data.bloodGroup;
  if (data.allergies) updatedMedicalInfo.allergies = data.allergies;
  if (data.chronicConditions) updatedMedicalInfo.chronicConditions = data.chronicConditions;
  if (data.currentMedications) updatedMedicalInfo.currentMedications = data.currentMedications;
  if (data.emergencyContact) {
    updatedMedicalInfo.emergencyContact = {
      ...updatedMedicalInfo.emergencyContact,
      ...data.emergencyContact
    };
  }

  const updated = updateInStore(patients, patientId, {
    medicalInfo: updatedMedicalInfo,
    updatedAt: new Date().toISOString()
  });

  return sanitize(updated);
};

/**
 * Update profile photo path.
 * Updates: profile.profilePhoto
 */
const updateProfilePhoto = (patientId, filePath) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const updatedProfile = { ...patient.profile, profilePhoto: filePath };
  const updated = updateInStore(patients, patientId, {
    profile: updatedProfile,
    updatedAt: new Date().toISOString()
  });

  return sanitize(updated);
};

/**
 * Get account settings.
 * Returns: email, notificationPreferences, emergencyToken
 */
const getSettings = (patientId) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }
  return {
    email: patient.email,
    notificationPreferences: patient.notificationPreferences,
    emergencyToken: patient.emergencyToken
  };
};

/**
 * Update notification preferences.
 * Updates: notificationPreferences
 */
const updateNotificationPreferences = (patientId, preferences) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const updatedPrefs = { ...patient.notificationPreferences, ...preferences };
  updateInStore(patients, patientId, {
    notificationPreferences: updatedPrefs,
    updatedAt: new Date().toISOString()
  });

  return updatedPrefs;
};

/**
 * Change patient password.
 * Updates: password
 */
const changePassword = async (patientId, currentPassword, newPassword) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const isMatch = await comparePassword(currentPassword, patient.password);
  if (!isMatch) {
    throw Object.assign(new Error('Current password is incorrect.'), { statusCode: 400 });
  }

  const hashedPassword = await hashPassword(newPassword);
  updateInStore(patients, patientId, {
    password: hashedPassword,
    updatedAt: new Date().toISOString()
  });
};

module.exports = {
  getProfile,
  updateProfile,
  updateMedicalInfo,
  updateProfilePhoto,
  getSettings,
  updateNotificationPreferences,
  changePassword,
};
