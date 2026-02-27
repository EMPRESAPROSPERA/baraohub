import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

/**
 * Sistema de Health Checks para monitoramento de serviços
 */
export class HealthChecker {
  private static healthCache = new Map<string, {
    status: boolean;
    timestamp: number;
    ttl: number;
  }>();

  /**
   * Verificar saúde da Evolution API
   */
  static async checkEvolutionAPI(instanceName: string): Promise<boolean> {
    const cacheKey = `evolution-${instanceName}`;
    const cached = this.healthCache.get(cacheKey);
    
    // Verificar cache primeiro
    if (cached && (Date.now() - cached.timestamp) < cached.ttl) {
      return cached.status;
    }
    
    try {
      // Buscar configuração da instância
      const { data: instanceData } = await supabase
        .from(TABLES.WHATSAPP_INSTANCES)
        .select('instance_key')
        .eq('instance_name', instanceName)
        .eq('is_active', true)
        .maybeSingle();
      
      if (!instanceData) {
        this.cacheHealthStatus(cacheKey, false);
        return false;
      }
      
      // URL padrão da Evolution API (pode ser configurável no futuro)
      const apiUrl = 'https://api.chatprospero.com.br';
      
      // Fazer health check na Evolution API
      const healthUrl = `${apiUrl}/health`;
      const response = await fetch(healthUrl, {
        method: 'GET',
        headers: {
          'apikey': (instanceData as unknown).instance_key || ''
        },
        signal: AbortSignal.timeout(5000) // 5s timeout
      });
      
      const isHealthy = response.ok;
      this.cacheHealthStatus(cacheKey, isHealthy);
      return isHealthy;
      
    } catch (error) {
      console.warn('⚠️ Health check Evolution API falhou:', error);
      this.cacheHealthStatus(cacheKey, false);
      return false;
    }
  }

  /**
   * Verificar saúde do Supabase
   */
  static async checkSupabase(): Promise<boolean> {
    const cacheKey = 'supabase';
    const cached = this.healthCache.get(cacheKey);
    
    if (cached && (Date.now() - cached.timestamp) < cached.ttl) {
      return cached.status;
    }
    
    try {
      const { error } = await supabase
        .from(TABLES.WHATSAPP_INSTANCES)
        .select('id')
        .limit(1);
      
      const isHealthy = !error;
      this.cacheHealthStatus(cacheKey, isHealthy);
      return isHealthy;
      
    } catch (error) {
      console.warn('⚠️ Health check Supabase falhou:', error);
      this.cacheHealthStatus(cacheKey, false);
      return false;
    }
  }

  /**
   * Verificar saúde do IndexedDB
   */
  static async checkIndexedDB(): Promise<boolean> {
    const cacheKey = 'indexeddb';
    const cached = this.healthCache.get(cacheKey);
    
    if (cached && (Date.now() - cached.timestamp) < cached.ttl) {
      return cached.status;
    }
    
    try {
      // Verificar se IndexedDB está disponível
      if (!('indexedDB' in window)) {
        this.cacheHealthStatus(cacheKey, false);
        return false;
      }
      
      // Testar operação básica
      const testDB = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('health-test', 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onupgradeneeded = () => {
          request.result.createObjectStore('test');
        };
      });
      
      testDB.close();
      this.cacheHealthStatus(cacheKey, true);
      return true;
      
    } catch (error) {
      console.warn('⚠️ Health check IndexedDB falhou:', error);
      this.cacheHealthStatus(cacheKey, false);
      return false;
    }
  }

  /**
   * Verificar saúde de todos os serviços
   */
  static async checkAllServices(instanceName: string): Promise<{
    evolutionAPI: boolean;
    supabase: boolean;
    indexedDB: boolean;
    overall: boolean;
  }> {
    const [evolutionAPI, supabase, indexedDB] = await Promise.all([
      this.checkEvolutionAPI(instanceName),
      this.checkSupabase(),
      this.checkIndexedDB()
    ]);
    
    const overall = evolutionAPI || supabase || indexedDB; // Pelo menos um deve estar funcionando
    
    return {
      evolutionAPI,
      supabase,
      indexedDB,
      overall
    };
  }

  /**
   * Cachear status de saúde
   */
  private static cacheHealthStatus(key: string, status: boolean): void {
    this.healthCache.set(key, {
      status,
      timestamp: Date.now(),
      ttl: 30000 // 30 segundos
    });
  }

  /**
   * Limpar cache de health checks
   */
  static clearCache(): void {
    this.healthCache.clear();
  }

  /**
   * Obter status do cache
   */
  static getCacheStatus(): Record<string, unknown> {
    const status: Record<string, unknown> = {};
    
    for (const [key, value] of this.healthCache) {
      status[key] = {
        status: value.status,
        age: Date.now() - value.timestamp,
        ttl: value.ttl
      };
    }
    
    return status;
  }
}

/**
 * Sistema de métricas de performance
 */
export class PerformanceMonitor {
  private static metrics: Array<{
    operation: string;
    duration: number;
    success: boolean;
    timestamp: number;
    source?: string;
  }> = [];

  /**
   * Registrar métrica de performance
   */
  static recordMetric(
    operation: string, 
    duration: number, 
    success: boolean, 
    source?: string
  ): void {
    this.metrics.push({
      operation,
      duration,
      success,
      timestamp: Date.now(),
      source
    });
    
    // Manter apenas últimas 1000 métricas
    if (this.metrics.length > 1000) {
      this.metrics = this.metrics.slice(-1000);
    }
  }

  /**
   * Obter estatísticas de performance
   */
  static getStats(timeWindowMs: number = 300000): {
    totalOperations: number;
    successRate: number;
    averageDuration: number;
    slowestOperation: unknown;
    fastestOperation: unknown;
    bySource: Record<string, unknown>;
  } {
    const cutoff = Date.now() - timeWindowMs;
    const recentMetrics = this.metrics.filter(m => m.timestamp > cutoff);
    
    if (recentMetrics.length === 0) {
      return {
        totalOperations: 0,
        successRate: 0,
        averageDuration: 0,
        slowestOperation: null,
        fastestOperation: null,
        bySource: {}
      };
    }
    
    const successful = recentMetrics.filter(m => m.success);
    const durations = recentMetrics.map(m => m.duration);
    
    const bySource: Record<string, unknown> = {};
    for (const metric of recentMetrics) {
      const source = metric.source || 'unknown';
      if (!bySource[source]) {
        bySource[source] = { total: 0, successful: 0, totalDuration: 0 };
      }
      bySource[source].total++;
      if (metric.success) bySource[source].successful++;
      bySource[source].totalDuration += metric.duration;
    }
    
    // Calcular médias por fonte
    for (const source in bySource) {
      const data = bySource[source];
      data.successRate = (data.successful / data.total) * 100;
      data.averageDuration = data.totalDuration / data.total;
    }
    
    return {
      totalOperations: recentMetrics.length,
      successRate: (successful.length / recentMetrics.length) * 100,
      averageDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
      slowestOperation: recentMetrics.reduce((a, b) => a.duration > b.duration ? a : b),
      fastestOperation: recentMetrics.reduce((a, b) => a.duration < b.duration ? a : b),
      bySource
    };
  }

  /**
   * Limpar métricas antigas
   */
  static clearOldMetrics(olderThanMs: number = 3600000): void { // 1 hora
    const cutoff = Date.now() - olderThanMs;
    this.metrics = this.metrics.filter(m => m.timestamp > cutoff);
  }
}
