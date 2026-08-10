/**
 * ============================================================
 * FILE: dashboardRoutes.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for doctor dashboard.
 *
 * WHAT IS IMPLEMENTED:
 * - GET /dashboard — retrieve doctor dashboard summary
 *
 * DATA OPERATED ON:
 * - req.user
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/doctor in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../../controllers/doctor/dashboardController
 * - ../../middlewares/authMiddleware
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const { Router } = require('express');
const { getDashboard } = require('../../controllers/doctor/dashboardController');
const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { ROLES } = require('../../config/constants');

const router = Router();

const protect = [authenticate, authorizeRoles(ROLES.DOCTOR)];

router.get('/dashboard', protect, getDashboard);

module.exports = router;
