/**
 * ============================================================
 * logger.js — Centralized Error Handling & Reporting
 * ============================================================
 * Intercepts unhandled errors, masks stack traces from users,
 * and securely logs them to the Firestore "server_logs" collection
 * to prevent Information Leakage in production.
 * ============================================================
 */
import { db } from './firebase.js';
import { collection, addDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { toast } from './toast.js';

class Logger {
  constructor() {
    this.isProd = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
    this.initGlobalHandlers();
    this.overrideConsole();
  }

  async logToServer(level, message, stack, additionalContext = {}) {
    try {
      await addDoc(collection(db, 'server_logs'), {
        level,
        message,
        stack: stack || 'No stack trace',
        url: window.location.href,
        userAgent: navigator.userAgent,
        context: additionalContext,
        timestamp: serverTimestamp()
      });
    } catch (err) {
      // Fallback: If logger fails (e.g., Firebase down), we do nothing to prevent loops.
    }
  }

  initGlobalHandlers() {
    // Catch global unhandled errors
    window.onerror = (message, source, lineno, colno, error) => {
      this.logToServer('error', message, error?.stack, { source, lineno, colno });
      this.showGenericError();
      return this.isProd; // In prod, returning true prevents browser from printing to console
    };

    // Catch unhandled Promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      this.logToServer('error', reason?.message || 'Unhandled Rejection', reason?.stack);
      this.showGenericError();
      if (this.isProd) event.preventDefault(); // Prevent printing to console
    });
  }

  overrideConsole() {
    const originalConsoleError = console.error;
    console.error = (...args) => {
      const message = args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ');
      const errObj = args.find(a => a instanceof Error);
      this.logToServer('error', message, errObj?.stack);
      
      // Still show in console if not production
      if (!this.isProd) {
        originalConsoleError.apply(console, args);
      }
    };
  }

  showGenericError() {
    // Only show once per 5 seconds to avoid spamming toast
    if (this._lastToast && (Date.now() - this._lastToast < 5000)) return;
    this._lastToast = Date.now();
    toast.error('An unexpected error occurred.', 'Our team has been notified. Please try again later.');
  }

  // Use this for manual secure logging instead of console.error
  error(err, context = {}) {
    const msg = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : null;
    this.logToServer('error', msg, stack, context);
    if (!this.isProd) console.error('[Logger]', err);
  }

  warn(message, context = {}) {
    this.logToServer('warn', message, null, context);
    if (!this.isProd) console.warn('[Logger]', message);
  }
}

export const logger = new Logger();
