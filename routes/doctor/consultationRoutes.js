/**
 * ============================================================
 * FILE: consultationRoutes.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for doctor consultations.
 *
 * WHAT IS IMPLEMENTED:
 * - POST   /consultations                  — create consultation
 * - GET    /consultations                  — list all doctor's consultations
 * - GET    /consultations/:id              — single consultation
 * - PUT    /consultations/:id              — update draft consultation
 * - PUT    /consultations/:id/finalize     — finalize consultation
 *
 * DATA OPERATED ON:
 * - req.body fields
 * - req.params.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/doctor in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - express-validator
 * - ../../controllers/doctor/consultationController
 * - ../../middlewares/authMiddleware
 * - ../../utils/responseHelper
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const { Router }                  = require('express');
const { body, validationResult }  = require('express-validator');

const {
  createConsultation,
  getConsultations,
  getConsultation,
  updateConsultation,
  finalizeConsultation
} = require('../../controllers/doctor/consultationController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { sendError }                    = require('../../utils/responseHelper');
const { ROLES }                        = require('../../config/constants');

const router = Router();

/* ============================================================
 *  VALIDATION MIDDLEWARE FACTORY
 * ============================================================ */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field:   e.path || e.param,
      message: e.msg,
    }));
    return sendError(res, 'Validation failed. Please check the request body.', errors, 400);
  }
  return next();
};

/* ============================================================
 *  REUSABLE VALIDATION CHAINS
 * ============================================================ */
const createValidation = [
  body('patientId').notEmpty().withMessage('patientId is required.'),
  body('chiefComplaint').notEmpty().withMessage('chiefComplaint is required.'),
  // Other fields like diagnosis, clinicalNotes, treatmentPlan, etc. can be optional/draft
];

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Doctor Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.DOCTOR)];

router.post('/consultations', protect, createValidation, validate, createConsultation);
router.get('/consultations', protect, getConsultations);
router.get('/consultations/:id', protect, getConsultation);
router.put('/consultations/:id', protect, updateConsultation);
router.put('/consultations/:id/finalize', protect, finalizeConsultation);

module.exports = router;
