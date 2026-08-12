/**
 * ============================================================
 * FILE: reportRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient reports.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /reports/lab                    — all patient lab reports
 * - GET    /reports/lab/:reportId          — single report
 * - GET    /reports/diagnostic             — all patient diag reports
 * - GET    /reports/diagnostic/:reportId   — single report
 *
 * DATA OPERATED ON:
 * - req.params.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../../controllers/patient/reportController
 * - ../../middlewares/authMiddleware
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const { Router } = require('express');

const {
  getLabReports,
  getLabReport,
  getDiagnosticReports,
  getDiagnosticReport
} = require('../../controllers/patient/reportController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { ROLES }                        = require('../../config/constants');

const router = Router();

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Patient Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

router.get('/reports/lab', protect, getLabReports);
router.get('/reports/lab/:reportId', protect, getLabReport);

router.get('/reports/diagnostic', protect, getDiagnosticReports);
router.get('/reports/diagnostic/:reportId', protect, getDiagnosticReport);

module.exports = router;
