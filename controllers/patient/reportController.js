/**
 * ============================================================
 * FILE: reportController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient reports.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to reportService.
 *
 * DATA OPERATED ON:
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - getLabReports — [Exported component]
 * - getLabReport — [Exported component]
 * - getDiagnosticReports — [Exported component]
 * - getDiagnosticReport — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/reportService
 * - ../../utils/responseHelper
 * - path
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const reportService = require('../../services/patient/reportService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');
const path = require('path');

const getLabReports = (req, res, next) => {
  try {
    const reports = reportService.getPatientLabReports(req.user.id);
    return sendSuccess(res, 'Lab reports retrieved.', { labReports: reports });
  } catch (err) {
    return next(err);
  }
};

const getLabReport = (req, res, next) => {
  try {
    const report = reportService.getLabReportDetails(req.user.id, req.params.reportId);
    return sendSuccess(res, 'Lab report details retrieved.', { labReport: report });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const getDiagnosticReports = (req, res, next) => {
  try {
    const reports = reportService.getPatientDiagnosticReports(req.user.id);
    return sendSuccess(res, 'Diagnostic reports retrieved.', { diagnosticReports: reports });
  } catch (err) {
    return next(err);
  }
};

const getDiagnosticReport = (req, res, next) => {
  try {
    const report = reportService.getDiagnosticReportDetails(req.user.id, req.params.reportId);
    return sendSuccess(res, 'Diagnostic report details retrieved.', { diagnosticReport: report });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

module.exports = {
  getLabReports,
  getLabReport,
  getDiagnosticReports,
  getDiagnosticReport
};
