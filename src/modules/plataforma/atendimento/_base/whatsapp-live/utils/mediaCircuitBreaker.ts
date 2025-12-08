/**
 * Circuit Breaker para URLs problemáticas
 * Evita tentativas infinitas de descriptografia em URLs que falham consistentemente
 */

import { debug } from '@/core/modules/debug-control';

interface FailureRecord {
  count: number;
  lastFailure: number;
  blacklistedUntil?: number;
}

class MediaCircuitBreaker {
  private failures = new Map<string, FailureRecord>();
  private readonly maxFailures = 3;
  private readonly blacklistDuration = 5 * 60 * 1000; // 5 minutos
  private readonly cleanupInterval = 10 * 60 * 1000; // 10 minutos

  constructor() {
    // Cleanup automático de entradas antigas
    setInterval(() => this.cleanup(), this.cleanupInterval);
  }

  /**
   * Verificar se uma URL está temporariamente bloqueada
   */
  isBlacklisted(url: string): boolean {
    const record = this.failures.get(url);
    if (!record?.blacklistedUntil) return false;
    
    if (Date.now() > record.blacklistedUntil) {
      // Blacklist expirou, resetar
      this.failures.delete(url);
      return false;
    }
    
    return true;
  }

  /**
   * Registrar falha para uma URL
   */
  recordFailure(url: string): void {
    const existing = this.failures.get(url) || { count: 0, lastFailure: 0 };
    existing.count++;
    existing.lastFailure = Date.now();
    
    // Se excedeu limite, blacklistar temporariamente
    if (existing.count >= this.maxFailures) {
      existing.blacklistedUntil = Date.now() + this.blacklistDuration;
      debug.media('🚫 URL blacklisted por falhas', { url, count: existing.count });
    }
    
    this.failures.set(url, existing);
  }

  /**
   * Registrar sucesso (limpa falhas)
   */
  recordSuccess(url: string): void {
    this.failures.delete(url);
  }

  /**
   * Obter estatísticas
   */
  getStats(): { total: number; blacklisted: number; failures: number } {
    const now = Date.now();
    let blacklisted = 0;
    let failures = 0;
    
    for (const [, record] of this.failures) {
      if (record.blacklistedUntil && now < record.blacklistedUntil) {
        blacklisted++;
      } else {
        failures++;
      }
    }
    
    return { total: this.failures.size, blacklisted, failures };
  }

  /**
   * Limpeza de entradas antigas
   */
  private cleanup(): void {
    const now = Date.now();
    const cutoff = now - (24 * 60 * 60 * 1000); // 24 horas atrás
    
    let removed = 0;
    for (const [url, entry] of this.failures.entries()) {
      if (entry.lastFailure < cutoff) {
        this.failures.delete(url);
        removed++;
      }
    }
    
    if (removed > 0) {
      debug.media('🧹 Circuit breaker cleanup', { 
        removed, 
        remaining: this.failures.size,
        cutoffTime: new Date(cutoff).toISOString()
      });
    }
  }
}

export const mediaCircuitBreaker = new MediaCircuitBreaker();