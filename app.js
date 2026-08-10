/**
 * ============================================================
 * FILE: app.js
 * MODULE: Core System
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Express app factory — the core of the HTTP application.
 *
 * WHAT IS IMPLEMENTED:
 * - Middleware stack (CORS, JSON parsing, Morgan logging),
 * - the /api/v1/health check endpoint, route group mount points
 * - (placeholders for Phases 1–15), and the global error handler.
 *
 * DATA OPERATED ON:
 * - HTTP requests and responses.
 *
 * EXPORTS:
 * - Configured Express app instance. — [Exported component]
 *
 * DEPENDENCIES:
 * - express
 * - cors
 * - morgan
 * - ./middlewares/errorHandler
 * - ./routes/patient/authRoutes
 * - ./routes/doctor/authRoutes
 * - ./routes/emergencyRoutes
 * - ./routes/patient/profileRoutes
 * - ./routes/patient/appointmentRoutes
 * - ./routes/patient/healthRecordRoutes
 * - ./routes/patient/prescriptionRoutes
 * - ./routes/patient/testRequestRoutes
 * - ./routes/patient/reportRoutes
 * - ./routes/patient/consentRoutes
 * - ./routes/patient/emergencyRoutes
 * - ./routes/patient/notificationRoutes
 * - ./routes/patient/dashboardRoutes
 * - ./routes/doctor/profileRoutes
 * - ./routes/doctor/appointmentRoutes
 * - ./routes/doctor/consultationRoutes
 * - ./routes/doctor/prescriptionRoutes
 * - ./routes/doctor/testRequestRoutes
 * - ./routes/doctor/patientRoutes
 * - ./routes/reportRoutes
 * - ./routes/doctor/notificationRoutes
 * - ./routes/doctor/dashboardRoutes
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const errorHandler = require('./middlewares/errorHandler');

const app = express();

/* ============================================================
 *  GLOBAL MIDDLEWARE
 * ============================================================ */

// CORS — allow all origins in development; tighten in production
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? (process.env.ALLOWED_ORIGINS || '').split(',').map((o) => o.trim())
    : '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// JSON and URL-encoded body parsing (10 MB limit for base64 / file payloads)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logger (skip in test env)
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}
app.use('/uploads', express.static('uploads'));

/* ============================================================
 *  HEALTH CHECK — Public
 * ============================================================ */
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'MediVault API is running',
    version: '1.0.0',
  });
});

/* ============================================================
 *  ROUTE GROUPS
 *  Each group will be wired up in its corresponding Phase.
 */
/* ============================================================
 *  ROUTE GROUPS
 *  Each group will be wired up in its corresponding Phase.
 * ============================================================ */

app.use('/api/v1/patient/auth', require('./routes/patient/authRoutes'));  // Phase 1
app.use('/api/v1/doctor/auth', require('./routes/doctor/authRoutes'));    // Phase 2
app.use('/api/v1/emergency', require('./routes/emergencyRoutes'));        // Phase 12

// Patient routes — Phase 1+
app.use('/api/v1/patient', require('./routes/patient/profileRoutes')); // Phase 3
app.use('/api/v1/patient', require('./routes/patient/appointmentRoutes')); // Phase 5
app.use('/api/v1/patient', require('./routes/patient/healthRecordRoutes')); // Phase 7
app.use('/api/v1/patient', require('./routes/patient/prescriptionRoutes')); // Phase 8
app.use('/api/v1/patient', require('./routes/patient/testRequestRoutes')); // Phase 9
app.use('/api/v1/patient', require('./routes/patient/reportRoutes')); // Phase 10
app.use('/api/v1/patient', require('./routes/patient/consentRoutes')); // Phase 11
app.use('/api/v1/patient', require('./routes/patient/emergencyRoutes')); // Phase 12
app.use('/api/v1/patient', require('./routes/patient/notificationRoutes')); // Phase 13
app.use('/api/v1/patient', require('./routes/patient/dashboardRoutes')); // Phase 14

// Doctor routes — Phase 2+
app.use('/api/v1/doctor/auth', require('./routes/doctor/authRoutes')); // Phase 2
app.use('/api/v1/doctor', require('./routes/doctor/profileRoutes')); // Phase 4
app.use('/api/v1/doctor', require('./routes/doctor/appointmentRoutes')); // Phase 6
app.use('/api/v1/doctor', require('./routes/doctor/consultationRoutes')); // Phase 7
app.use('/api/v1/doctor', require('./routes/doctor/prescriptionRoutes')); // Phase 8
app.use('/api/v1/doctor', require('./routes/doctor/testRequestRoutes')); // Phase 9
app.use('/api/v1/doctor', require('./routes/doctor/patientRoutes')); // Phase 10
app.use('/api/v1/reports', require('./routes/reportRoutes')); // Phase 10
app.use('/api/v1/doctor', require('./routes/doctor/notificationRoutes')); // Phase 13
app.use('/api/v1/doctor', require('./routes/doctor/dashboardRoutes')); // Phase 14

// Reports routes — wired in Phase 10
// app.use('/api/v1/reports', require('./routes/reportRoutes'));

// Emergency routes — wired in Phase 12
// app.use('/api/v1/emergency', require('./routes/emergencyRoutes'));

/* ============================================================
 *  404 HANDLER — for unmatched routes
 * ============================================================ */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    errors: [],
  });
});

/* ============================================================
 *  GLOBAL ERROR HANDLER (must be last)
 * ============================================================ */
app.use(errorHandler);

module.exports = app;
