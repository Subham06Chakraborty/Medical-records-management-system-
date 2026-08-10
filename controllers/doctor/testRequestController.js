/**
 * ============================================================
 * FILE: testRequestController.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for test requests.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions for lab and diagnostic requests.
 *
 * DATA OPERATED ON:
 * - req.body
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - createLabRequest — [Exported component]
 * - getLabRequests — [Exported component]
 * - getLabRequest — [Exported component]
 * - cancelLabRequest — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/doctor/testRequestService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const testRequestService = require('../../services/doctor/testRequestService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

/* --- LAB REQUESTS --- */
const createLabRequest = (req, res, next) => {
  try {
    const data = req.body;
    const request = testRequestService.createLabRequest(req.user.id, data);
    return sendSuccess(res, 'Lab request created successfully.', { labRequest: request }, 201);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getLabRequests = (req, res, next) => {
  try {
    const requests = testRequestService.getLabRequests(req.user.id);
    return sendSuccess(res, 'Lab requests retrieved.', { labRequests: requests });
  } catch (err) {
    return next(err);
  }
};

const getLabRequest = (req, res, next) => {
  try {
    const request = testRequestService.getLabRequestDetails(req.user.id, req.params.id);
    return sendSuccess(res, 'Lab request retrieved.', { labRequest: request });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const cancelLabRequest = (req, res, next) => {
  try {
    const request = testRequestService.cancelLabRequest(req.user.id, req.params.id);
    return sendSuccess(res, 'Lab request cancelled.', { labRequest: request });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

/* --- DIAGNOSTIC REQUESTS --- */
const createDiagnosticRequest = (req, res, next) => {
  try {
    const data = req.body;
    const request = testRequestService.createDiagnosticRequest(req.user.id, data);
    return sendSuccess(res, 'Diagnostic request created successfully.', { diagnosticRequest: request }, 201);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getDiagnosticRequests = (req, res, next) => {
  try {
    const requests = testRequestService.getDiagnosticRequests(req.user.id);
    return sendSuccess(res, 'Diagnostic requests retrieved.', { diagnosticRequests: requests });
  } catch (err) {
    return next(err);
  }
};

const getDiagnosticRequest = (req, res, next) => {
  try {
    const request = testRequestService.getDiagnosticRequestDetails(req.user.id, req.params.id);
    return sendSuccess(res, 'Diagnostic request retrieved.', { diagnosticRequest: request });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const cancelDiagnosticRequest = (req, res, next) => {
  try {
    const request = testRequestService.cancelDiagnosticRequest(req.user.id, req.params.id);
    return sendSuccess(res, 'Diagnostic request cancelled.', { diagnosticRequest: request });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

module.exports = {
  createLabRequest,
  getLabRequests,
  getLabRequest,
  cancelLabRequest,
  createDiagnosticRequest,
  getDiagnosticRequests,
  getDiagnosticRequest,
  cancelDiagnosticRequest
};
