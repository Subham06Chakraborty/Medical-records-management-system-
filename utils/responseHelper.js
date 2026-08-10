/**
 * ============================================================
 * FILE: responseHelper.js
 * MODULE: Utility
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP response factory utility.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - Express Response objects + arbitrary payloads.
 *
 * EXPORTS:
 * - sendSuccess — [Exported component]
 * - sendError — [Exported component]
 * - sendUnauthorized — [Exported component]
 * - sendForbidden — [Exported component]
 * - sendNotFound — [Exported component]
 *
 * DEPENDENCIES:
 * - None
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

/**
 * Send a success response.
 * Shape: { success: true, message, data }
 *
 * @param {import('express').Response} res
 * @param {string} message     Human-readable success message.
 * @param {*}      [data={}]   Payload to include in the `data` field.
 * @param {number} [statusCode=200] HTTP status code.
 */
const sendSuccess = (res, message, data = {}, statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

/**
 * Send an error response.
 * Shape: { success: false, message, errors }
 *
 * @param {import('express').Response} res
 * @param {string}   message        Human-readable error summary.
 * @param {Array}    [errors=[]]    Array of field-level or detail error objects.
 * @param {number}   [statusCode=400] HTTP status code.
 */
const sendError = (res, message, errors = [], statusCode = 400) =>
  res.status(statusCode).json({ success: false, message, errors });

/**
 * Send a 401 Unauthorized response.
 *
 * @param {import('express').Response} res
 * @param {string} [message='Unauthorized']
 */
const sendUnauthorized = (res, message = 'Unauthorized') =>
  res.status(401).json({ success: false, message, errors: [] });

/**
 * Send a 403 Forbidden response.
 *
 * @param {import('express').Response} res
 * @param {string} [message='Access denied']
 */
const sendForbidden = (res, message = 'Access denied') =>
  res.status(403).json({ success: false, message, errors: [] });

/**
 * Send a 404 Not Found response.
 *
 * @param {import('express').Response} res
 * @param {string} [message='Resource not found']
 */
const sendNotFound = (res, message = 'Resource not found') =>
  res.status(404).json({ success: false, message, errors: [] });

module.exports = {
  sendSuccess,
  sendError,
  sendUnauthorized,
  sendForbidden,
  sendNotFound,
};
