/**
 * ============================================================
 * FILE: profileRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient profile and settings.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /profile                        — Return full profile
 * - PUT    /profile                        — Update personal info
 * - PUT    /profile/medical-info           — Update medical metadata
 * - PUT    /profile/photo                  — Upload profile photo
 * - GET    /settings                       — Return settings info
 * - PUT    /settings/notifications         — Update notification preferences
 * - PUT    /settings/change-password       — Update password securely
 *
 * DATA OPERATED ON:
 * - req.body fields
 * - req.file; JWT in Authorization header.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - express-validator
 * - ../../controllers/patient/profileController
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
  updateMedicalInfo,
  updatePhoto,
  getSettings,
  updateNotificationPreferences,
  changePassword,
} = require('../../controllers/patient/profileController');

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
    return sendError(res, 'Validation failed. Please check the request body.', errors, 422);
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

const bloodGroupRule = body('bloodGroup')
  .optional()
  .trim()
  .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
  .withMessage('Blood group must be one of: A+, A-, B+, B-, AB+, AB-, O+, O-.');

const allergiesRule = body('allergies')
  .optional()
  .isArray().withMessage('Allergies must be an array of strings.')
  .custom((value) => {
    if (!value.every((v) => typeof v === 'string')) {
      throw new Error('Every allergy item must be a string.');
    }
    return true;
  });

const currentPasswordRule = body('currentPassword')
  .notEmpty().withMessage('Current password is required.');

const newPasswordRule = body('newPassword')
  .notEmpty().withMessage('New password is required.')
  .isLength({ min: 8 }).withMessage('New password must be at least 8 characters.')
  .matches(/\d/).withMessage('New password must contain at least one number.');

/* ============================================================
 *  ROUTES
 *  All routes below are protected: require valid JWT + patient role.
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

/**
 * GET /api/v1/patient/profile
 */
router.get('/profile', protect, getProfile);

/**
 * PUT /api/v1/patient/profile
 * Updates basic personal info & bio.
 */
router.put(
  '/profile',
  protect,
  [phoneRule],
  validate,
  updateProfile
);

/**
 * PUT /api/v1/patient/profile/medical-info
 * Updates medical metadata.
 */
router.put(
  '/profile/medical-info',
  protect,
  [bloodGroupRule, allergiesRule],
  validate,
  updateMedicalInfo
);

/**
 * PUT /api/v1/patient/profile/photo
 * Uploads a profile photo using Multer.
 */
router.put('/profile/photo', protect, upload.single('photo'), updatePhoto);

/**
 * GET /api/v1/patient/settings
 */
router.get('/settings', protect, getSettings);

/**
 * PUT /api/v1/patient/settings/notifications
 */
router.put('/settings/notifications', protect, updateNotificationPreferences);

/**
 * PUT /api/v1/patient/settings/change-password
 */
router.put(
  '/settings/change-password',
  protect,
  [currentPasswordRule, newPasswordRule],
  validate,
  changePassword
);

module.exports = router;
