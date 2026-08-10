/**
 * ============================================================
 * FILE: mockStore.js
 * MODULE: Utility
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * THE central in-memory database for MediVault.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - All in-memory store collections.
 *
 * EXPORTS:
 * - All store arrays — [Exported component]
 * - otpStore — [Exported component]
 * - tokenBlacklist — [Exported component]
 * - and CRUD helpers. — [Exported component]
 *
 * DEPENDENCIES:
 * - uuid
 * - bcryptjs
 *
 * NOTE FOR DATABASE MIGRATION:
 * Replace mockStore arrays with actual database collections/tables. Update synchronous array methods (find, push) to async ORM/ODM queries (e.g. Model.findOne(), Model.create()).
 * ============================================================
 */
'use strict';

const { v4: uuidv4 } = require('uuid');

/* ============================================================
 *  STORE COLLECTIONS
 * ============================================================ */

/** All registered patients */
const patients = [];

const bcrypt = require('bcryptjs');

/** All registered doctors */
const doctors = [
  {
    id: 'mock-doctor-001',
    email: 'doctor@medivault.com',
    password: bcrypt.hashSync('Doctor@123', 12),
    role: 'doctor',
    isVerified: true,
    isApproved: true,
    isActive: true,
    profile: {
      firstName: 'Mock',
      lastName: 'Doctor',
      dateOfBirth: '1980-01-01',
      gender: 'Other',
      phone: '9876543211',
      profilePhoto: '',
      bio: 'Pre-approved mock doctor for testing.'
    },
    professional: {
      registrationNumber: 'MCI12345',
      specialization: 'General Medicine',
      qualification: ['MBBS', 'MD'],
      experience: 10,
      consultationFee: 500,
      hospital: 'MediVault General',
      clinicAddress: '123 Health Ave',
      city: 'Metropolis',
      state: 'State'
    },
    availability: [
      {
        day: 'Monday',
        slots: [ { startTime: '09:00', endTime: '17:00' } ]
      }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

/** All appointments between patients and doctors */
const appointments = [];

/** Consultation records created by doctors during/after appointments */
const consultations = [];

/** Digital prescriptions issued by doctors */
const prescriptions = [];

/** Lab test requests raised by doctors */
const labRequests = [];

/** Diagnostic test requests raised by doctors */
const diagnosticRequests = [];

/** Uploaded lab reports (linked to labRequests) */
const labReports = [];

/** Uploaded diagnostic reports (linked to diagnosticRequests) */
const diagnosticReports = [];

/** In-app notifications for patients and doctors */
const notifications = [];

/** Patient-granted data-sharing consent records */
const consentRecords = [];

/**
 * OTP storage — short-lived key-value store.
 * Key  : email (string)
 * Value: { otp: string, expiresAt: Date }
 */
const otpStore = new Map();

/**
 * Invalidated JWT tokens (logout / forced sign-out).
 * Stores the raw token string; checked on every authenticated request.
 */
const tokenBlacklist = new Set();

/* ============================================================
 *  HELPER FUNCTIONS
 *  All store mutations MUST go through these helpers.
 *  Route handlers must never mutate store arrays directly.
 * ============================================================ */

/**
 * Generate a new UUID v4 identifier.
 * @returns {string}
 */
const generateId = () => uuidv4();

/**
 * Find a single item in a store array by its `id` field.
 * @param {Array}  store - The store array to search.
 * @param {string} id    - The UUID to look for.
 * @returns {object|undefined}
 */
const findById = (store, id) => store.find((item) => item.id === id);

/**
 * Find a single item by its `email` field (case-insensitive).
 * @param {Array}  store - The store array to search.
 * @param {string} email
 * @returns {object|undefined}
 */
const findByEmail = (store, email) =>
  store.find((item) => item.email && item.email.toLowerCase() === email.toLowerCase());

/**
 * Append an item to a store array.
 * @param {Array}  store - The target store array.
 * @param {object} item  - The item to add (must include an `id` field).
 * @returns {object} The added item.
 */
const addToStore = (store, item) => {
  store.push(item);
  return item;
};

/**
 * Apply partial updates to an existing item in a store array.
 * @param {Array}  store   - The target store array.
 * @param {string} id      - ID of the item to update.
 * @param {object} updates - Key-value pairs to merge into the item.
 * @returns {object|null} The updated item, or null if not found.
 */
const updateInStore = (store, id, updates) => {
  const idx = store.findIndex((item) => item.id === id);
  if (idx === -1) return null;
  store[idx] = { ...store[idx], ...updates, id }; // prevent id override
  return store[idx];
};

/**
 * Remove an item from a store array by ID.
 * @param {Array}  store - The target store array.
 * @param {string} id    - ID of the item to remove.
 * @returns {boolean} True if an item was removed, false if not found.
 */
const removeFromStore = (store, id) => {
  const idx = store.findIndex((item) => item.id === id);
  if (idx === -1) return false;
  store.splice(idx, 1);
  return true;
};

/* ============================================================
 *  EXPORTS
 * ============================================================ */
module.exports = {
  // Collections
  patients,
  doctors,
  appointments,
  consultations,
  prescriptions,
  labRequests,
  diagnosticRequests,
  labReports,
  diagnosticReports,
  notifications,
  consentRecords,
  otpStore,
  tokenBlacklist,

  // Helpers
  generateId,
  findById,
  findByEmail,
  addToStore,
  updateInStore,
  removeFromStore,
};
