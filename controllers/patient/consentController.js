/**
 * ============================================================
 * FILE: consentController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient consent.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to consentService.
 *
 * DATA OPERATED ON:
 * - req.body
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - grantConsent — [Exported component]
 * - revokeConsent — [Exported component]
 * - getConsents — [Exported component]
 * - getConsent — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/consentService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const consentService = require('../../services/patient/consentService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const grantConsent = (req, res, next) => {
  try {
    const data = req.body;
    const consent = consentService.grantConsent(req.user.id, data);
    return sendSuccess(res, 'Consent granted successfully.', { consent }, 201);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const revokeConsent = (req, res, next) => {
  try {
    const data = req.body;
    const consent = consentService.revokeConsent(req.user.id, data);
    return sendSuccess(res, 'Consent revoked successfully.', { consent });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getConsents = (req, res, next) => {
  try {
    const consents = consentService.getPatientConsents(req.user.id);
    return sendSuccess(res, 'Consent records retrieved.', { consents });
  } catch (err) {
    return next(err);
  }
};

const getConsent = (req, res, next) => {
  try {
    const consent = consentService.getConsentDetails(req.user.id, req.params.consentId);
    return sendSuccess(res, 'Consent record retrieved.', { consent });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

module.exports = {
  grantConsent,
  revokeConsent,
  getConsents,
  getConsent
};
