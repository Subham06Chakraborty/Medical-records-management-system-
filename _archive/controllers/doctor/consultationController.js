/**
 * ============================================================
 * FILE: consultationController.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for doctor consultations.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to consultationService.
 *
 * DATA OPERATED ON:
 * - req.body
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - createConsultation — [Exported component]
 * - getConsultations — [Exported component]
 * - getConsultation — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/doctor/consultationService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const consultationService = require('../../services/doctor/consultationService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const createConsultation = (req, res, next) => {
  try {
    const data = req.body;
    const consultation = consultationService.createConsultation(req.user.id, data);
    return sendSuccess(res, 'Consultation created successfully.', { consultation }, 201);
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const getConsultations = (req, res, next) => {
  try {
    const consultations = consultationService.getDoctorConsultations(req.user.id);
    return sendSuccess(res, 'Consultations retrieved.', { consultations });
  } catch (err) {
    return next(err);
  }
};

const getConsultation = (req, res, next) => {
  try {
    const consultation = consultationService.getConsultationDetails(req.user.id, req.params.id);
    return sendSuccess(res, 'Consultation details retrieved.', { consultation });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const updateConsultation = (req, res, next) => {
  try {
    const data = req.body;
    const consultation = consultationService.updateConsultation(req.user.id, req.params.id, data);
    return sendSuccess(res, 'Consultation updated.', { consultation });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

const finalizeConsultation = (req, res, next) => {
  try {
    const consultation = consultationService.finalizeConsultation(req.user.id, req.params.id);
    return sendSuccess(res, 'Consultation finalized successfully.', { consultation });
  } catch (err) {
    if (err.statusCode) {
      return sendError(res, err.message, [], err.statusCode);
    }
    return next(err);
  }
};

module.exports = {
  createConsultation,
  getConsultations,
  getConsultation,
  updateConsultation,
  finalizeConsultation
};
