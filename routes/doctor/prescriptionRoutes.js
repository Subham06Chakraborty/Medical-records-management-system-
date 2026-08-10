/**
 * ============================================================
 * FILE: prescriptionRoutes.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for doctor prescriptions.
 *
 * WHAT IS IMPLEMENTED:
 * - POST   /prescriptions              — create prescription
 * - GET    /prescriptions              — list doctor's prescriptions
 * - GET    /prescriptions/:id          — single prescription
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
 * - ../../controllers/doctor/prescriptionController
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
  createPrescription,
  getPrescriptions,
  getPrescription
} = require('../../controllers/doctor/prescriptionController');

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
  body('medicines')
    .isArray({ min: 1 }).withMessage('medicines must be a non-empty array.')
    .custom((medicines) => {
      for (const med of medicines) {
        if (!med.name || !med.dosage || !med.frequency || !med.duration) {
          throw new Error('Each medicine must include name, dosage, frequency, and duration.');
        }
      }
      return true;
    })
];

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Doctor Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.DOCTOR)];

router.post('/prescriptions', protect, createValidation, validate, createPrescription);
router.get('/prescriptions', protect, getPrescriptions);
router.get('/prescriptions/:id', protect, getPrescription);

module.exports = router;
