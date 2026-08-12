/**
 * ============================================================
 * FILE: testRequestController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient test requests.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to testRequestService.
 *
 * DATA OPERATED ON:
 * - req.user
 *
 * EXPORTS:
 * - getLabRequests — [Exported component]
 * - getDiagnosticRequests — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/testRequestService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const testRequestService = require('../../services/patient/testRequestService');
const { sendSuccess } = require('../../utils/responseHelper');

const getLabRequests = (req, res, next) => {
  try {
    const requests = testRequestService.getPatientLabRequests(req.user.id);
    return sendSuccess(res, 'Pending lab requests retrieved.', { labRequests: requests });
  } catch (err) {
    return next(err);
  }
};

const getDiagnosticRequests = (req, res, next) => {
  try {
    const requests = testRequestService.getPatientDiagnosticRequests(req.user.id);
    return sendSuccess(res, 'Pending diagnostic requests retrieved.', { diagnosticRequests: requests });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getLabRequests,
  getDiagnosticRequests
};
