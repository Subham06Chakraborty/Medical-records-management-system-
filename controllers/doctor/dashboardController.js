/**
 * ============================================================
 * FILE: dashboardController.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for doctor dashboard.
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
 * - ../../services/doctor/dashboardService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const dashboardService = require('../../services/doctor/dashboardService');
const { sendSuccess } = require('../../utils/responseHelper');

const getDashboard = (req, res, next) => {
  try {
    const dashboardData = dashboardService.getDashboardSummary(req.user.id);
    return sendSuccess(res, 'Doctor dashboard retrieved successfully.', dashboardData);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDashboard,
};
