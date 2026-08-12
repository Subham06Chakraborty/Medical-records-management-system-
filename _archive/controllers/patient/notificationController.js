/**
 * ============================================================
 * FILE: notificationController.js
 * MODULE: Patient Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP request/response handler for patient notifications.
 *
 * WHAT IS IMPLEMENTED:
 * - Controller functions delegating to notificationService.
 *
 * DATA OPERATED ON:
 * - req.query
 * - req.params
 * - req.user
 *
 * EXPORTS:
 * - getNotifications — [Exported component]
 * - getUnreadCount — [Exported component]
 * - markAsRead — [Exported component]
 * - markAllAsRead — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../services/patient/notificationService
 * - ../../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const notificationService = require('../../services/patient/notificationService');
const { sendSuccess, sendError } = require('../../utils/responseHelper');

const getNotifications = (req, res, next) => {
  try {
    const notifications = notificationService.getNotifications(req.user.id, req.query);
    return sendSuccess(res, 'Notifications retrieved.', { notifications });
  } catch (err) {
    return next(err);
  }
};

const getUnreadCount = (req, res, next) => {
  try {
    const count = notificationService.getUnreadCount(req.user.id);
    return sendSuccess(res, 'Unread count retrieved.', { count });
  } catch (err) {
    return next(err);
  }
};

const markAsRead = (req, res, next) => {
  try {
    const notification = notificationService.markAsRead(req.user.id, req.params.id);
    return sendSuccess(res, 'Notification marked as read.', { notification });
  } catch (err) {
    if (err.statusCode) return sendError(res, err.message, [], err.statusCode);
    return next(err);
  }
};

const markAllAsRead = (req, res, next) => {
  try {
    const count = notificationService.markAllAsRead(req.user.id);
    return sendSuccess(res, 'All notifications marked as read.', { updatedCount: count });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead
};
