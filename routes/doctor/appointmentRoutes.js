/**
 * ============================================================
 * FILE: appointmentRoutes.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for doctor appointments.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /appointments                              — List all doctor's appointments
 * - GET    /appointments/:appointmentId               — Single appointment details
 * - PUT    /appointments/:appointmentId/accept        — Accept appointment
 * - PUT    /appointments/:appointmentId/reject        — Reject appointment
 * - PUT    /appointments/:appointmentId/complete      — Complete appointment
 * - PUT    /appointments/:appointmentId/reschedule    — Reschedule appointment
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
 * - ../../controllers/doctor/appointmentController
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
  getAppointments,
  getAppointment,
  acceptAppointment,
  rejectAppointment,
  completeAppointment,
  rescheduleAppointment,
} = require('../../controllers/doctor/appointmentController');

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

const rejectValidation = [
  body('reason').notEmpty().withMessage('Rejection reason is required.')
];

const rescheduleValidation = [
  body('date')
    .notEmpty().withMessage('Date is required.')
    .isISO8601().withMessage('Date must be a valid ISO8601 date string (YYYY-MM-DD).'),
  body('timeSlot').isObject().withMessage('timeSlot must be an object.'),
  body('timeSlot.startTime')
    .matches(TIME_REGEX).withMessage('startTime must be in HH:MM (24-hour) format.'),
  body('timeSlot.endTime')
    .matches(TIME_REGEX).withMessage('endTime must be in HH:MM (24-hour) format.')
];

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Doctor Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.DOCTOR)];

router.get('/appointments', protect, getAppointments);
router.get('/appointments/:appointmentId', protect, getAppointment);
router.put('/appointments/:appointmentId/accept', protect, acceptAppointment);
router.put('/appointments/:appointmentId/reject', protect, rejectValidation, validate, rejectAppointment);
router.put('/appointments/:appointmentId/complete', protect, completeAppointment);
router.put('/appointments/:appointmentId/reschedule', protect, rescheduleValidation, validate, rescheduleAppointment);

module.exports = router;
