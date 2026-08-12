/**
 * ============================================================
 * FILE: emergencyController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for emergency cards.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to emergencyService.
 *
 * DATA OPERATED ON:
 * - req.body
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - getEmergencyCard — [Exported component]
 * - updateEmergencyCard — [Exported component]
 * - regenerateEmergencyToken — [Exported component]
 * - getPublicEmergencyCard — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/emergencyService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const emergencyService = require('../../services/patient/emergencyService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const getEmergencyCard = (req, res, next) => {
  try {
    const card = emergencyService.getEmergencyCard(req.user.id);
    return sendSuccess(res, 'Emergency card retrieved.', { card });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const updateEmergencyCard = (req, res, next) => {
  try {
    const card = emergencyService.updateEmergencyCard(req.user.id, req.body);
    return sendSuccess(res, 'Emergency card updated.', { card });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const regenerateEmergencyToken = (req, res, next) => {
  try {
    const { emergencyToken } = emergencyService.regenerateEmergencyToken(req.user.id);
    return sendSuccess(res, 'Emergency token regenerated.', { emergencyToken });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getPublicEmergencyCard = (req, res, next) => {
  try {
    const cardData = emergencyService.getPublicEmergencyCard(req.params.emergencyToken);
    return sendSuccess(res, 'Emergency Medical Information', cardData);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

module.exports = {
  getEmergencyCard,
  updateEmergencyCard,
  regenerateEmergencyToken,
  getPublicEmergencyCard
};
