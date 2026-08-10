/**
 * ============================================================
 * FILE: patientController.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for doctor's patient routes.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to patientService.
 *
 * DATA OPERATED ON:
 * - req.query
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - All route handlers. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/doctor/patientService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const patientService = require('../../services/doctor/patientService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const getPatients = (req, res, next) => {
  try {
    const patients = patientService.getConsentedPatients(req.user.id);
    return sendSuccess(res, 'Patients retrieved.', { patients });
  } catch (err) {
    return next(err);
  }
};

const searchPatients = (req, res, next) => {
  try {
    const patients = patientService.searchPatients(req.user.id, req.query.q);
    return sendSuccess(res, 'Patients retrieved.', { patients });
  } catch (err) {
    return next(err);
  }
};

const getPatientProfile = (req, res, next) => {
  try {
    const patient = patientService.getPatientProfile(req.user.id, req.params.patientId);
    return sendSuccess(res, 'Patient profile retrieved.', { patient });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getPatientConsultations = (req, res, next) => {
  try {
    const consultations = patientService.getPatientConsultations(req.user.id, req.params.patientId);
    return sendSuccess(res, 'Patient consultations retrieved.', { consultations });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getPatientPrescriptions = (req, res, next) => {
  try {
    const prescriptions = patientService.getPatientPrescriptions(req.user.id, req.params.patientId);
    return sendSuccess(res, 'Patient prescriptions retrieved.', { prescriptions });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getPatientLabRequests = (req, res, next) => {
  try {
    const requests = patientService.getPatientLabRequests(req.user.id, req.params.patientId);
    return sendSuccess(res, 'Patient lab requests retrieved.', { labRequests: requests });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getPatientReports = (req, res, next) => {
  try {
    const reports = patientService.getPatientReports(req.user.id, req.params.patientId);
    return sendSuccess(res, 'Patient reports retrieved.', { reports });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

module.exports = {
  getPatients,
  searchPatients,
  getPatientProfile,
  getPatientConsultations,
  getPatientPrescriptions,
  getPatientLabRequests,
  getPatientReports
};
