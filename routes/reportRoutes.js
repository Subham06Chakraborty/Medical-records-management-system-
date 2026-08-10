/**
 * ============================================================
 * FILE: reportRoutes.js
 * MODULE: Report Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for report uploads.
 *
 * WHAT IS IMPLEMENTED:
 * - POST   /lab/:labRequestId/upload               — upload lab report
 * - POST   /diagnostic/:diagnosticRequestId/upload — upload diag report
 *
 * DATA OPERATED ON:
 * - req.file
 * - req.body fields.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/reports in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../controllers/doctor/reportController
 * - ../config/multerConfig
 * - ../middlewares/authMiddleware
 * - ../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const { Router } = require('express');

const {
  uploadLabReport,
  uploadDiagnosticReport
} = require('../controllers/doctor/reportController');

const upload = require('../config/multerConfig');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');
const { ROLES }                        = require('../config/constants');

const router = Router();

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Doctor Role for prototype)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.DOCTOR)];

router.post('/lab/:labRequestId/upload', protect, upload.single('file'), uploadLabReport);
router.post('/diagnostic/:diagnosticRequestId/upload', protect, upload.single('file'), uploadDiagnosticReport);

module.exports = router;
