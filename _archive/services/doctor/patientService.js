/**
 * ============================================================
 * FILE: patientService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for doctor's patient views.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore collections.
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - ../../utils/consentHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const {
  patients,
  consultations,
  prescriptions,
  labRequests,
  labReports,
  diagnosticReports,
  findById
} = require('../../utils/mockStore');

const { hasActiveConsent } = require('../../utils/consentHelper');

/**
 * Common consent check helper.
 */
const checkConsent = (doctorId, patientId) => {
  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  if (!hasActiveConsent(doctorId, patientId)) {
    throw Object.assign(new Error("You do not have access to this patient's records. Request consent from the patient."), { statusCode: 403 });
  }

  return patient;
};

const sanitizePatient = (patient) => {
  if (!patient) return null;
  const { password, ...safe } = patient;
  return safe;
};

const getConsentedPatients = (doctorId) => {
  return patients
    .filter((p) => hasActiveConsent(doctorId, p.id))
    .map(sanitizePatient);
};

const searchPatients = (doctorId, q) => {
  if (!q) return getConsentedPatients(doctorId);
  const query = q.toLowerCase();
  
  return patients
    .filter((p) => hasActiveConsent(doctorId, p.id))
    .filter((p) => {
      const nameMatch = `${p.firstName} ${p.lastName}`.toLowerCase().includes(query);
      const emailMatch = p.email.toLowerCase().includes(query);
      return nameMatch || emailMatch;
    })
    .map(sanitizePatient);
};

const getPatientProfile = (doctorId, patientId) => {
  const patient = checkConsent(doctorId, patientId);
  return sanitizePatient(patient);
};

const getPatientConsultations = (doctorId, patientId) => {
  checkConsent(doctorId, patientId);
  return consultations
    .filter((c) => c.patientId === patientId && c.doctorId === doctorId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const getPatientPrescriptions = (doctorId, patientId) => {
  checkConsent(doctorId, patientId);
  return prescriptions
    .filter((p) => p.patientId === patientId && p.doctorId === doctorId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const getPatientLabRequests = (doctorId, patientId) => {
  checkConsent(doctorId, patientId);
  return labRequests
    .filter((r) => r.patientId === patientId && r.doctorId === doctorId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const getPatientReports = (doctorId, patientId) => {
  checkConsent(doctorId, patientId);
  
  const pLabReports = labReports
    .filter((r) => r.patientId === patientId)
    .map((r) => ({ ...r, type: 'labReport' }));

  const pDiagnosticReports = diagnosticReports
    .filter((r) => r.patientId === patientId)
    .map((r) => ({ ...r, type: 'diagnosticReport' }));

  return [...pLabReports, ...pDiagnosticReports].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
};

module.exports = {
  getConsentedPatients,
  searchPatients,
  getPatientProfile,
  getPatientConsultations,
  getPatientPrescriptions,
  getPatientLabRequests,
  getPatientReports
};
