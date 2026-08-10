/**
 * ============================================================
 * FILE: notificationHelper.js
 * MODULE: Utility
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Notification creation utility.
 *
 * WHAT IS IMPLEMENTED:
 * - message, metadata) — builds a notification object and
 * - appends it to the notifications store.
 *
 * DATA OPERATED ON:
 * - mockStore.notifications array.
 *
 * EXPORTS:
 * - createNotification — [Exported component]
 *
 * DEPENDENCIES:
 * - ./mockStore
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const { notifications, generateId } = require('./mockStore');

/**
 * Create and persist an in-app notification.
 *
 * @param {string} recipientId    ID of the user receiving the notification.
 * @param {string} recipientRole  Role of the recipient ('patient' | 'doctor' | 'admin').
 * @param {string} type           Notification type — use NOTIFICATION_TYPES constants.
 * @param {string} title          Short notification heading.
 * @param {string} message        Full notification body text.
 * @param {object} [metadata={}]  Optional extra data (e.g. appointmentId, prescriptionId).
 * @returns {object} The created notification object.
 */
const createNotification = (
  recipientId,
  recipientRole,
  type,
  title,
  message,
  metadata = {}
) => {
  const notification = {
    id: generateId(),
    recipientId,
    recipientRole,
    type,
    title,
    message,
    metadata,
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  notifications.push(notification);
  return notification;
};

module.exports = { createNotification };
