/**
 * Structured Logger with Levels
 * Production-ready logging system
 */
export enum LogLevel {
  ERROR = 'ERROR',
  WARN = 'WARN', 
  INFO = 'INFO',
  DEBUG = 'DEBUG'
}

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  data?: unknown;
  source?: string;
  userId?: string;
  sessionId?: string;
  traceId?: string;
}

export class StructuredLogger {
  private static instance: StructuredLogger;
  private logs: LogEntry[] = [];
  private maxLogs = 1000;

  static getInstance(): StructuredLogger {
    if (!StructuredLogger.instance) {
      StructuredLogger.instance = new StructuredLogger();
    }
    return StructuredLogger.instance;
  }

  /**
   * Log error with context
   */
  static error(message: string, data?: unknown, source?: string): void {
    StructuredLogger.getInstance().log(LogLevel.ERROR, message, data, source);
  }

  /**
   * Log warning
   */
  static warn(message: string, data?: unknown, source?: string): void {
    StructuredLogger.getInstance().log(LogLevel.WARN, message, data, source);
  }

  /**
   * Log info
   */
  static info(message: string, data?: unknown, source?: string): void {
    StructuredLogger.getInstance().log(LogLevel.INFO, message, data, source);
  }

  /**
   * Log debug (development only)
   */
  static debug(message: string, data?: unknown, source?: string): void {
    if (process.env.NODE_ENV === 'development') {
      StructuredLogger.getInstance().log(LogLevel.DEBUG, message, data, source);
    }
  }

  /**
   * Set user context for logs
   */
  static setUserContext(userId: string, sessionId?: string): void {
    const instance = StructuredLogger.getInstance();
    instance.userId = userId;
    instance.sessionId = sessionId;
  }

  private userId?: string;
  private sessionId?: string;

  private log(level: LogLevel, message: string, data?: unknown, source?: string): void {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      data,
      source,
      userId: this.userId,
      sessionId: this.sessionId,
      traceId: this.generateTraceId(),
    };

    // Store in memory
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Console output with structured format
    const consoleMethod = level === LogLevel.ERROR ? console.error :
                         level === LogLevel.WARN ? console.warn :
                         level === LogLevel.DEBUG ? console.debug :
                         console.info;

    consoleMethod(`[${entry.timestamp}] ${level}: ${message}`, {
      data,
      source,
      userId: this.userId,
      sessionId: this.sessionId,
      traceId: entry.traceId,
    });

    // In production, send to external service
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService(entry);
    }
  }

  private generateTraceId(): string {
    return `trace_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private sendToExternalService(entry: LogEntry): void {
    // Integration with Sentry, LogRocket, DataDog, etc.
    // Implementation depends on chosen service
  }

  /**
   * Get recent logs for debugging
   */
  getRecentLogs(limit: number = 100): LogEntry[] {
    return this.logs.slice(-limit);
  }

  /**
   * Clear logs
   */
  clearLogs(): void {
    this.logs = [];
  }
}