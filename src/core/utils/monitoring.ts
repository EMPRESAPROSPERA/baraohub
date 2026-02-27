/**
 * Sistema de Monitoramento e Health Checks
 * 
 * Fornece funcionalidades para:
 * - Health checks do sistema
 * - Monitoramento de performance
 * - Alertas automáticos
 * - Métricas de uso
 */

import { supabase } from '@/core/lib/supabase';
import { debug } from '@/core/modules/debug-control';

export interface SystemHealth {
  timestamp: string;
  database_status: string;
  active_users: number;
  total_conversations: number;
  active_integrations: number;
  system_alerts: number;
  disk_usage: string;
  version: string;
}

export interface PerformanceMetrics {
  pageLoadTime: number;
  apiResponseTime: number;
  errorRate: number;
  userSessions: number;
}

/**
 * Classe para monitoramento do sistema
 */
export class SystemMonitor {
  private static instance: SystemMonitor;
  private healthCheckInterval: NodeJS.Timeout | null = null;

  static getInstance(): SystemMonitor {
    if (!SystemMonitor.instance) {
      SystemMonitor.instance = new SystemMonitor();
    }
    return SystemMonitor.instance;
  }

  /**
   * Inicia o monitoramento automático
   */
  startMonitoring(): void {
    // Health check a cada 5 minutos
    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.performHealthCheck();
      } catch (error) {
        debug.monitoring('❌ Erro no health check:', { error });
        this.createAlert('Health Check Failed', 'Sistema de monitoramento falhou', 'error', 'high');
      }
    }, 5 * 60 * 1000);

    debug.monitoring('🔍 Sistema de monitoramento iniciado');
  }

  /**
   * Para o monitoramento automático
   */
  stopMonitoring(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
    debug.monitoring('🛑 Sistema de monitoramento parado');
  }

  /**
   * Executa um health check completo do sistema
   */
  async performHealthCheck(): Promise<SystemHealth> {
    try {
      const { data, error } = await supabase.rpc('get_system_health');
      
      if (error) {
        throw error;
      }

      const health = data as unknown as SystemHealth;
      
      // Verificar se há problemas críticos
      if (health.system_alerts > 10) {
        await this.createAlert(
          'Alto Número de Alertas',
          `Sistema tem ${health.system_alerts} alertas não lidos`,
          'warning',
          'medium'
        );
      }

      if (health.active_integrations === 0) {
        await this.createAlert(
          'Nenhuma Integração Ativa',
          'Sistema sem integrações WhatsApp ativas',
          'error',
          'high'
        );
      }

      debug.monitoring('✅ Health check concluído:', { 
        activeUsers: health.active_users,
        totalConversations: health.total_conversations,
        activeIntegrations: health.active_integrations,
        systemAlerts: health.system_alerts
      });
      return health;
    } catch (error) {
      debug.monitoring('❌ Erro no health check:', { error });
      throw error;
    }
  }

  /**
   * Cria backup das configurações críticas
   */
  async backupCriticalConfig(): Promise<unknown> {
    try {
      const { data, error } = await supabase.rpc('backup_critical_config');
      
      if (error) {
        throw error;
      }

      debug.monitoring('💾 Backup de configurações criado:', { backupId: (data as unknown)?.id });
      return data;
    } catch (error) {
      debug.monitoring('❌ Erro ao criar backup:', { error });
      throw error;
    }
  }

  /**
   * Coleta métricas de performance do cliente
   */
  collectPerformanceMetrics(): PerformanceMetrics {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    
    return {
      pageLoadTime: navigation.loadEventEnd - navigation.fetchStart,
      apiResponseTime: this.getAverageApiResponseTime(),
      errorRate: this.calculateErrorRate(),
      userSessions: this.getUserSessionCount()
    };
  }

  /**
   * Cria um alerta no sistema
   */
  private async createAlert(
    title: string, 
    message: string, 
    type: 'info' | 'warning' | 'error' | 'success' = 'info',
    priority: 'low' | 'medium' | 'high' | 'critical' = 'medium'
  ): Promise<void> {
    try {
      const { error } = await supabase.rpc('create_alert', {
        p_title: title,
        p_message: message,
        p_alert_type: type,
        p_priority: priority
      });

      if (error) {
        debug.monitoring('❌ Erro ao criar alerta:', { error, title, type, priority });
      }
    } catch (error) {
      debug.monitoring('❌ Erro ao criar alerta:', { error, title, type, priority });
    }
  }

  /**
   * Calcula tempo médio de resposta da API
   */
  private getAverageApiResponseTime(): number {
    const apiCalls = performance.getEntriesByType('measure').filter(
      entry => entry.name.includes('api-call')
    );
    
    if (apiCalls.length === 0) return 0;
    
    const totalTime = apiCalls.reduce((sum, entry) => sum + entry.duration, 0);
    return totalTime / apiCalls.length;
  }

  /**
   * Calcula taxa de erro baseada nos logs do console
   */
  private calculateErrorRate(): number {
    // Implementação simplificada - pode ser expandida
    const errors = window.localStorage.getItem('app-errors');
    const totalRequests = window.localStorage.getItem('app-requests');
    
    if (!errors || !totalRequests) return 0;
    
    return (parseInt(errors) / parseInt(totalRequests)) * 100;
  }

  /**
   * Conta sessões de usuário ativas
   */
  private getUserSessionCount(): number {
    // Implementação simplificada - pode usar analytics mais avançados
    return parseInt(window.localStorage.getItem('user-sessions') || '1');
  }

  /**
   * Verifica conectividade com Supabase
   */
  async checkSupabaseConnectivity(): Promise<boolean> {
    try {
      const { error } = await supabase.from('vw_core_profiles').select('id').limit(1);
      return !error;
    } catch {
      return false;
    }
  }

  /**
   * Monitora tempo de resposta de queries críticas
   */
  async monitorCriticalQueries(): Promise<Record<string, number>> {
    const startTime = performance.now();
    
    try {
      // Testa queries críticas
      const promises = [
        supabase.from('mod_comercial_atendimento_chat_conversations').select('id').limit(1),
        supabase.from('mod_comercial_crm_negocios').select('id').limit(1),
        supabase.from('mod_comercial_atendimento_whatsapp_integrations').select('id').limit(1)
      ];
      
      await Promise.all(promises);
      
      const totalTime = performance.now() - startTime;
      
      return {
        conversations_query: totalTime / 3,
        negocios_query: totalTime / 3,
        integrations_query: totalTime / 3,
        total_time: totalTime
      };
    } catch (error) {
      debug.monitoring('❌ Erro ao monitorar queries:', { error });
      return { error: -1 };
    }
  }
}

// Instância singleton para uso global
export const systemMonitor = SystemMonitor.getInstance();

// Auto-iniciar monitoramento em produção
if (import.meta.env.PROD) {
  systemMonitor.startMonitoring();
}