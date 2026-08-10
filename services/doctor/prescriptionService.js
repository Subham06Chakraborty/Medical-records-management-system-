/**
 * ============================================================
 * FILE: prescriptionService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for doctor prescriptions.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.prescriptions
 * - mockStore.patients
 * - 
 * - mockStore.notifications.
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - ../../utils/notificationHelper
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const {
  prescriptions,
  patients,
  findById,
  addToStore,
  generateId,
} = require('../../utils/mockStore');

const { createNotification } = require('../../utils/notificationHelper');
const { ROLES, NOTIFICATION_TYPES } = require('../../config/constants');

/**
 * Helper to sanitize patient object (remove password).
 */
const sanitizePatient = (patient) => {
  if (!patient) return null;
  const { password, ...safe } = patient;
  return safe;
};

/**
 * Generate a unique prescription number.
 */
const generatePrescriptionNumber = () => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `RX-${timestamp}${random}`;
};

/**
 * Create a new prescription.
 */
const createPrescription = (doctorId, data) => {
  const { patientId, consultationId, medicines, diagnosis, notes } = data;

  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const validUntil = new Date();
  validUntil.setDate(validUntil.getDate() + 30); // Default validity: 30 days

  const newPrescription = {
    id: generateId(),
    prescriptionNumber: generatePrescriptionNumber(),
    patientId,
    doctorId,
    consultationId: consultationId || null,
    medicines,
    diagnosis: diagnosis || '',
    notes: notes || '',
    isDispensed: false,
    dispensedAt: null,
    validUntil: validUntil.toISOString(),
    createdAt: new Date().toISOString()
  };

  addToStore(prescriptions, newPrescription);

  // Notify patient
  createNotification(
    patientId,
    ROLES.PATIENT,
    NOTIFICATION_TYPES.PRESCRIPTION_CREATED || 'PRESCRIPTION_CREATED',
    'New Prescription',
    `A new prescription (${newPrescription.prescriptionNumber}) has been issued for you.`,
    { prescriptionId: newPrescription.id }
  );

  return newPrescription;
};

/**
 * Get all prescriptions written by this doctor.
 */
const getDoctorPrescriptions = (doctorId) => {
  return prescriptions
    .filter((p) => p.doctorId === doctorId)
    .map((p) => {
      const patient = sanitizePatient(findById(patients, p.patientId));
      return { ...p, patient };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

/**
 * Get single prescription details for doctor.
 */
const getPrescriptionDetails = (doctorId, id) => {
  const prescription = findById(prescriptions, id);
  if (!prescription || prescription.doctorId !== doctorId) {
    throw Object.assign(new Error('Prescription not found.'), { statusCode: 404 });
  }

  const patient = sanitizePatient(findById(patients, prescription.patientId));
  return { ...prescription, patient };
};

module.exports = {
  createPrescription,
  getDoctorPrescriptions,
  getPrescriptionDetails
};
