/**
 * ============================================================
 * FILE: requestLogger.js
 * MODULE: Middleware
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Custom HTTP request logging middleware.
 *
 * WHAT IS IMPLEMENTED:
 * - Intercepts each request, records start time,
 * - hooks into res.on('finish') to capture status code and elapsed
 * - time, then logs a formatted line to stdout.
 *
 * DATA OPERATED ON:
 * - req.method
 * - req.originalUrl
 * - res.statusCode
 * - 
 * - high-resolution timer via process.hrtime.bigint().
 *
 * EXPORTS:
 * - requestLogger (Express middleware function) — [Exported component]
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
 * Log each HTTP request with timing information.
 *
 * Output format:
 *   [MediVault] GET /api/v1/health 200 3ms
 *
 * @type {import('express').RequestHandler}
 */
const requestLogger = (req, res, next) => {
  const start = process.hrtime.bigint(); // nanoseconds

  res.on('finish', () => {
    const elapsedNs = process.hrtime.bigint() - start;
    const elapsedMs = Number(elapsedNs / 1_000_000n);

    const status     = res.statusCode;
    const method     = req.method.padEnd(7);
    const url        = req.originalUrl;
    const timeLabel  = `${elapsedMs}ms`;

    // Colour-code status for readability in development
    let statusLabel = String(status);
    if (process.stdout.isTTY) {
      if (status >= 500) statusLabel = `\x1b[31m${status}\x1b[0m`; // red
      else if (status >= 400) statusLabel = `\x1b[33m${status}\x1b[0m`; // yellow
      else if (status >= 300) statusLabel = `\x1b[36m${status}\x1b[0m`; // cyan
      else if (status >= 200) statusLabel = `\x1b[32m${status}\x1b[0m`; // green
    }

    console.log(`[MediVault] ${method} ${url} ${statusLabel} ${timeLabel}`);
  });

  return next();
};

module.exports = requestLogger;
