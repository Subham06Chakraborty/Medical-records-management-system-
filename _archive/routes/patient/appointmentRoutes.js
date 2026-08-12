/**
 * ============================================================
 * FILE: appointmentRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient appointments.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /doctors                        — List all approved doctors (public)
 * - GET    /doctors/:doctorId              — Get single doctor (public)
 * - POST   /appointments                   — Book appointment (protected)
 * - GET    /appointments                   — Get all appointments (protected)
 * - GET    /appointments/:appointmentId    — Get single appointment (protected)
 * - PUT    /appointments/:appointmentId/cancel — Cancel appointment (protected)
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
 * - ../../controllers/patient/appointmentController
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
  getDoctors,
  getDoctor,
  bookAppointment,
  getAppointments,
  getAppointment,
  cancelAppointment,
} = require('../../controllers/patient/appointmentController');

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
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const bookValidation = [
  body('doctorId').notEmpty().withMessage('Doctor ID is required.'),
  body('date')
    .notEmpty().withMessage('Date is required.')
    .isISO8601().withMessage('Date must be a valid ISO8601 date string (YYYY-MM-DD).'),
  body('timeSlot').isObject().withMessage('timeSlot must be an object.'),
  body('timeSlot.startTime')
    .matches(TIME_REGEX).withMessage('startTime must be in HH:MM (24-hour) format.'),
  body('timeSlot.endTime')
    .matches(TIME_REGEX).withMessage('endTime must be in HH:MM (24-hour) format.'),
  body('reason')
    .notEmpty().withMessage('Reason is required.')
    .isLength({ min: 10 }).withMessage('Reason must be at least 10 characters long.')
];

/* ============================================================
 *  PUBLIC ROUTES (No Auth Required)
 * ============================================================ */
router.get('/doctors', getDoctors);
router.get('/doctors/:doctorId', getDoctor);

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Patient Role)
 * ============================================================ */
router.use('/appointments', authenticate, authorizeRoles(ROLES.PATIENT));

router.post('/appointments', bookValidation, validate, bookAppointment);
router.get('/appointments', getAppointments);
router.get('/appointments/:appointmentId', getAppointment);
router.put('/appointments/:appointmentId/cancel', cancelAppointment);

module.exports = router;
