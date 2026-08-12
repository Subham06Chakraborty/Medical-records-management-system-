/**
 * ============================================================
 * FILE: testRequestRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient test requests.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /lab-requests                   — list patient's pending lab requests
 * - GET    /diagnostic-requests            — list patient's pending diagnostic requests
 *
 * DATA OPERATED ON:
 * - req.user.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../../controllers/patient/testRequestController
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
  getLabRequests,
  getDiagnosticRequests
} = require('../../controllers/patient/testRequestController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { ROLES }                        = require('../../config/constants');

const router = Router();

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Patient Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

router.get('/lab-requests', protect, getLabRequests);
router.get('/diagnostic-requests', protect, getDiagnosticRequests);

module.exports = router;
