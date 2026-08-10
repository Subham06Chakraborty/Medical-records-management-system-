/**
 * ============================================================
 * FILE: constants.js
 * MODULE: Configuration
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Application-wide constant definitions.
 *
 * WHAT IS IMPLEMENTED:
 * - Frozen enumerations for roles, statuses,
 * - token expiry, OTP expiry, and notification event types.
 *
 * DATA OPERATED ON:
 * - N/A — pure constants
 * - no runtime data.
 *
 * EXPORTS:
 * - ROLES — [Exported component]
 * - TOKEN_EXPIRY — [Exported component]
 * - OTP_EXPIRY_MINUTES — [Exported component]
 *
 * DEPENDENCIES:
 * - None
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

/** User roles recognised by the MediVault platform */
const ROLES = Object.freeze({
  PATIENT: 'patient',
  DOCTOR:  'doctor',
  ADMIN:   'admin',
});

/** Default JWT token lifetime */
const TOKEN_EXPIRY = '7d';

/** How many minutes an OTP remains valid */
const OTP_EXPIRY_MINUTES = 10;

/** Lifecycle statuses for patient–doctor appointments */
const APPOINTMENT_STATUS = Object.freeze({
  PENDING:   'pending',
  CONFIRMED: 'confirmed',
  REJECTED:  'rejected',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

/** Lifecycle statuses for doctor consultation records */
const CONSULTATION_STATUS = Object.freeze({
  DRAFT:     'draft',
  FINALIZED: 'finalized',
});

/** Statuses for lab / diagnostic test requests */
const REQUEST_STATUS = Object.freeze({
  PENDING:   'pending',
  ASSIGNED:  'assigned',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

/** Statuses for uploaded lab and diagnostic reports */
const REPORT_STATUS = Object.freeze({
  PENDING:  'pending',
  UPLOADED: 'uploaded',
});

/** Statuses for patient-granted data-sharing consent records */
const CONSENT_STATUS = Object.freeze({
  ACTIVE:  'active',
  REVOKED: 'revoked',
});

/** Event types for the in-app notification system */
const NOTIFICATION_TYPES = Object.freeze({
  APPOINTMENT_BOOKED:    'appointment_booked',
  APPOINTMENT_CONFIRMED: 'appointment_confirmed',
  APPOINTMENT_REJECTED:  'appointment_rejected',
  PRESCRIPTION_CREATED:  'prescription_created',
  REPORT_UPLOADED:       'report_uploaded',
  CONSENT_GRANTED:       'consent_granted',
  CONSENT_REVOKED:       'consent_revoked',
});

module.exports = {
  ROLES,
  TOKEN_EXPIRY,
  OTP_EXPIRY_MINUTES,
  APPOINTMENT_STATUS,
  CONSULTATION_STATUS,
  REQUEST_STATUS,
  REPORT_STATUS,
  CONSENT_STATUS,
  NOTIFICATION_TYPES,
};
