import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InputSanitizer } from '../security/input-sanitizer';

describe('InputSanitizer', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('stripHtml', () => {
    it('should remove HTML tags', () => {
      const input = '<script>alert("xss")</script>Hello <b>World</b>';
      const result = InputSanitizer.stripHtml(input);
      expect(result).toBe('alert("xss")Hello World');
    });

    it('should handle empty string', () => {
      expect(InputSanitizer.stripHtml('')).toBe('');
    });
  });

  describe('sanitizeForHtml', () => {
    it('should escape HTML entities', () => {
      const input = '<script>alert("xss")</script>';
      const result = InputSanitizer.sanitizeForHtml(input);
      expect(result).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;');
    });

    it('should escape special characters', () => {
      const input = '&<>"\'\/';
      const result = InputSanitizer.sanitizeForHtml(input);
      expect(result).toBe('&amp;&lt;&gt;&quot;&#x27;&#x2F;');
    });
  });

  describe('sanitizeUrl', () => {
    it('should block javascript: URLs', () => {
      const input = 'javascript:alert("xss")';
      const result = InputSanitizer.sanitizeUrl(input);
      expect(result).toBe('#');
    });

    it('should block data: URLs', () => {
      const input = 'data:text/html,<script>alert("xss")</script>';
      const result = InputSanitizer.sanitizeUrl(input);
      expect(result).toBe('#');
    });

    it('should allow safe URLs', () => {
      const input = 'https://example.com/path?param=value';
      const result = InputSanitizer.sanitizeUrl(input);
      expect(result).toBe(input);
    });
  });

  describe('sanitizeFormInput', () => {
    it('should strip HTML and trim input', () => {
      const input = '  <script>alert("xss")</script>Hello World  ';
      const result = InputSanitizer.sanitizeFormInput(input);
      expect(result).toBe('alert("xss")Hello World');
    });

    it('should respect max length', () => {
      const input = 'a'.repeat(2000);
      const result = InputSanitizer.sanitizeFormInput(input, 100);
      expect(result.length).toBe(100);
    });

    it('should handle null/undefined input', () => {
      expect(InputSanitizer.sanitizeFormInput(null as unknown as string)).toBe('');
      expect(InputSanitizer.sanitizeFormInput(undefined as unknown as string)).toBe('');
    });
  });

  describe('checkRateLimit', () => {
    it('should allow requests within limit', () => {
      const identifier = 'user123';
      expect(InputSanitizer.checkRateLimit(identifier, 5)).toBe(true);
      expect(InputSanitizer.checkRateLimit(identifier, 5)).toBe(true);
    });

    it('should block requests exceeding limit', () => {
      const identifier = 'user456';
      
      // Make 5 requests (should all pass)
      for (let i = 0; i < 5; i++) {
        expect(InputSanitizer.checkRateLimit(identifier, 5)).toBe(true);
      }
      
      // 6th request should be blocked
      expect(InputSanitizer.checkRateLimit(identifier, 5)).toBe(false);
    });
  });
});