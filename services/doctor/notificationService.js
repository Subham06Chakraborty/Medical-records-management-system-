/**
 * ============================================================
 * FILE: notificationService.js
 * MODULE: Doctor Module
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Business logic layer for doctor notifications.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - mockStore.notifications
 *
 * EXPORTS:
 * - All of the above functions. — [Exported component]
 *
 * DEPENDENCIES:
 * - ../../utils/mockStore
 * - ../../config/constants
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const { notifications, updateInStore } = require('../../utils/mockStore');
const { ROLES } = require('../../config/constants');

const getNotifications = (doctorId, query = {}) => {
  let filtered = notifications.filter(
    (n) => n.recipientId === doctorId && n.recipientRole === ROLES.DOCTOR
  );

  // Apply filters
  if (query.isRead !== undefined) {
    const isReadBool = query.isRead === 'true' || query.isRead === true;
    filtered = filtered.filter((n) => n.isRead === isReadBool);
  }

  if (query.type) {
    filtered = filtered.filter((n) => n.type === query.type);
  }

  // Sort newest first
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Pagination
  const limit = parseInt(query.limit, 10) || 20;
  const offset = parseInt(query.offset, 10) || 0;
  
  return filtered.slice(offset, offset + limit);
};

const getUnreadCount = (doctorId) => {
  return notifications.filter(
    (n) => n.recipientId === doctorId && n.recipientRole === ROLES.DOCTOR && !n.isRead
  ).length;
};

const markAsRead = (doctorId, id) => {
  const notification = notifications.find(
    (n) => n.id === id && n.recipientId === doctorId && n.recipientRole === ROLES.DOCTOR
  );

  if (!notification) {
    throw Object.assign(new Error('Notification not found.'), { statusCode: 404 });
  }

  return updateInStore(notifications, id, { isRead: true });
};

const markAllAsRead = (doctorId) => {
  const unread = notifications.filter(
    (n) => n.recipientId === doctorId && n.recipientRole === ROLES.DOCTOR && !n.isRead
  );

  unread.forEach((n) => {
    updateInStore(notifications, n.id, { isRead: true });
  });

  return unread.length;
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead
};
