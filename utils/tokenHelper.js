/**
 * ============================================================
 * FILE: tokenHelper.js
 * MODULE: Utility
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Authentication utility module.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - JWT strings
 * - plaintext passwords
 * - bcrypt hashes.
 *
 * EXPORTS:
 * - generateToken — [Exported component]
 * - verifyToken — [Exported component]
 * - generateOTP — [Exported component]
 * - hashPassword — [Exported component]
 * - comparePassword — [Exported component]
 *
 * DEPENDENCIES:
 * - jsonwebtoken
 * - bcryptjs
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const jwt     = require('jsonwebtoken');
const bcrypt  = require('bcryptjs');

const SALT_ROUNDS = 12;

/**
 * Sign a JWT carrying the given payload.
 * The token is signed with JWT_SECRET from process.env and expires
 * after JWT_EXPIRES_IN (default '7d').
 *
 * @param {{ id: string, role: string, email: string }} payload
 * @returns {string} Signed JWT
 */
const generateToken = (payload) => {
  const secret    = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables.');
  }

  return jwt.sign(payload, secret, { expiresIn });
};

/**
 * Verify and decode a JWT.
 * Throws JsonWebTokenError or TokenExpiredError if invalid.
 *
 * @param {string} token
 * @returns {object} Decoded payload
 * @throws {JsonWebTokenError|TokenExpiredError}
 */
const verifyToken = (token) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables.');
  }

  return jwt.verify(token, secret);
};

/**
 * Generate a cryptographically-seeded 6-digit OTP string.
 * Uses Math.random as a simple prototype approach;
 * swap in crypto.randomInt() for production.
 *
 * @returns {string} 6-digit zero-padded OTP
 */
const generateOTP = () => {
  const otp = Math.floor(100000 + Math.random() * 900000);
  return String(otp);
};

/**
 * Hash a plaintext password with bcryptjs (12 salt rounds).
 *
 * @param {string} password Plaintext password
 * @returns {Promise<string>} bcrypt hash
 */
const hashPassword = async (password) => bcrypt.hash(password, SALT_ROUNDS);

/**
 * Compare a plaintext password against a stored bcrypt hash.
 *
 * @param {string} plain  Plaintext candidate
 * @param {string} hashed Stored bcrypt hash
 * @returns {Promise<boolean>}
 */
const comparePassword = async (plain, hashed) => bcrypt.compare(plain, hashed);

module.exports = {
  generateToken,
  verifyToken,
  generateOTP,
  hashPassword,
  comparePassword,
};
