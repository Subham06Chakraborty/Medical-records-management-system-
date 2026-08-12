/**
 * ============================================================
 * FILE: authMiddleware.js
 * MODULE: Middleware
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * JWT verification and RBAC middleware module.
 *
 * WHAT IS IMPLEMENTED:
 * - header, verifies it with tokenHelper, checks it is not on the
 * - tokenBlacklist, then attaches req.user = { id, email, role }.
 * - checks req.user.role is in the list of allowed roles.
 *
 * DATA OPERATED ON:
 * - HTTP Authorization header; tokenBlacklist Set.
 *
 * EXPORTS:
 * - authenticate — [Exported component]
 * - authorizeRoles — [Exported component]
 *
 * DEPENDENCIES:
 * - ../utils/tokenHelper
 * - ../utils/mockStore
 * - ../utils/responseHelper
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const { verifyToken }    = require('../utils/tokenHelper');
const { tokenBlacklist } = require('../utils/mockStore');
const { sendUnauthorized, sendForbidden } = require('../utils/responseHelper');

/**
 * Protect a route by requiring a valid JWT.
 * On success, attaches req.user = { id, email, role }.
 *
 * @type {import('express').RequestHandler}
 */
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendUnauthorized(res, 'No token provided. Please log in.');
    }

    const token = authHeader.slice(7); // strip 'Bearer '

    // Reject tokens that have been explicitly invalidated (logout)
    if (tokenBlacklist.has(token)) {
      return sendUnauthorized(res, 'Token has been invalidated. Please log in again.');
    }

    const decoded = verifyToken(token);

    // Attach standard user object — used by all downstream handlers
    req.user  = { id: decoded.id, email: decoded.email, role: decoded.role };
    req.token = token; // expose raw token (needed for logout blacklisting)

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendUnauthorized(res, 'Token has expired. Please log in again.');
    }
    return sendUnauthorized(res, 'Invalid token. Authentication failed.');
  }
};

/**
 * Role-based access control guard factory.
 *
 * Usage:
 *   router.get('/admin-only', authenticate, authorizeRoles('admin'), handler)
 *   router.get('/shared',     authenticate, authorizeRoles('patient', 'doctor'), handler)
 *
 * @param {...string} roles - Allowed role strings.
 * @returns {import('express').RequestHandler}
 */
const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return sendUnauthorized(res, 'Authentication required before role check.');
  }

  if (!roles.includes(req.user.role)) {
    return sendForbidden(
      res,
      `Access denied. Required role(s): [${roles.join(', ')}]. Your role: ${req.user.role}`
    );
  }

  return next();
};

module.exports = { authenticate, authorizeRoles };
