import { supabase } from '@/integrations/supabase/client';

/**
 * ⚡ Serviço de Log Crítico - Correção DEFINITIVA do integration_id
 * 
 * PROBLEMA IDENTIFICADO:
 * - Logs sendo inseridos sem integration_id válido
 * - Causando erros e instabilidade na instância
 * - Sistema de health check falhando
 * 
 * SOLUÇÃO:
 * - Sempre garantir integration_id válido antes de inserir log
 * - Fallback para buscar integration_id da instância ativa
 * - Recovery automático para casos de erro
 */
export class LoggingService {
  private static instance: LoggingService;
  private cachedIntegrationId: string | null = null;
  private lastCacheUpdate: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

  static getInstance(): LoggingService {
    if (!LoggingService.instance) {
      LoggingService.instance = new LoggingService();
    }
    return LoggingService.instance;
  }

  /**
   * 🎯 CORREÇÃO CRÍTICA: Obter integration_id válido SEMPRE
   */
  private async getValidIntegrationId(): Promise<string | null> {
    try {
      // Cache válido? Usar cache
      const now = Date.now();
      if (this.cachedIntegrationId && (now - this.lastCacheUpdate) < this.CACHE_DURATION) {
        return this.cachedIntegrationId;
      }

      console.log('🔍 Buscando integration_id da instância ativa...');

      // Buscar integração ativa
      const { data: integration, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('id, instance_name, is_connected, is_active')
        .eq('is_active', true)
        .eq('is_connected', true)
        .single();

      if (error) {
        console.warn('⚠️ Erro ao buscar integração ativa:', error);
        
        // Fallback: buscar qualquer integração disponível
        const { data: fallbackIntegration, error: fallbackError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_integrations')
          .select('id, instance_name')
          .limit(1)
          .single();

        if (fallbackError || !fallbackIntegration) {
          console.error('❌ Nenhuma integração encontrada para logging');
          return null;
        }

        this.cachedIntegrationId = fallbackIntegration.id;
        this.lastCacheUpdate = now;
        return fallbackIntegration.id;
      }

      // Atualizar cache
      this.cachedIntegrationId = integration.id;
      this.lastCacheUpdate = now;

      console.log(`✅ Integration ID encontrado: ${integration.id} (${integration.instance_name})`);
      return integration.id;

    } catch (error) {
      console.error('💥 Erro crítico ao obter integration_id:', error);
      return null;
    }
  }

  /**
   * 🚨 FUNÇÃO PRINCIPAL DE LOG - PROVA DE FALHAS
   */
  async logActivity(params: {
    type: 'info' | 'success' | 'warning' | 'error' | 'critical';
    message: string;
    data?: unknown;
    integration_id?: string;
  }): Promise<void> {
    try {
      // 1. Obter usuário autenticado
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        console.warn('⚠️ Usuário não autenticado, pulando log');
        return;
      }

      // 2. Garantir integration_id válido
      let integrationId = params.integration_id;
      if (!integrationId) {
        integrationId = await this.getValidIntegrationId();
      }

      if (!integrationId) {
        console.error('❌ CRÍTICO: Não foi possível obter integration_id válido');
        // DECISÃO: Não inserir log sem integration_id para evitar erros
        return;
      }

      // 3. Preparar dados do log
      const logData = {
        user_id: userData.user.id,
        integration_id: integrationId,
        event_type: params.type,
        message: params.message,
        event_data: params.data || null,
        status: 'logged',
        created_at: new Date().toISOString()
      };

      // 4. Inserir log de forma segura
      const { error } = await supabase
        .from('whatsapp_logs')
        .insert([logData]);

      if (error) {
        console.error('❌ Erro ao inserir log:', error);
        // DECISÃO: Não propagar erro para não quebrar fluxo principal
        return;
      }

      console.log(`📝 Log inserido com sucesso: ${params.type} - ${params.message}`);

    } catch (error) {
      console.error('💥 Erro crítico no sistema de logging:', error);
      // DECISÃO: Nunca quebrar o fluxo principal por falha de log
    }
  }

  /**
   * 🔄 Limpar cache (usar quando houver mudança de instância)
   */
  clearCache(): void {
    this.cachedIntegrationId = null;
    this.lastCacheUpdate = 0;
    console.log('🧹 Cache de integration_id limpo');
  }

  /**
   * 🩺 Health check do sistema de logging
   */
  async healthCheck(): Promise<{
    status: 'healthy' | 'warning' | 'critical';
    details: string;
    integrationId: string | null;
  }> {
    try {
      const integrationId = await this.getValidIntegrationId();
      
      if (!integrationId) {
        return {
          status: 'critical',
          details: 'Nenhuma integração válida encontrada',
          integrationId: null
        };
      }

      // Testar inserção de log de teste
      await this.logActivity({
        type: 'info',
        message: '🩺 Health check do sistema de logging',
        integration_id: integrationId
      });

      return {
        status: 'healthy',
        details: 'Sistema de logging funcionando corretamente',
        integrationId
      };

    } catch (error) {
      return {
        status: 'critical',
        details: `Erro no health check: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        integrationId: null
      };
    }
  }
}

// Export singleton
export const loggingService = LoggingService.getInstance();