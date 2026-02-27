import { supabase } from '@/integrations/supabase/client';
import { loggingService } from './LoggingService';
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';

/**
 * 🏥 Gerenciador de Saúde da Instância WhatsApp
 * 
 * OBJETIVO: Eliminar desconexões automáticas e garantir estabilidade
 * 
 * FUNCIONALIDADES:
 * - Health check automático a cada 5 minutos
 * - Reconexão automática em caso de falha
 * - Monitoramento de configurações críticas
 * - Sistema de alertas para problemas críticos
 */
export class HealthManager {
  private static instance: HealthManager;
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning = false;
  private readonly HEALTH_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutos
  private readonly CRITICAL_TIMEOUT = 30 * 1000; // 30 segundos para timeout crítico

  static getInstance(): HealthManager {
    if (!HealthManager.instance) {
      HealthManager.instance = new HealthManager();
    }
    return HealthManager.instance;
  }

  /**
   * 🚀 Iniciar monitoramento automático
   */
  start(): void {
    if (this.isRunning) {
      console.log('⚠️ Health manager já está rodando');
      return;
    }

    console.log('🚀 Iniciando Health Manager da instância WhatsApp...');
    this.isRunning = true;

    // Executar primeiro check imediatamente
    this.performHealthCheck();

    // Agendar checks periódicos
    this.intervalId = setInterval(() => {
      this.performHealthCheck();
    }, this.HEALTH_CHECK_INTERVAL);

    loggingService.logActivity({
      type: 'info',
      message: '🚀 Health Manager iniciado com sucesso'
    });
  }

  /**
   * ⏹️ Parar monitoramento
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('⏹️ Health Manager parado');
  }

  /**
   * 🩺 Executar verificação completa de saúde
   */
  private async performHealthCheck(): Promise<void> {
    try {
      console.log('🩺 Executando health check da instância...');

      // 1. Verificar integrações ativas
      const integrationHealth = await this.checkIntegrations();
      
      // 2. Verificar configurações críticas
      const configHealth = await this.checkCriticalConfigs();
      
      // 3. Verificar conectividade da API
      const apiHealth = await this.checkAPIConnectivity();
      
      // 4. Verificar webhook
      const webhookHealth = await this.checkWebhookConfig();

      // 5. Consolidar resultados
      const overallHealth = this.consolidateHealthResults([
        integrationHealth,
        configHealth,
        apiHealth,
        webhookHealth
      ]);

      // 6. Tomar ações corretivas se necessário
      await this.takeCorrectiveActions(overallHealth);

      console.log(`🏥 Health check concluído - Status: ${overallHealth.status}`);

    } catch (error) {
      console.error('💥 Erro durante health check:', error);
      
      await loggingService.logActivity({
        type: 'critical',
        message: '💥 Falha crítica no health check',
        data: { error: error instanceof Error ? error.message : 'Erro desconhecido' }
      });
    }
  }

  /**
   * 🔍 Verificar status das integrações
   */
  private async checkIntegrations(): Promise<HealthResult> {
    try {
      const { data: integrations, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('*')
        .eq('is_active', true);

      if (error) {
        return {
          component: 'integrations',
          status: 'critical',
          message: `Erro ao buscar integrações: ${error.message}`,
          action: 'check_database'
        };
      }

      if (!integrations || integrations.length === 0) {
        return {
          component: 'integrations',
          status: 'critical',
          message: 'Nenhuma integração ativa encontrada',
          action: 'create_integration'
        };
      }

      const connectedIntegrations = integrations.filter(i => i.is_connected);
      
      if (connectedIntegrations.length === 0) {
        return {
          component: 'integrations',
          status: 'critical',
          message: 'Nenhuma integração conectada',
          action: 'reconnect_instances'
        };
      }

      return {
        component: 'integrations',
        status: 'healthy',
        message: `${connectedIntegrations.length} integração(ões) conectada(s)`,
        data: { total: integrations.length, connected: connectedIntegrations.length }
      };

    } catch (error) {
      return {
        component: 'integrations',
        status: 'critical',
        message: `Erro na verificação de integrações: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        action: 'check_database'
      };
    }
  }

  /**
   * ⚙️ Verificar configurações críticas da Evolution API
   */
  private async checkCriticalConfigs(): Promise<HealthResult> {
    try {
      const { data: integrations, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('evolution_settings, webhook_config, instance_name')
        .eq('is_active', true)
        .eq('is_connected', true);

      if (error || !integrations || integrations.length === 0) {
        return {
          component: 'config',
          status: 'warning',
          message: 'Não foi possível verificar configurações',
          action: 'check_integrations'
        };
      }

      const issues: string[] = [];
      
      for (const integration of integrations) {
        const settings = integration.evolution_settings as unknown;
        const webhook = integration.webhook_config as unknown;

        // Verificar configurações Evolution API críticas
        if (settings) {
          if (settings.alwaysOnline === false) {
            issues.push(`${integration.instance_name}: alwaysOnline desabilitado`);
          }
          if (settings.readMessages === false) {
            issues.push(`${integration.instance_name}: readMessages desabilitado`);
          }
          if (settings.syncFullHistory === false) {
            issues.push(`${integration.instance_name}: syncFullHistory desabilitado`);
          }
        }

        // Verificar webhook
        if (!webhook || !webhook.enabled) {
          issues.push(`${integration.instance_name}: webhook desabilitado`);
        }
      }

      if (issues.length > 0) {
        return {
          component: 'config',
          status: 'warning',
          message: 'Configurações subótimas detectadas',
          data: { issues },
          action: 'fix_configs'
        };
      }

      return {
        component: 'config',
        status: 'healthy',
        message: 'Configurações críticas OK'
      };

    } catch (error) {
      return {
        component: 'config',
        status: 'critical',
        message: `Erro na verificação de configurações: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        action: 'check_database'
      };
    }
  }

  /**
   * 🌐 Verificar conectividade com Evolution API
   */
  private async checkAPIConnectivity(): Promise<HealthResult> {
    try {
      const { data: integration, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('api_url, instance_key, integration_name')
        .eq('is_active', true)
        .eq('is_connected', true)
        .single();

      if (error || !integration) {
        return {
          component: 'api',
          status: 'critical',
          message: 'Nenhuma integração ativa para testar API',
          action: 'check_integrations'
        };
      }

      // Testar conectividade com timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.CRITICAL_TIMEOUT);

      try {
        const response = await fetch(
          `${integration.api_url}/instance/connectionState/${(integration as unknown).instance_name || (integration as unknown).integration_name || ''}`,
          {
            method: 'GET',
            headers: {
              'apikey': (integration as unknown).api_key || (integration as unknown).instance_key || '',
              'Content-Type': 'application/json'
            },
            signal: controller.signal
          }
        );

        clearTimeout(timeoutId);

        if (!response.ok) {
          return {
            component: 'api',
            status: 'critical',
            message: `API retornou erro: ${response.status}`,
            action: 'check_api_credentials'
          };
        }

        // Verificar Content-Type antes de fazer parse
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          const textResponse = await response.text();
          console.warn(`⚠️ Health check retornou não-JSON:`, textResponse.substring(0, 200));
          return {
            component: 'api',
            status: 'critical',
            message: `API retornou HTML em vez de JSON. Status: ${response.status}`,
            action: 'check_api_credentials'
          };
        }

        const data = await response.json();
        const isConnected = data?.instance?.state === 'open';

        return {
          component: 'api',
          status: isConnected ? 'healthy' : 'warning',
          message: isConnected ? 'API conectada e instância aberta' : 'API conectada mas instância não está aberta',
          data: { state: data?.instance?.state },
          action: isConnected ? undefined : 'restart_instance'
        };

      } catch (fetchError) {
        clearTimeout(timeoutId);
        throw fetchError;
      }

    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          component: 'api',
          status: 'critical',
          message: 'Timeout na conexão com Evolution API',
          action: 'check_api_server'
        };
      }

      return {
        component: 'api',
        status: 'critical',
        message: `Erro na conectividade da API: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        action: 'check_api_credentials'
      };
    }
  }

  /**
   * 🎣 Verificar configuração do webhook
   */
  private async checkWebhookConfig(): Promise<HealthResult> {
    try {
      const { data: integration, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('webhook_config, instance_name')
        .eq('is_active', true)
        .eq('is_connected', true)
        .single();

      if (error || !integration) {
        return {
          component: 'webhook',
          status: 'warning',
          message: 'Não foi possível verificar configuração do webhook',
          action: 'check_integrations'
        };
      }

      const webhook = integration.webhook_config as unknown;

      if (!webhook || !webhook.enabled) {
        return {
          component: 'webhook',
          status: 'critical',
          message: 'Webhook não está habilitado',
          action: 'enable_webhook'
        };
      }

      const criticalEvents = ['CONNECTION_UPDATE', 'MESSAGES_UPSERT', 'MESSAGES_UPDATE'];
      const configuredEvents = webhook.events || [];
      const missingEvents = criticalEvents.filter(event => !configuredEvents.includes(event));

      if (missingEvents.length > 0) {
        return {
          component: 'webhook',
          status: 'warning',
          message: 'Eventos críticos não configurados no webhook',
          data: { missingEvents },
          action: 'configure_webhook_events'
        };
      }

      return {
        component: 'webhook',
        status: 'healthy',
        message: 'Webhook configurado corretamente'
      };

    } catch (error) {
      return {
        component: 'webhook',
        status: 'critical',
        message: `Erro na verificação do webhook: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        action: 'check_database'
      };
    }
  }

  /**
   * 🔄 Consolidar resultados dos health checks
   */
  private consolidateHealthResults(results: HealthResult[]): OverallHealth {
    const criticalIssues = results.filter(r => r.status === 'critical');
    const warnings = results.filter(r => r.status === 'warning');

    if (criticalIssues.length > 0) {
      return {
        status: 'critical',
        message: `${criticalIssues.length} problema(s) crítico(s) detectado(s)`,
        issues: criticalIssues,
        actions: criticalIssues.map(i => i.action).filter(Boolean) as string[]
      };
    }

    if (warnings.length > 0) {
      return {
        status: 'warning',
        message: `${warnings.length} aviso(s) detectado(s)`,
        issues: warnings,
        actions: warnings.map(i => i.action).filter(Boolean) as string[]
      };
    }

    return {
      status: 'healthy',
      message: 'Todos os componentes estão saudáveis',
      issues: results,
      actions: []
    };
  }

  /**
   * 🛠️ Executar ações corretivas
   */
  private async takeCorrectiveActions(health: OverallHealth): Promise<void> {
    if (health.status === 'healthy') {
      return;
    }

    await loggingService.logActivity({
      type: health.status === 'critical' ? 'critical' : 'warning',
      message: `Health check detectou problemas: ${health.message}`,
      data: {
        issues: health.issues.map(i => ({ component: i.component, message: i.message })),
        actions: health.actions
      }
    });

    // Executar ações automáticas para problemas críticos
    for (const action of health.actions) {
      try {
        await this.executeCorrectiveAction(action);
      } catch (error) {
        console.error(`❌ Erro ao executar ação corretiva ${action}:`, error);
      }
    }
  }

  /**
   * ⚡ Executar ação corretiva específica
   */
  private async executeCorrectiveAction(action: string): Promise<void> {
    switch (action) {
      case 'fix_configs':
        await this.autoFixConfigs();
        break;
      
      case 'enable_webhook':
        await this.autoEnableWebhook();
        break;
      
      case 'restart_instance':
        await this.autoRestartInstance();
        break;
      
      default:
        console.log(`⚠️ Ação corretiva '${action}' requer intervenção manual`);
    }
  }

  /**
   * ⚙️ Corrigir configurações automaticamente
   */
  private async autoFixConfigs(): Promise<void> {
    console.log('🔧 Auto-corrigindo configurações críticas...');

    const { data: integrations, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .select('*')
      .eq('is_active', true);

    if (error || !integrations) {
      throw new Error('Não foi possível buscar integrações para correção');
    }

    for (const integration of integrations) {
      const evolutionSettings = {
        ...(integration.evolution_settings as unknown || {}),
        alwaysOnline: true,
        readMessages: true,
        syncFullHistory: true,
        readStatus: true,
        rejectCalls: false,
        ignoreGroups: false
      };

      await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .update({
          evolution_settings: evolutionSettings,
          updated_at: new Date().toISOString()
        })
        .eq('id', integration.id);

      console.log(`✅ Configurações corrigidas para ${integration.instance_name}`);
    }

    await loggingService.logActivity({
      type: 'success',
      message: '🔧 Configurações críticas auto-corrigidas'
    });
  }

  /**
   * 🎣 Habilitar webhook automaticamente
   */
  private async autoEnableWebhook(): Promise<void> {
    console.log('🎣 Auto-habilitando webhook...');

    const { data: integration, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .select('*')
      .eq('is_active', true)
      .eq('is_connected', true)
      .single();

    if (error || !integration) {
      throw new Error('Integração ativa não encontrada para habilitar webhook');
    }

    // ✅ CORREÇÃO: Usar URL do N8N (não Supabase Functions)
    const webhookUrl = await getN8nWebhookUrl();
    console.log('[HealthManager] ✅ Usando URL do N8N para webhook:', webhookUrl);

    const webhookConfig = {
      enabled: true,
      url: webhookUrl,
      webhookByEvents: true,
      webhookBase64: false,
      events: [
        'CONNECTION_UPDATE',
        'MESSAGES_UPSERT',
        'MESSAGES_UPDATE',
        'MESSAGES_DELETE',
        'CHATS_UPSERT',
        'CHATS_UPDATE',
        'PRESENCE_UPDATE'
      ]
    };

    await supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .update({
        webhook_config: webhookConfig,
        updated_at: new Date().toISOString()
      })
      .eq('id', integration.id);

    await loggingService.logActivity({
      type: 'success',
      message: '🎣 Webhook auto-habilitado com configurações otimizadas'
    });
  }

  /**
   * 🔄 Reiniciar instância automaticamente
   */
  private async autoRestartInstance(): Promise<void> {
    console.log('🔄 Tentando reiniciar instância automaticamente...');

    const { data: integration, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_integrations')
      .select('*')
      .eq('is_active', true)
      .single();

    if (error || !integration) {
      throw new Error('Integração ativa não encontrada para reiniciar');
    }

    try {
      const response = await fetch(
        `${integration.api_url}/instance/restart/${integration.instance_name}`,
        {
          method: 'PUT',
          headers: {
            'apikey': integration.api_key,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        throw new Error(`Falha ao reiniciar instância: ${response.status}`);
      }

      await loggingService.logActivity({
        type: 'info',
        message: `🔄 Instância ${integration.instance_name} reiniciada automaticamente`
      });

    } catch (error) {
      await loggingService.logActivity({
        type: 'error',
        message: `❌ Falha ao reiniciar instância automaticamente: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
      });
      throw error;
    }
  }

  /**
   * 📊 Obter status atual da saúde
   */
  getStatus(): { isRunning: boolean; lastCheck: string | null } {
    return {
      isRunning: this.isRunning,
      lastCheck: new Date().toISOString()
    };
  }
}

// Tipos para health checks
interface HealthResult {
  component: string;
  status: 'healthy' | 'warning' | 'critical';
  message: string;
  data?: unknown;
  action?: string;
}

interface OverallHealth {
  status: 'healthy' | 'warning' | 'critical';
  message: string;
  issues: HealthResult[];
  actions: string[];
}

// Export singleton
export const healthManager = HealthManager.getInstance();