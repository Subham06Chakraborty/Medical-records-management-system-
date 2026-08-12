/**
 * ============================================================
 * FILE: multerConfig.js
 * MODULE: Configuration
 * ============================================================
 *
 * WHAT THIS FILE IS:
 * Multer middleware configuration module.
 *
 * WHAT IS IMPLEMENTED:
 * - Core functionality
 *
 * DATA OPERATED ON:
 * - Incoming multipart/form-data requests.
 *
 * EXPORTS:
 * - Configured multer middleware instance (upload) — [Exported component]
 *
 * DEPENDENCIES:
 * - multer
 * - path
 * - fs
 *
 * NOTE FOR DATABASE MIGRATION:
 * No direct database interaction required here.
 * ============================================================
 */
'use strict';

const multer = require('multer');
const path   = require('path');
const fs     = require('fs');

// Resolve the upload directory; create it if it does not exist
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || './uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/* ---- Storage strategy ---------------------------------------- */
const storage = multer.diskStorage({
  /**
   * Store all uploads in UPLOAD_DIR.
   */
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },

  /**
   * Filename: <unix_timestamp>_<original_safe_name>
   * e.g.  1722611400000_blood_report.pdf
   */
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

/* ---- File type filter ---------------------------------------- */
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new multer.MulterError(
        'LIMIT_UNEXPECTED_FILE',
        `Only PDF, JPEG, and PNG files are allowed. Received: ${file.mimetype}`
      ),
      false
    );
  }
};

/* ---- Multer instance ----------------------------------------- */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
});

module.exports = upload;
