/**
 * ============================================================
 * FILE: healthRecordService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for patient health timeline.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.consultations
 * - mockStore.prescriptions
 * - 
 * - mockStore.labReports
 * - mockStore.diagnosticReports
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
  consultations,
  prescriptions,
  labReports,
  diagnosticReports,
} = require('../../utils/mockStore');

/**
 * Get all health records for a patient, sorted by createdAt descending.
 * Aggregates items from multiple stores into a single timeline.
 */
const getHealthRecords = (patientId) => {
  const patientConsultations = consultations
    .filter((c) => c.patientId === patientId && c.status === 'finalized')
    .map((c) => ({ ...c, type: 'consultation' }));

  const patientPrescriptions = prescriptions
    .filter((p) => p.patientId === patientId)
    .map((p) => ({ ...p, type: 'prescription' }));

  const patientLabReports = labReports
    .filter((r) => r.patientId === patientId)
    .map((r) => ({ ...r, type: 'labReport' }));

  const patientDiagnosticReports = diagnosticReports
    .filter((r) => r.patientId === patientId)
    .map((r) => ({ ...r, type: 'diagnosticReport' }));

  const aggregated = [
    ...patientConsultations,
    ...patientPrescriptions,
    ...patientLabReports,
    ...patientDiagnosticReports,
  ];

  return aggregated.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

/**
 * Get a specific health record detail.
 * Scans all collections for the record ID matching the patient.
 */
const getHealthRecordDetails = (patientId, id) => {
  const allRecords = getHealthRecords(patientId);
  const record = allRecords.find((r) => r.id === id);

  if (!record) {
    throw Object.assign(new Error('Health record not found.'), { statusCode: 404 });
  }

  return record;
};

module.exports = {
  getHealthRecords,
  getHealthRecordDetails,
};
