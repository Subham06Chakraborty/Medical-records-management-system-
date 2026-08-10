/**
 * ============================================================
 * FILE: emergencyRoutes.js
 * MODULE: Emergency Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for public emergency card access.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /:emergencyToken — view limited card data
 *
 * DATA OPERATED ON:
 * - req.params.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/emergency in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../controllers/patient/emergencyController
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const { Router } = require('express');

const {
  getPublicEmergencyCard
} = require('../controllers/patient/emergencyController');

const router = Router();

/* ============================================================
 *  PUBLIC ROUTES
 * ============================================================ */

router.get('/:emergencyToken', getPublicEmergencyCard);

module.exports = router;
