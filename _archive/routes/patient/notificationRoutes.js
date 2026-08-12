/**
 * ============================================================
 * FILE: notificationRoutes.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express Router for patient notifications.
 *
 * WHAT IS IMPLEMENTED:
 * - GET    /notifications              — all notifications
 * - GET    /notifications/unread-count — count of unread
 * - PUT    /notifications/:id/read     — mark single read
 * - PUT    /notifications/read-all     — mark all read
 *
 * DATA OPERATED ON:
 * - req.query
 * - req.params.
 *
 * EXPORTS:
 * - Express Router — Express Router (mounted at /api/v1/patient in app.js)
 *
 * DEPENDENCIES:
 * - express
 * - ../../controllers/patient/notificationController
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
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead
} = require('../../controllers/patient/notificationController');

const { authenticate, authorizeRoles } = require('../../middlewares/authMiddleware');
const { ROLES }                        = require('../../config/constants');

const router = Router();

/* ============================================================
 *  PROTECTED ROUTES (Require Auth + Patient Role)
 * ============================================================ */
const protect = [authenticate, authorizeRoles(ROLES.PATIENT)];

router.get('/notifications', protect, getNotifications);
router.get('/notifications/unread-count', protect, getUnreadCount);
router.put('/notifications/read-all', protect, markAllAsRead);
router.put('/notifications/:id/read', protect, markAsRead);

module.exports = router;
