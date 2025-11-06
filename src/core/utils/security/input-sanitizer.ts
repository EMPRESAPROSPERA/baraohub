/**
 * Sanitização de input para prevenção de XSS
 */
export class InputSanitizer {
  /**
   * Remove tags HTML de uma string
   */
  static stripHtml(input: string): string {
    return input.replace(/<[^>]*>/g, '');
  }

  /**
   * Sanitiza input para uso seguro em HTML
   */
  static sanitizeForHtml(input: string): string {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  /**
   * Sanitiza URLs para prevenir javascript: e data: schemes
   */
  static sanitizeUrl(url: string): string {
    const cleaned = url.trim().toLowerCase();
    if (cleaned.startsWith('javascript:') || cleaned.startsWith('data:')) {
      return '#';
    }
    return url;
  }

  /**
   * Valida e sanitiza entrada de formulário
   */
  static sanitizeFormInput(input: string, maxLength: number = 1000): string {
    if (!input || typeof input !== 'string') return '';
    
    return this.stripHtml(input.trim().slice(0, maxLength));
  }

  /**
   * Rate limiting simples por IP/user
   */
  private static rateLimitMap = new Map<string, { count: number; lastReset: number }>();
  
  static checkRateLimit(identifier: string, maxRequests: number = 100, windowMs: number = 60000): boolean {
    const now = Date.now();
    const record = this.rateLimitMap.get(identifier);
    
    if (!record || now - record.lastReset > windowMs) {
      this.rateLimitMap.set(identifier, { count: 1, lastReset: now });
      return true;
    }
    
    if (record.count >= maxRequests) {
      return false;
    }
    
    record.count++;
    return true;
  }
}