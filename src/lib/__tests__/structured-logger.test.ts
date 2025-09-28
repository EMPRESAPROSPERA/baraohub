import { describe, it, expect, beforeEach } from 'vitest';
import { StructuredLogger, LogLevel } from '../observability/structured-logger';

describe('StructuredLogger', () => {
  let logger: StructuredLogger;

  beforeEach(() => {
    logger = StructuredLogger.getInstance();
    logger.clearLogs();
  });

  describe('logging methods', () => {
    it('should log error messages', () => {
      StructuredLogger.error('Test error', { code: 500 }, 'test-component');
      
      const logs = logger.getRecentLogs(1);
      expect(logs).toHaveLength(1);
      expect(logs[0].level).toBe(LogLevel.ERROR);
      expect(logs[0].message).toBe('Test error');
      expect(logs[0].data).toEqual({ code: 500 });
      expect(logs[0].source).toBe('test-component');
    });

    it('should log warn messages', () => {
      StructuredLogger.warn('Test warning');
      
      const logs = logger.getRecentLogs(1);
      expect(logs[0].level).toBe(LogLevel.WARN);
      expect(logs[0].message).toBe('Test warning');
    });

    it('should log info messages', () => {
      StructuredLogger.info('Test info');
      
      const logs = logger.getRecentLogs(1);
      expect(logs[0].level).toBe(LogLevel.INFO);
      expect(logs[0].message).toBe('Test info');
    });
  });

  describe('user context', () => {
    it('should set and include user context in logs', () => {
      StructuredLogger.setUserContext('user123', 'session456');
      StructuredLogger.info('Test with context');
      
      const logs = logger.getRecentLogs(1);
      expect(logs[0].userId).toBe('user123');
      expect(logs[0].sessionId).toBe('session456');
    });
  });

  describe('log management', () => {
    it('should maintain log history', () => {
      StructuredLogger.info('Log 1');
      StructuredLogger.info('Log 2');
      StructuredLogger.info('Log 3');
      
      const logs = logger.getRecentLogs();
      expect(logs).toHaveLength(3);
      expect(logs[0].message).toBe('Log 1');
      expect(logs[2].message).toBe('Log 3');
    });

    it('should clear logs when requested', () => {
      StructuredLogger.info('Test log');
      expect(logger.getRecentLogs()).toHaveLength(1);
      
      logger.clearLogs();
      expect(logger.getRecentLogs()).toHaveLength(0);
    });

    it('should limit returned logs', () => {
      for (let i = 0; i < 10; i++) {
        StructuredLogger.info(`Log ${i}`);
      }
      
      const logs = logger.getRecentLogs(5);
      expect(logs).toHaveLength(5);
      expect(logs[0].message).toBe('Log 5'); // Should be the last 5
    });
  });

  describe('trace IDs', () => {
    it('should generate unique trace IDs', () => {
      StructuredLogger.info('Log 1');
      StructuredLogger.info('Log 2');
      
      const logs = logger.getRecentLogs(2);
      expect(logs[0].traceId).toBeDefined();
      expect(logs[1].traceId).toBeDefined();
      expect(logs[0].traceId).not.toBe(logs[1].traceId);
    });
  });
});