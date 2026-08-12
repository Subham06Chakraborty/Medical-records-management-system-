/**
 * ============================================================
 * FILE: healthRecordRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient health records.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /health-records                 — aggregated timeline of health events
 * - GET    /health-records/:id             — single record details
 *
 * DATA OPERATED ON:
 * - req.params.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../../controllers/patient/healthRecordController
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
  getHealthRecords,
  getHealthRecord
} = require('../../controllers/patient/healthRecordController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { ROLES }                        = require('../../config/constants');

const router = Router();

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Patient Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

router.get('/health-records', protect, getHealthRecords);
router.get('/health-records/:id', protect, getHealthRecord);

module.exports = router;
