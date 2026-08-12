/**
 * ============================================================
 * FILE: patientRoutes.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for doctor's patient interactions.
 *
 * WHAT IS IMPLEMENTED:
 * - GET /patients
 * - GET /patients/search
 * - GET /patients/:patientId
 * - GET /patients/:patientId/profile
 * - GET /patients/:patientId/consultations
 * - GET /patients/:patientId/prescriptions
 * - GET /patients/:patientId/lab-requests
 * - GET /patients/:patientId/reports
 *
 * DATA OPERATED ON:
 * - req.params
 * - req.query
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/doctor in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../../controllers/doctor/patientController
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
  getPatients,
  searchPatients,
  getPatientProfile,
  getPatientConsultations,
  getPatientPrescriptions,
  getPatientLabRequests,
  getPatientReports
} = require('../../controllers/doctor/patientController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { ROLES } = require('../../config/constants');

const router = Router();

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Doctor Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.DOCTOR)];

router.get('/patients', protect, getPatients);
router.get('/patients/search', protect, searchPatients);
router.get('/patients/:patientId', protect, getPatientProfile);
router.get('/patients/:patientId/profile', protect, getPatientProfile);
router.get('/patients/:patientId/consultations', protect, getPatientConsultations);
router.get('/patients/:patientId/prescriptions', protect, getPatientPrescriptions);
router.get('/patients/:patientId/lab-requests', protect, getPatientLabRequests);
router.get('/patients/:patientId/reports', protect, getPatientReports);

module.exports = router;
