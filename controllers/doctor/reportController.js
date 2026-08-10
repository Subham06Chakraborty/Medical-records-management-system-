/**
 * ============================================================
 * FILE: reportController.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for report uploads.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to reportService.
 *
 * DATA OPERATED ON:
 * - req.file
 * - req.body
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - uploadLabReport — [Exported component]
 * - uploadDiagnosticReport — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/reportService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const reportService = require('../../services/reportService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const uploadLabReport = (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 'No file uploaded.', [], 400);
    }
    const report = reportService.uploadLabReport(req.user.id, req.params.labRequestId, req.file, req.body);
    return sendSuccess(res, 'Lab report uploaded successfully.', { report }, 201);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const uploadDiagnosticReport = (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 'No file uploaded.', [], 400);
    }
    const report = reportService.uploadDiagnosticReport(req.user.id, req.params.diagnosticRequestId, req.file, req.body);
    return sendSuccess(res, 'Diagnostic report uploaded successfully.', { report }, 201);
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

module.exports = {
  uploadLabReport,
  uploadDiagnosticReport
};
