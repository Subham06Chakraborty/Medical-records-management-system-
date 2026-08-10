/**
 * ============================================================
 * FILE: reportService.js
 * MODULE: Core System
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for reports.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.labReports
 * - mockStore.diagnosticReports
 * - 
 * - mockStore.labRequests
 * - mockStore.diagnosticRequests
 * - mockStore.notifications.
 *
 * EXPORTS:
 * - uploadLabReport — [Exported component]
 * - uploadDiagnosticReport — [Exported component]
 *
 * DEPENDENCIES:
 * - ../utils/mockStore
 * - ../utils/notificationHelper
 * - ../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const {
  labReports,
  diagnosticReports,
  labRequests,
  diagnosticRequests,
  findById,
  addToStore,
  updateInStore,
  generateId,
} = require('../utils/mockStore');

const { createNotification } = require('../utils/notificationHelper');
const { ROLES } = require('../config/constants');

const generateReportNumber = (prefix) => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${timestamp}${random}`;
};

const uploadLabReport = (doctorId, labRequestId, file, body) => {
  const { reportTitle, findings } = body;

  const request = findById(labRequests, labRequestId);
  if (!request) {
    throw Object.assign(new Error('Lab request not found.'), { statusCode: 404 });
  }

  // Allow uploading even if not pending, but practically it should be.
  
  const newReport = {
    id: generateId(),
    reportNumber: generateReportNumber('RLAB'),
    labRequestId,
    patientId: request.patientId,
    doctorId: request.doctorId,
    uploadedBy: 'admin', // prototype override
    filePath: `/uploads/${file.filename}`,
    fileName: file.originalname,
    fileType: file.mimetype,
    fileSize: file.size,
    reportTitle: reportTitle || 'Lab Report',
    findings: findings || '',
    status: 'uploaded',
    createdAt: new Date().toISOString()
  };

  addToStore(labReports, newReport);

  // Update request status
  updateInStore(labRequests, labRequestId, { status: 'completed', reportId: newReport.id });

  // Notifications
  createNotification(
    request.patientId,
    ROLES.PATIENT,
    'REPORT_UPLOADED',
    'Lab Report Uploaded',
    `Your lab report (${newReport.reportNumber}) has been uploaded.`,
    { reportId: newReport.id }
  );

  createNotification(
    request.doctorId,
    ROLES.DOCTOR,
    'REPORT_UPLOADED',
    'Patient Lab Report Uploaded',
    `A lab report for request ${request.requestNumber} has been uploaded.`,
    { reportId: newReport.id }
  );

  return newReport;
};

const uploadDiagnosticReport = (doctorId, diagnosticRequestId, file, body) => {
  const { reportTitle, findings } = body;

  const request = findById(diagnosticRequests, diagnosticRequestId);
  if (!request) {
    throw Object.assign(new Error('Diagnostic request not found.'), { statusCode: 404 });
  }

  const newReport = {
    id: generateId(),
    reportNumber: generateReportNumber('RDIAG'),
    diagnosticRequestId,
    patientId: request.patientId,
    doctorId: request.doctorId,
    uploadedBy: 'admin',
    filePath: `/uploads/${file.filename}`,
    fileName: file.originalname,
    fileType: file.mimetype,
    fileSize: file.size,
    reportTitle: reportTitle || 'Diagnostic Report',
    findings: findings || '',
    status: 'uploaded',
    createdAt: new Date().toISOString()
  };

  addToStore(diagnosticReports, newReport);

  // Update request status
  updateInStore(diagnosticRequests, diagnosticRequestId, { status: 'completed', reportId: newReport.id });

  // Notifications
  createNotification(
    request.patientId,
    ROLES.PATIENT,
    'REPORT_UPLOADED',
    'Diagnostic Report Uploaded',
    `Your diagnostic report (${newReport.reportNumber}) has been uploaded.`,
    { reportId: newReport.id }
  );

  createNotification(
    request.doctorId,
    ROLES.DOCTOR,
    'REPORT_UPLOADED',
    'Patient Diagnostic Report Uploaded',
    `A diagnostic report for request ${request.requestNumber} has been uploaded.`,
    { reportId: newReport.id }
  );

  return newReport;
};

module.exports = {
  uploadLabReport,
  uploadDiagnosticReport
};
