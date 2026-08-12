/**
 * ============================================================
 * FILE: testRequestRoutes.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for doctor test requests.
 *
 * WHAT IS IMPLEMENTED:
 * - POST   /lab-requests                   — create lab request
 * - GET    /lab-requests                   — list lab requests
 * - GET    /lab-requests/:id               — single lab request
 * - PUT    /lab-requests/:id/cancel        — cancel lab request
 * - POST   /diagnostic-requests            — create diagnostic request
 * - GET    /diagnostic-requests            — list
 * - GET    /diagnostic-requests/:id        — single
 * - PUT    /diagnostic-requests/:id/cancel — cancel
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
 * - ../../controllers/doctor/testRequestController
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
  createLabRequest,
  getLabRequests,
  getLabRequest,
  cancelLabRequest,
  createDiagnosticRequest,
  getDiagnosticRequests,
  getDiagnosticRequest,
  cancelDiagnosticRequest
} = require('../../controllers/doctor/testRequestController');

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

const labValidation = [
  body('patientId').notEmpty().withMessage('patientId is required.'),
  body('tests').isArray({ min: 1 }).withMessage('tests must be a non-empty array.'),
  body('tests.*.testName').notEmpty().withMessage('Each test must have a testName.')
];

const diagValidation = [
  body('patientId').notEmpty().withMessage('patientId is required.'),
  body('tests').isArray({ min: 1 }).withMessage('tests must be a non-empty array.'),
  body('tests.*.testName').notEmpty().withMessage('Each test must have a testName.'),
  body('tests.*.modality').notEmpty().withMessage('Each diagnostic test must have a modality.')
];

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Doctor Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.DOCTOR)];

router.post('/lab-requests', protect, labValidation, validate, createLabRequest);
router.get('/lab-requests', protect, getLabRequests);
router.get('/lab-requests/:id', protect, getLabRequest);
router.put('/lab-requests/:id/cancel', protect, cancelLabRequest);

router.post('/diagnostic-requests', protect, diagValidation, validate, createDiagnosticRequest);
router.get('/diagnostic-requests', protect, getDiagnosticRequests);
router.get('/diagnostic-requests/:id', protect, getDiagnosticRequest);
router.put('/diagnostic-requests/:id/cancel', protect, cancelDiagnosticRequest);

module.exports = router;
