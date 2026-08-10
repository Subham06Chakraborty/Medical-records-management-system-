/**
 * ============================================================
 * FILE: reportService.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for patient report viewing.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.labReports
 * - mockStore.diagnosticReports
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
  labReports,
  diagnosticReports,
  doctors,
  findById,
} = require('../../utils/mockStore');

const sanitizeDoctor = (doctor) => {
  if (!doctor) return null;
  const { password, ...safe } = doctor;
  return safe;
};

const getPatientLabReports = (patientId) => {
  return labReports
    .filter((r) => r.patientId === patientId)
    .map((r) => {
      const doctor = sanitizeDoctor(findById(doctors, r.doctorId));
      return { ...r, doctor };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const getLabReportDetails = (patientId, id) => {
  const report = findById(labReports, id);
  if (!report || report.patientId !== patientId) {
    throw Object.assign(new Error('Lab report not found.'), { statusCode: 404 });
  }

  const doctor = sanitizeDoctor(findById(doctors, report.doctorId));
  return { ...report, doctor };
};

const getPatientDiagnosticReports = (patientId) => {
  return diagnosticReports
    .filter((r) => r.patientId === patientId)
    .map((r) => {
      const doctor = sanitizeDoctor(findById(doctors, r.doctorId));
      return { ...r, doctor };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const getDiagnosticReportDetails = (patientId, id) => {
  const report = findById(diagnosticReports, id);
  if (!report || report.patientId !== patientId) {
    throw Object.assign(new Error('Diagnostic report not found.'), { statusCode: 404 });
  }

  const doctor = sanitizeDoctor(findById(doctors, report.doctorId));
  return { ...report, doctor };
};

module.exports = {
  getPatientLabReports,
  getLabReportDetails,
  getPatientDiagnosticReports,
  getDiagnosticReportDetails
};
