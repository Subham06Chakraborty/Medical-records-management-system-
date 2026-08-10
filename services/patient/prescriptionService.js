/**
 * ============================================================
 * FILE: prescriptionService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for patient prescriptions.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.prescriptions
 * - mockStore.doctors
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const {
  prescriptions,
  doctors,
  findById,
} = require('../../utils/mockStore');

/**
 * Helper to sanitize doctor object (remove password).
 */
const sanitizeDoctor = (doctor) => {
  if (!doctor) return null;
  const { password, ...safe } = doctor;
  return safe;
};

/**
 * Get all prescriptions for a specific patient.
 */
const getPatientPrescriptions = (patientId) => {
  return prescriptions
    .filter((p) => p.patientId === patientId)
    .map((p) => {
      const doctor = sanitizeDoctor(findById(doctors, p.doctorId));
      return { ...p, doctor };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

/**
 * Get single prescription details for patient.
 */
const getPrescriptionDetails = (patientId, id) => {
  const prescription = findById(prescriptions, id);
  if (!prescription || prescription.patientId !== patientId) {
    throw Object.assign(new Error('Prescription not found.'), { statusCode: 404 });
  }

  const doctor = sanitizeDoctor(findById(doctors, prescription.doctorId));
  return { ...prescription, doctor };
};

module.exports = {
  getPatientPrescriptions,
  getPrescriptionDetails
};
