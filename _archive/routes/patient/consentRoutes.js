/**
 * ============================================================
 * FILE: consentRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient consent.
 *
 * WHAT IS IMPLEMENTED:
 * - POST   /consent/grant            — grant access to a doctor
 * - POST   /consent/revoke           — revoke access
 * - GET    /consent                  — list all consent records
 * - GET    /consent/:consentId       — single consent record
 *
 * DATA OPERATED ON:
 * - req.body fields
 * - req.params.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - express-validator
 * - ../../controllers/patient/consentController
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
  grantConsent,
  revokeConsent,
  getConsents,
  getConsent
} = require('../../controllers/patient/consentController');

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

const grantValidation = [
  body('doctorId').notEmpty().withMessage('doctorId is required.'),
  body('accessScope').optional().isArray().withMessage('accessScope must be an array.')
];

const revokeValidation = [
  body('doctorId').notEmpty().withMessage('doctorId is required.')
];

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Patient Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

router.post('/consent/grant', protect, grantValidation, validate, grantConsent);
router.post('/consent/revoke', protect, revokeValidation, validate, revokeConsent);
router.get('/consent', protect, getConsents);
router.get('/consent/:consentId', protect, getConsent);

module.exports = router;
