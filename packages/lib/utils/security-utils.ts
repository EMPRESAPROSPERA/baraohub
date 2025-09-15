/**
 * Security Utilities - Input sanitization and validation
 */

import { z } from 'zod';

export class SecurityUtils {
  /**
   * Sanitizes HTML content to prevent XSS
   * @param input - Raw HTML string
   * @returns Sanitized string
   */
  static sanitizeHtml(input: string): string {
    return input
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  /**
   * Validates and sanitizes user input
   * @param input - User input string
   * @returns Sanitized string
   */
  static sanitizeInput(input: string): string {
    return input.trim().replace(/[<>]/g, '');
  }

  /**
   * Validates email format
   * @param email - Email string
   * @returns Boolean indicating validity
   */
  static isValidEmail(email: string): boolean {
    const emailSchema = z.string().email();
    return emailSchema.safeParse(email).success;
  }

  /**
   * Validates UUID format
   * @param uuid - UUID string
   * @returns Boolean indicating validity
   */
  static isValidUUID(uuid: string): boolean {
    const uuidSchema = z.string().uuid();
    return uuidSchema.safeParse(uuid).success;
  }

  /**
   * Validates password strength
   * @param password - Password string
   * @returns Object with validation result and message
   */
  static validatePassword(password: string): { valid: boolean; message: string } {
    if (password.length < 8) {
      return { valid: false, message: 'Password must be at least 8 characters long' };
    }
    
    if (!/(?=.*[a-z])/.test(password)) {
      return { valid: false, message: 'Password must contain at least one lowercase letter' };
    }
    
    if (!/(?=.*[A-Z])/.test(password)) {
      return { valid: false, message: 'Password must contain at least one uppercase letter' };
    }
    
    if (!/(?=.*\d)/.test(password)) {
      return { valid: false, message: 'Password must contain at least one number' };
    }
    
    return { valid: true, message: 'Password is strong' };
  }

  /**
   * Rate limiting check (simple in-memory implementation)
   * @param key - Unique identifier for rate limiting
   * @param maxAttempts - Maximum attempts allowed
   * @param windowMs - Time window in milliseconds
   * @returns Boolean indicating if request is allowed
   */
  static checkRateLimit(key: string, maxAttempts: number = 5, windowMs: number = 60000): boolean {
    const now = Date.now();
    const attempts = this.rateLimitStore.get(key) || [];
    
    // Clean old attempts
    const validAttempts = attempts.filter(time => now - time < windowMs);
    
    if (validAttempts.length >= maxAttempts) {
      return false;
    }
    
    validAttempts.push(now);
    this.rateLimitStore.set(key, validAttempts);
    
    return true;
  }

  private static rateLimitStore = new Map<string, number[]>();
}