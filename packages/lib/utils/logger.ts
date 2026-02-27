/**
 * Logger - Structured logging utility
 */

export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  DEBUG = 'debug',
}

export interface LogEntry {
  level: LogLevel;
  message: string;
  data?: unknown;
  timestamp: string;
  source?: string;
  userId?: string;
  sessionId?: string;
}

export class Logger {
  private static instance: Logger;
  private logs: LogEntry[] = [];

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  /**
   * Logs an error message
   * @param message - Error message
   * @param data - Additional data
   * @param source - Source of the log
   */
  static error(message: string, data?: unknown, source?: string): void {
    Logger.getInstance().log(LogLevel.ERROR, message, data, source);
  }

  /**
   * Logs a warning message
   * @param message - Warning message
   * @param data - Additional data
   * @param source - Source of the log
   */
  static warn(message: string, data?: unknown, source?: string): void {
    Logger.getInstance().log(LogLevel.WARN, message, data, source);
  }

  /**
   * Logs an info message
   * @param message - Info message
   * @param data - Additional data
   * @param source - Source of the log
   */
  static info(message: string, data?: unknown, source?: string): void {
    Logger.getInstance().log(LogLevel.INFO, message, data, source);
  }

  /**
   * Logs a debug message (only in development)
   * @param message - Debug message
   * @param data - Additional data
   * @param source - Source of the log
   */
  static debug(message: string, data?: unknown, source?: string): void {
    if (process.env.NODE_ENV === 'development') {
      Logger.getInstance().log(LogLevel.DEBUG, message, data, source);
    }
  }

  private log(level: LogLevel, message: string, data?: unknown, source?: string): void {
    const entry: LogEntry = {
      level,
      message,
      data,
      timestamp: new Date().toISOString(),
      source,
    };

    this.logs.push(entry);

    // Console output
    const consoleMethod = level === LogLevel.ERROR ? console.error :
                         level === LogLevel.WARN ? console.warn :
                         console.log;

    consoleMethod(`[${entry.timestamp}] ${level.toUpperCase()}: ${message}`, data || '');

    // In production, send to external logging service
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService(entry);
    }
  }

  private sendToExternalService(entry: LogEntry): void {
    // Integration with external logging service (e.g., Sentry, LogRocket)
    // Implementation depends on chosen service
  }

  /**
   * Gets recent logs
   * @param limit - Number of recent logs to return
   * @returns Array of log entries
   */
  static getRecentLogs(limit: number = 100): LogEntry[] {
    return Logger.getInstance().logs.slice(-limit);
  }
}