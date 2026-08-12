/**
 * ============================================================
 * FILE: profileRoutes.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for doctor profile and settings.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /profile                    — Return full profile
 * - PUT    /profile                    — Update personal info & bio
 * - PUT    /profile/professional       — Update professional details
 * - PUT    /profile/photo              — Upload profile photo
 * - PUT    /profile/availability       — Update availability schedule
 * - PUT    /settings/change-password   — Update password securely
 *
 * DATA OPERATED ON:
 * - req.body fields
 * - req.file; JWT in Authorization header.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/doctor in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - express-validator
 * - ../../controllers/doctor/profileController
 * - ../../middlewares/authMiddleware
 * - ../../config/multerConfig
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
  getProfile,
  updateProfile,
  updateProfessionalInfo,
  updatePhoto,
  updateAvailability,
  changePassword,
} = require('../../controllers/doctor/profileController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const upload                           = require('../../config/multerConfig');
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

const phoneRule = body('phone')
  .optional()
  .trim()
  .matches(/^[6-9]\d{9}$/).withMessage('Must be a valid 10-digit Indian mobile number.');

const currentPasswordRule = body('currentPassword')
  .notEmpty().withMessage('Current password is required.');

const newPasswordRule = body('newPassword')
  .notEmpty().withMessage('New password is required.')
  .isLength({ min: 8 }).withMessage('New password must be at least 8 characters.')
  .matches(/\d/).withMessage('New password must contain at least one number.');

// Time validation regex (HH:MM 24-hour format)
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const availabilityRule = body('availability')
  .isArray().withMessage('Availability must be an array.')
  .custom((availability) => {
    const validDays = new Set(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);

    for (const item of availability) {
      if (!item.day || !validDays.has(item.day)) {
        throw new Error(`Invalid day: ${item.day}. Must be a valid weekday string (e.g., 'Monday').`);
      }
      if (!Array.isArray(item.slots)) {
        throw new Error(`Slots for ${item.day} must be an array.`);
      }
      for (const slot of item.slots) {
        if (!TIME_REGEX.test(slot.startTime) || !TIME_REGEX.test(slot.endTime)) {
          throw new Error('Time format must be HH:MM (24-hour).');
        }
        if (slot.startTime >= slot.endTime) {
          throw new Error(`startTime (${slot.startTime}) must be before endTime (${slot.endTime}).`);
        }
      }
    }
    return true;
  });

/* ============================================================
 *  ROUTES
 *  All routes below are protected: require valid JWT + doctor role.
 * ============================================================ */
router.use(authenticate, authorizeRoles(ROLES.DOCTOR));

/**
 * GET /api/v1/doctor/profile
 */
router.get('/profile', getProfile);

/**
 * PUT /api/v1/doctor/profile
 * Updates basic personal info & bio.
 */
router.put(
  '/profile',
  [phoneRule],
  validate,
  updateProfile
);

/**
 * PUT /api/v1/doctor/profile/professional
 * Updates professional info.
 */
router.put(
  '/profile/professional',
  // basic validations could go here
  updateProfessionalInfo
);

/**
 * PUT /api/v1/doctor/profile/photo
 * Uploads a profile photo using Multer.
 */
router.put('/profile/photo', upload.single('photo'), updatePhoto);

/**
 * PUT /api/v1/doctor/profile/availability
 * Updates availability schedule.
 */
router.put(
  '/profile/availability',
  [availabilityRule],
  validate,
  updateAvailability
);

/**
 * PUT /api/v1/doctor/settings/change-password
 */
router.put(
  '/settings/change-password',
  [currentPasswordRule, newPasswordRule],
  validate,
  changePassword
);

module.exports = router;
