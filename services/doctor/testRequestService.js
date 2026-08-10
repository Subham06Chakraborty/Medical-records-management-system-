/**
 * ============================================================
 * FILE: testRequestService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for doctor test requests.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.labRequests
 * - mockStore.diagnosticRequests
 * - 
 * - mockStore.patients.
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
  labRequests,
  diagnosticRequests,
  patients,
  findById,
  addToStore,
  updateInStore,
  generateId,
} = require('../../utils/mockStore');

const { createNotification } = require('../../utils/notificationHelper');
const { ROLES, NOTIFICATION_TYPES } = require('../../config/constants');

/**
 * Sanitize patient object (remove password).
 */
const sanitizePatient = (patient) => {
  if (!patient) return null;
  const { password, ...safe } = patient;
  return safe;
};

/**
 * Generate request numbers (e.g. LAB-123456 or DIAG-123456)
 */
const generateRequestNumber = (prefix) => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${timestamp}${random}`;
};

/* ============================================================
 *  LAB REQUESTS
 * ============================================================ */

const createLabRequest = (doctorId, data) => {
  const { patientId, consultationId, tests, labName, urgency, clinicalNotes } = data;

  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const newRequest = {
    id: generateId(),
    requestNumber: generateRequestNumber('LAB'),
    patientId,
    doctorId,
    consultationId: consultationId || null,
    tests,
    labName: labName || '',
    urgency: urgency || 'routine',
    clinicalNotes: clinicalNotes || '',
    status: 'pending',
    reportId: null,
    createdAt: new Date().toISOString()
  };

  addToStore(labRequests, newRequest);

  createNotification(
    patientId,
    ROLES.PATIENT,
    'LAB_REQUEST_CREATED',
    'New Lab Request',
    `A new lab test request (${newRequest.requestNumber}) has been issued by your doctor.`,
    { labRequestId: newRequest.id }
  );

  return newRequest;
};

const getLabRequests = (doctorId) => {
  return labRequests
    .filter((r) => r.doctorId === doctorId)
    .map((r) => {
      const patient = sanitizePatient(findById(patients, r.patientId));
      return { ...r, patient };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const getLabRequestDetails = (doctorId, id) => {
  const request = findById(labRequests, id);
  if (!request || request.doctorId !== doctorId) {
    throw Object.assign(new Error('Lab request not found.'), { statusCode: 404 });
  }

  const patient = sanitizePatient(findById(patients, request.patientId));
  return { ...request, patient };
};

const cancelLabRequest = (doctorId, id) => {
  const request = findById(labRequests, id);
  if (!request || request.doctorId !== doctorId) {
    throw Object.assign(new Error('Lab request not found.'), { statusCode: 404 });
  }
  if (request.status !== 'pending') {
    throw Object.assign(new Error(`Cannot cancel a lab request with status '${request.status}'.`), { statusCode: 400 });
  }

  return updateInStore(labRequests, id, { status: 'cancelled' });
};

/* ============================================================
 *  DIAGNOSTIC REQUESTS
 * ============================================================ */

const createDiagnosticRequest = (doctorId, data) => {
  const { patientId, consultationId, tests, labName, urgency, clinicalNotes } = data;

  const patient = findById(patients, patientId);
  if (!patient) {
    throw Object.assign(new Error('Patient not found.'), { statusCode: 404 });
  }

  const newRequest = {
    id: generateId(),
    requestNumber: generateRequestNumber('DIAG'),
    patientId,
    doctorId,
    consultationId: consultationId || null,
    tests,
    labName: labName || '',
    urgency: urgency || 'routine',
    clinicalNotes: clinicalNotes || '',
    status: 'pending',
    reportId: null,
    createdAt: new Date().toISOString()
  };

  addToStore(diagnosticRequests, newRequest);

  createNotification(
    patientId,
    ROLES.PATIENT,
    'DIAGNOSTIC_REQUEST_CREATED',
    'New Diagnostic Request',
    `A new diagnostic test request (${newRequest.requestNumber}) has been issued by your doctor.`,
    { diagnosticRequestId: newRequest.id }
  );

  return newRequest;
};

const getDiagnosticRequests = (doctorId) => {
  return diagnosticRequests
    .filter((r) => r.doctorId === doctorId)
    .map((r) => {
      const patient = sanitizePatient(findById(patients, r.patientId));
      return { ...r, patient };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

const getDiagnosticRequestDetails = (doctorId, id) => {
  const request = findById(diagnosticRequests, id);
  if (!request || request.doctorId !== doctorId) {
    throw Object.assign(new Error('Diagnostic request not found.'), { statusCode: 404 });
  }

  const patient = sanitizePatient(findById(patients, request.patientId));
  return { ...request, patient };
};

const cancelDiagnosticRequest = (doctorId, id) => {
  const request = findById(diagnosticRequests, id);
  if (!request || request.doctorId !== doctorId) {
    throw Object.assign(new Error('Diagnostic request not found.'), { statusCode: 404 });
  }
  if (request.status !== 'pending') {
    throw Object.assign(new Error(`Cannot cancel a diagnostic request with status '${request.status}'.`), { statusCode: 400 });
  }

  return updateInStore(diagnosticRequests, id, { status: 'cancelled' });
};

module.exports = {
  createLabRequest,
  getLabRequests,
  getLabRequestDetails,
  cancelLabRequest,
  createDiagnosticRequest,
  getDiagnosticRequests,
  getDiagnosticRequestDetails,
  cancelDiagnosticRequest
};
