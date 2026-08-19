/**
 * ============================================================
 * validator.js — Strict Schema Validation
 * ============================================================
 * Validates inputs against strict type, length, and format schemas.
 * Returns early with detailed errors instead of sanitizing invalid input.
 * ============================================================
 */

export class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

/**
 * Validates data against a given schema.
 * @param {Object} data - The payload to validate
 * @param {Object} schema - The strict schema definition
 * @throws {ValidationError} Throws if validation fails
 */
export function validateSchema(data, schema) {
  if (!data || typeof data !== 'object') {
    throw new ValidationError('Invalid payload format. Expected an object.', 'root');
  }

  for (const [key, rules] of Object.entries(schema)) {
    const value = data[key];

    // 1. Required check
    if (rules.required && (value === undefined || value === null || value === '')) {
      throw new ValidationError(`Field '${key}' is required.`, key);
    }

    // Skip further checks if optional and not provided
    if (!rules.required && (value === undefined || value === null || value === '')) {
      continue;
    }

    // 2. Type check
    if (rules.type) {
      if (typeof value !== rules.type) {
        throw new ValidationError(`Field '${key}' must be of type ${rules.type}.`, key);
      }
    }

    // 3. Length checks (Strings)
    if (typeof value === 'string') {
      if (rules.minLength && value.length < rules.minLength) {
        throw new ValidationError(`Field '${key}' must be at least ${rules.minLength} characters.`, key);
      }
      if (rules.maxLength && value.length > rules.maxLength) {
        throw new ValidationError(`Field '${key}' must not exceed ${rules.maxLength} characters.`, key);
      }
      
      // 4. Regex Format checks
      if (rules.pattern && !rules.pattern.test(value)) {
        throw new ValidationError(`Field '${key}' format is invalid.`, key);
      }
    }

    // 5. Enum checks
    if (rules.enum && !rules.enum.includes(value)) {
      throw new ValidationError(`Field '${key}' must be one of: ${rules.enum.join(', ')}.`, key);
    }
  }

  return true; // Validation passed
}

// Common reusable patterns
export const Patterns = {
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/, // Min 8, 1 uppercase, 1 lowercase, 1 number
  PHONE: /^\+?[0-9\s\-]{10,15}$/,
  NAME: /^[a-zA-Z\s\-']{2,50}$/
};
