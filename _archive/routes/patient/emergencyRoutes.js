/**
 * ============================================================
 * FILE: emergencyRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient emergency card management.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /emergency-card                   — view card & token
 * - PUT    /emergency-card                   — update card info
 * - POST   /emergency-card/regenerate-token  — generate new token
 *
 * DATA OPERATED ON:
 * - req.body fields.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - express-validator
 * - ../../controllers/patient/emergencyController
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
  getEmergencyCard,
  updateEmergencyCard,
  regenerateEmergencyToken
} = require('../../controllers/patient/emergencyController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { sendError }                    = require('../../utils/responseHelper');
const { ROLES }                        = require('../../config/constants');

const router = Router();

/* ============================================================
 *  VALIDATION MIDDLEWARE
 * ============================================================ */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field:   e.path || e.param,
      message: e.msg,
    }));
    return sendError(res, 'Validation failed.', errors, 400);
  }
  return next();
};

const updateValidation = [
  body('bloodGroup').optional().isString(),
  body('allergies').optional().isArray(),
  body('chronicConditions').optional().isArray(),
  body('currentMedications').optional().isArray(),
  body('emergencyContact').optional().isObject()
];

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Patient Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

router.get('/emergency-card', protect, getEmergencyCard);
router.put('/emergency-card', protect, updateValidation, validate, updateEmergencyCard);
router.post('/emergency-card/regenerate-token', protect, regenerateEmergencyToken);

module.exports = router;
