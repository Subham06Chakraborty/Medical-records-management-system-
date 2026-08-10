/**
 * ============================================================
 * FILE: prescriptionRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient prescriptions.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /prescriptions              — list patient's prescriptions
 * - GET    /prescriptions/:id          — single prescription detail
 * - GET    /prescriptions/:id/download — download STUB
 *
 * DATA OPERATED ON:
 * - req.params.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../../controllers/patient/prescriptionController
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
  getPrescriptions,
  getPrescription,
  downloadPrescription
} = require('../../controllers/patient/prescriptionController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { ROLES }                        = require('../../config/constants');

const router = Router();

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Patient Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

router.get('/prescriptions', protect, getPrescriptions);
router.get('/prescriptions/:id', protect, getPrescription);
router.get('/prescriptions/:id/download', protect, downloadPrescription);

module.exports = router;
