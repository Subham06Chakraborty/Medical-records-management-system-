/**
 * ============================================================
 * FILE: testRequestService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for patient test requests.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.labRequests
 * - mockStore.diagnosticRequests
 * - 
 * - mockStore.doctors.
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
  labRequests,
  diagnosticRequests,
  doctors,
  findById,
} = require('../../utils/mockStore');

const sanitizeDoctor = (doctor) => {
  if (!doctor) return null;
  const { password, ...safe } = doctor;
  return safe;
};

const getPatientLabRequests = (patientId) => {
  return labRequests
    .filter((r) => r.patientId === patientId && (r.status === 'pending' || r.status === 'assigned'))
    .map((r) => {
      const doctor = sanitizeDoctor(findById(doctors, r.doctorId));
      return { ...r, doctor };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const getPatientDiagnosticRequests = (patientId) => {
  return diagnosticRequests
    .filter((r) => r.patientId === patientId && (r.status === 'pending' || r.status === 'assigned'))
    .map((r) => {
      const doctor = sanitizeDoctor(findById(doctors, r.doctorId));
      return { ...r, doctor };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

module.exports = {
  getPatientLabRequests,
  getPatientDiagnosticRequests
};
