/**
 * ============================================================
 * FILE: server.js
 * MODULE: Core System
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * HTTP server entry point.
 *
 * WHAT IS IMPLEMENTED:
 * - dotenv loading, Express app import, server.listen().
 *
 * DATA OPERATED ON:
 * - process.env.PORT
 *
 * EXPORTS:
 * - None
 *
 * DEPENDENCIES:
 * - dotenv
 * - http
 * - ./app
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

require('dotenv').config();

const http = require('http');
const app = require('./app');

const PORT = parseInt(process.env.PORT, 10) || 5000;

const server = http.createServer(app);

server.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║         🏥  MediVault Backend API — Phase 0           ║');
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log(`║  Server   : http://localhost:${PORT}                  ║`);
  console.log(`║  Health   : http://localhost:${PORT}/api/v1/health     ║`);
  console.log(`║  Env      : ${(process.env.NODE_ENV || 'development').padEnd(41)} ║`);
  console.log('╚══════════════════════════════════════════════════════╝');
  console.log('');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[MediVault] Port ${PORT} is already in use. Choose a different port.`);
  } else {
    console.error('[MediVault] Server error:', err);
  }
  process.exit(1);
});

module.exports = server;
