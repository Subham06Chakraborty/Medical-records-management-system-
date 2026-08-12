/**
 * ============================================================
 * FILE: dashboardController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient dashboard.
 *
 * WHAT IS IMPLEMENTED:
 * - getDashboard
 *
 * DATA OPERATED ON:
 * - req.user
 *
 * EXPORTS:
 * - getDashboard — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/dashboardService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const dashboardService = require('../../services/patient/dashboardService');
const { sendSuccess } = require('../../utils/responseHelper');

const getDashboard = (req, res, next) => {
  try {
    const dashboardData = dashboardService.getDashboardSummary(req.user.id);
    return sendSuccess(res, 'Patient dashboard retrieved successfully.', dashboardData);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDashboard,
};
