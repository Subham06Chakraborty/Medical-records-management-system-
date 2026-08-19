/**
 * ============================================================
 * rateLimiter.js — Client-Side Rate Limiting
 * ============================================================
 * Enforces rate limits with exponential backoff using localStorage.
 * Useful for preventing accidental UI spam on Auth and API routes.
 * ============================================================
 */

export class RateLimitExceededError extends Error {
  constructor(message, retryAfterMs) {
    super(message);
    this.name = "RateLimitExceededError";
    this.retryAfterMs = retryAfterMs;
  }
}

class RateLimiter {
  constructor(actionName, maxAttempts, windowMs, backoffMultiplier = 2) {
    this.actionName = actionName;
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
    this.backoffMultiplier = backoffMultiplier;
    this.storageKey = `rl_${actionName}`;
  }

  _getState() {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return { attempts: 0, firstAttemptAt: Date.now(), blockUntil: 0, currentBackoff: this.windowMs };
    try {
      return JSON.parse(raw);
    } catch {
      return { attempts: 0, firstAttemptAt: Date.now(), blockUntil: 0, currentBackoff: this.windowMs };
    }
  }

  _saveState(state) {
    localStorage.setItem(this.storageKey, JSON.stringify(state));
  }

  /**
   * Checks if the action is currently allowed. Throws if blocked.
   */
  check() {
    const state = this._getState();
    const now = Date.now();

    // Reset if block expired
    if (state.blockUntil > 0 && now >= state.blockUntil) {
      state.attempts = 0;
      state.blockUntil = 0;
      state.firstAttemptAt = now;
      this._saveState(state);
      return;
    }

    // Throw if currently blocked
    if (state.blockUntil > now) {
      throw new RateLimitExceededError(
        `Too many attempts. Please try again later.`,
        state.blockUntil - now
      );
    }

    // Reset attempts if the normal window has passed
    if (now - state.firstAttemptAt > this.windowMs && state.blockUntil === 0) {
      state.attempts = 0;
      state.firstAttemptAt = now;
      state.currentBackoff = this.windowMs;
      this._saveState(state);
    }
  }

  /**
   * Registers an attempt. Call this right before performing the action.
   */
  increment() {
    this.check(); // Ensure we aren't blocked before incrementing
    const state = this._getState();
    state.attempts += 1;

    if (state.attempts >= this.maxAttempts) {
      // Exponential backoff
      state.currentBackoff = state.currentBackoff * this.backoffMultiplier;
      state.blockUntil = Date.now() + state.currentBackoff;
    }

    this._saveState(state);
  }

  /**
   * Resets the limiter for this action (e.g. upon successful login)
   */
  reset() {
    localStorage.removeItem(this.storageKey);
  }
}

// Pre-configured limiters
export const authLimiter = new RateLimiter('auth', 5, 5 * 60 * 1000, 2); // 5 attempts per 5 mins, doubles backoff
export const apiLimiter = new RateLimiter('api_write', 10, 60 * 1000, 1.5); // 10 attempts per minute
