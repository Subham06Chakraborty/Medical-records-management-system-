/**
 * ============================================================
 * FILE: prescriptionController.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for doctor prescriptions.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to prescriptionService.
 *
 * DATA OPERATED ON:
 * - req.body
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - createPrescription — [Exported component]
 * - getPrescriptions — [Exported component]
 * - getPrescription — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/doctor/prescriptionService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const prescriptionService = require('../../services/doctor/prescriptionService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const createPrescription = (req, res, next) => {
  try {
    const data = req.body;
    const prescription = prescriptionService.createPrescription(req.user.id, data);
    return sendSuccess(res, 'Prescription created successfully.', { prescription }, 201);
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const getPrescriptions = (req, res, next) => {
  try {
    const prescriptions = prescriptionService.getDoctorPrescriptions(req.user.id);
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

module.exports = {
  createPrescription,
  getPrescriptions,
  getPrescription
};
