/**
 * ============================================================
 * FILE: prescriptionController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient prescriptions.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to prescriptionService.
 *
 * DATA OPERATED ON:
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - getPrescriptions — [Exported component]
 * - getPrescription — [Exported component]
 * - downloadPrescription — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/prescriptionService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const prescriptionService = require('../../services/patient/prescriptionService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const getPrescriptions = (req, res, next) => {
  try {
    const prescriptions = prescriptionService.getPatientPrescriptions(req.user.id);
    return sendSuccess(res, 'Prescriptions retrieved.', { prescriptions });
  } catch (err) {
    return next(err);
  }
};

const getPrescription = (req, res, next) => {
  try {
    const prescription = prescriptionService.getPrescriptionDetails(req.user.id, req.params.id);
    return sendSuccess(res, 'Prescription details retrieved.', { prescription });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const downloadPrescription = (req, res, next) => {
  try {
    const prescription = prescriptionService.getPrescriptionDetails(req.user.id, req.params.id);
    // STUB for downloading
    return sendSuccess(res, 'PDF generation not implemented in prototype. Prescription data included.', { prescription });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

module.exports = {
  getPrescriptions,
  getPrescription,
  downloadPrescription
};
