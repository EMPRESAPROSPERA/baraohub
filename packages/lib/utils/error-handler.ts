/**
 * Error Handler - Centralized error handling and logging
 */

export enum ErrorType {
  VALIDATION = 'VALIDATION',
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  NOT_FOUND = 'NOT_FOUND',
  DATABASE = 'DATABASE',
  NETWORK = 'NETWORK',
  UNKNOWN = 'UNKNOWN',
}

export interface AppError {
  type: ErrorType;
  message: string;
  details?: unknown;
  stack?: string;
  timestamp: string;
  userId?: string;
}

export class ErrorHandler {
  /**
   * Creates a standardized error object
   * @param type - Error type
   * @param message - Error message
   * @param details - Additional error details
   * @returns AppError object
   */
  static createError(
    type: ErrorType,
    message: string,
    details?: unknown
  ): AppError {
    return {
      type,
      message,
      details,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Logs error to console and external service
   * @param error - Error to log
   */
  static logError(error: AppError): void {
    console.error('Application Error:', {
      type: error.type,
      message: error.message,
      timestamp: error.timestamp,
      details: error.details,
    });

    // In production, send to monitoring service (Sentry, LogRocket, etc.)
    if (process.env.NODE_ENV === 'production') {
      // External logging service integration here
    }
  }

  /**
   * Handles and formats errors for user display
   * @param error - Raw error
   * @returns User-friendly error message
   */
  static handleError(error: unknown): string {
    let appError: AppError;

    if (error.message?.includes('auth')) {
      appError = this.createError(
        ErrorType.AUTHENTICATION,
        'Authentication failed. Please login again.',
        error
      );
    } else if (error.message?.includes('permission')) {
      appError = this.createError(
        ErrorType.AUTHORIZATION,
        'You do not have permission to perform this action.',
        error
      );
    } else if (error.message?.includes('not found')) {
      appError = this.createError(
        ErrorType.NOT_FOUND,
        'The requested resource was not found.',
        error
      );
    } else if (error.message?.includes('validation')) {
      appError = this.createError(
        ErrorType.VALIDATION,
        'Invalid data provided. Please check your input.',
        error
      );
    } else {
      appError = this.createError(
        ErrorType.UNKNOWN,
        'An unexpected error occurred. Please try again.',
        error
      );
    }

    this.logError(appError);
    return appError.message;
  }
}