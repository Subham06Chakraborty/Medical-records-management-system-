/**
 * ============================================================
 * FILE: dashboardRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient dashboard.
 *
 * WHAT IS IMPLEMENTED:
 * - GET /dashboard — retrieve patient dashboard summary
 *
 * DATA OPERATED ON:
 * - req.user
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../../controllers/patient/dashboardController
 * - ../../middlewares/authMiddleware
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const { Router } = require('express');
const { getDashboard } = require('../../controllers/patient/dashboardController');
const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { ROLES } = require('../../config/constants');

const router = Router();

const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

router.get('/dashboard', protect, getDashboard);

module.exports = router;
