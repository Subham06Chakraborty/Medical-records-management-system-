/**
 * ============================================================
 * FILE: emergencyService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for emergency medical info.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.patients
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - crypto
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const {
  patients,
  findById,
  updateInStore,
} = require('../../utils/mockStore');
const crypto = require('crypto');

/**
 * Generate a random token for emergency access.
 */
const generateToken = () => crypto.randomBytes(16).toString('hex');

const getEmergencyCard = (patientId) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  // Auto-generate token if not present
  if (!patient.emergencyToken) {
    patient.emergencyToken = generateToken();
    updateInStore(patients, patient.id, { emergencyToken: patient.emergencyToken });
  }

  return {
    emergencyToken: patient.emergencyToken,
    medicalInfo: patient.medicalInfo || {}
  };
};

const updateEmergencyCard = (patientId, data) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const updatedMedicalInfo = {
    ...patient.medicalInfo,
    ...data
  };

  updateInStore(patients, patient.id, { medicalInfo: updatedMedicalInfo });

  return {
    emergencyToken: patient.emergencyToken || generateToken(), // In case it wasn't generated yet
    medicalInfo: updatedMedicalInfo
  };
};

const regenerateEmergencyToken = (patientId) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const newToken = generateToken();
  updateInStore(patients, patient.id, { emergencyToken: newToken });

  return { emergencyToken: newToken };
};

const getPublicEmergencyCard = (token) => {
  const patient = patients.find((p) => p.emergencyToken === token);
  
  if (!patient) {
    throw Object.assign(new Error('Emergency card not found or token has been reset'), { statusCode: 404 });
  }

  const { profile, medicalInfo } = patient;

  return {
    name: `${profile.firstName} ${profile.lastName}`,
    bloodGroup: medicalInfo?.bloodGroup || 'Unknown',
    allergies: medicalInfo?.allergies || [],
    chronicConditions: medicalInfo?.chronicConditions || [],
    currentMedications: medicalInfo?.currentMedications || [],
    emergencyContact: medicalInfo?.emergencyContact || { name: 'Unknown', relation: '', phone: '' },
    lastUpdated: new Date().toISOString()
  };
};

module.exports = {
  getEmergencyCard,
  updateEmergencyCard,
  regenerateEmergencyToken,
  getPublicEmergencyCard
};
