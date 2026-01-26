import { supabase } from '@/integrations/supabase/client';

export interface EvolutionSettings {
  rejectCalls: boolean;
  ignoreGroups: boolean;
  alwaysOnline: boolean;
  readMessages: boolean;
  syncFullHistory: boolean;
  readStatus: boolean;
}

export interface WebhookConfig {
  enabled: boolean;
  url: string;
  webhookByEvents: boolean;
  webhookBase64: boolean;
  events: string[];
}

// Interface mantida para compatibilidade
export interface EvolutionInstanceConfig {
  settings: EvolutionSettings;
  webhook: WebhookConfig;
}

class EvolutionAPIService {
  private baseUrl: string;
  private apiKey: string;
  private configLoaded: boolean = false;

  constructor() {
    // Valores iniciais das variáveis de ambiente
    this.baseUrl = import.meta.env.VITE_EVOLUTION_API_URL || '';
    this.apiKey = import.meta.env.VITE_EVOLUTION_API_KEY || '';
    
    console.log('Evolution API Service initialized:');
    console.log('Base URL (env):', this.baseUrl ? 'Configurada' : 'NÃO CONFIGURADA');
    console.log('API Key (env):', this.apiKey ? 'Configurada' : 'NÃO CONFIGURADA');
    
    // Carregar configurações do banco em segundo plano
    this.loadConfigFromDatabase();
  }

  private async loadConfigFromDatabase() {
    try {
      const { data } = await supabase
        .from('vw_core_settings')
        .select('key, value')
        .eq('key', 'evolution_api_config')
        .maybeSingle();

      if (data && data.value) {
        const config = data.value as any;
        if (config.enabled && config.api_url && config.api_key) {
          this.baseUrl = config.api_url;
          this.apiKey = config.api_key;
          this.configLoaded = true;
          
          console.log('✅ Configurações Evolution API carregadas do banco:');
          console.log('Base URL (db):', this.baseUrl ? 'Configurada' : 'NÃO CONFIGURADA');
          console.log('API Key (db):', this.apiKey ? 'Configurada' : 'NÃO CONFIGURADA');
        }
      }
    } catch (error) {
      console.warn('Não foi possível carregar configurações do banco, usando variáveis de ambiente:', error);
    }
  }

  private async ensureConfigLoaded() {
    if (!this.configLoaded) {
      await this.loadConfigFromDatabase();
    }
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}) {
    // Garantir que as configurações foram carregadas
    await this.ensureConfigLoaded();
    
    if (!this.baseUrl || !this.apiKey) {
      throw new Error('Evolution API URL ou chave não configuradas. Configure via Menu → Configurações → Configurar Evolution.');
    }

    // Validar que baseUrl é uma URL absoluta (não relativa)
    let baseUrl = this.baseUrl.trim();
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      throw new Error(
        `Evolution API URL inválida: "${baseUrl}". ` +
        `A URL deve ser absoluta e começar com http:// ou https://. ` +
        `URLs relativas não são permitidas para evitar requisições ao servidor de desenvolvimento.`
      );
    }

    // Remover barra final se existir
    baseUrl = baseUrl.replace(/\/$/, '');
    
    // Garantir que endpoint começa com /
    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    
    const url = `${baseUrl}${normalizedEndpoint}`;
    
    console.log(`🌐 Evolution API Request: ${options.method || 'GET'} ${url}`);
    if (options.body) {
      console.log(`📤 Request payload:`, JSON.parse(options.body as string));
    }
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'apikey': this.apiKey,
        ...options.headers,
      },
    });

    // Verificar Content-Type antes de fazer parse
    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    
    // Detectar se a resposta é HTML (página do Vite/dev server)
    const isHtml = contentType.includes('text/html') || contentType.includes('text/plain');

    if (!response.ok) {
      let errorDetails = '';
      try {
        if (isJson) {
        const errorJson = await response.json();
        errorDetails = JSON.stringify(errorJson, null, 2);
        console.error(`❌ Evolution API Error Details:`, errorJson);
        } else {
        errorDetails = await response.text();
          // Se parece HTML do Vite, dar mensagem mais clara
          if (errorDetails.includes('<!doctype') || errorDetails.includes('@react-refresh')) {
            console.error(`❌ Evolution API retornou página HTML (Vite dev server)`);
            errorDetails = `A requisição foi para o servidor de desenvolvimento em vez da API Evolution.\n` +
              `URL chamada: ${url}\n` +
              `Verifique se a URL da API está configurada corretamente (deve ser absoluta: http:// ou https://)`;
          } else {
            console.error(`❌ Evolution API Error Text (HTML):`, errorDetails.substring(0, 200));
          }
        }
      } catch (parseError) {
        errorDetails = await response.text().catch(() => 'Erro desconhecido');
        console.error(`❌ Evolution API Error Text:`, errorDetails.substring(0, 200));
      }
      
      const errorMessage = `Evolution API Error: ${response.status} ${response.statusText}`;
      console.error(`❌ ${errorMessage}`);
      console.error(`📋 Error details:`, errorDetails.substring(0, 500));
      
      throw new Error(`${errorMessage}\nDetalhes: ${errorDetails.substring(0, 500)}`);
    }

    // Verificar se a resposta é JSON antes de fazer parse
    if (!isJson) {
      const textResponse = await response.text();
      
      // Detectar se é HTML do Vite
      if (textResponse.includes('<!doctype') || textResponse.includes('@react-refresh')) {
        console.error(`❌ Evolution API retornou página HTML do Vite dev server`);
        throw new Error(
          `A requisição foi para o servidor de desenvolvimento (Vite) em vez da API Evolution.\n` +
          `URL chamada: ${url}\n` +
          `Verifique se a URL da API está configurada corretamente.\n` +
          `A URL deve ser absoluta e começar com http:// ou https://\n` +
          `URL atual: "${this.baseUrl}"`
        );
      }
      
      console.warn(`⚠️ Evolution API retornou não-JSON:`, textResponse.substring(0, 200));
      throw new Error(
        `Resposta da API não é JSON. Content-Type: ${contentType}\n` +
        `URL: ${url}\n` +
        `Preview: ${textResponse.substring(0, 200)}`
      );
    }

    const result = await response.json();
    console.log(`✅ Evolution API Response:`, result);
    return result;
  }

  /**
   * Aplicar configurações de settings na instância
   */
  async applySettings(instanceName: string, settings: EvolutionSettings) {
    const payload = {
      rejectCall: settings.rejectCalls,
      msgCall: settings.rejectCalls ? 'Chamadas não são aceitas.' : '',
      groupsIgnore: settings.ignoreGroups,
      alwaysOnline: settings.alwaysOnline,
      readMessages: settings.readMessages,
      syncFullHistory: settings.syncFullHistory,
      readStatus: settings.readStatus,
    };

    console.log(`🔧 Aplicando settings para ${instanceName}:`, payload);

    try {
      const result = await this.makeRequest(`/settings/set/${instanceName}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      
      console.log('✅ Settings aplicados com sucesso:', result);
      return result;
    } catch (error) {
      console.error('❌ Erro ao aplicar settings:', error);
      
      // Tentar formato alternativo em caso de erro
      const alternativePayload = {
        reject_call: settings.rejectCalls,
        msg_call: settings.rejectCalls ? 'Chamadas não são aceitas.' : '',
        groups_ignore: settings.ignoreGroups,
        always_online: settings.alwaysOnline,
        read_messages: settings.readMessages,
        sync_full_history: settings.syncFullHistory,
        read_status: settings.readStatus,
      };

      console.log('🔄 Tentando formato alternativo (snake_case):', alternativePayload);
      
      return this.makeRequest(`/settings/set/${instanceName}`, {
        method: 'POST',
        body: JSON.stringify(alternativePayload),
      });
    }
  }

  /**
   * Aplicar configurações de webhook na instância
   */
  async applyWebhook(instanceName: string, webhookConfig: WebhookConfig) {
    if (!webhookConfig.enabled) {
      console.log(`🔧 Desabilitando webhook para ${instanceName}`);
      return this.makeRequest(`/webhook/set/${instanceName}`, {
        method: 'POST',
        body: JSON.stringify({
          enabled: false,
        }),
      });
    }

    // Formato 1: Padrão atual
    const standardPayload = {
      enabled: true,
      url: webhookConfig.url,
      webhookByEvents: webhookConfig.webhookByEvents,
      webhookBase64: webhookConfig.webhookBase64,
      events: webhookConfig.events,
    };

    // Formato 2: Com propriedade webhook aninhada (possível causa do erro)
    const nestedPayload = {
      webhook: {
        enabled: true,
        url: webhookConfig.url,
        webhookByEvents: webhookConfig.webhookByEvents,
        webhookBase64: webhookConfig.webhookBase64,
        events: webhookConfig.events,
      }
    };

    // Formato 3: Snake case
    const snakeCasePayload = {
      enabled: true,
      url: webhookConfig.url,
      webhook_by_events: webhookConfig.webhookByEvents,
      webhook_base64: webhookConfig.webhookBase64,
      events: webhookConfig.events,
    };

    console.log(`🔧 Aplicando webhook para ${instanceName}`);

    // Testar múltiplos endpoints e formatos
    const endpoints = ['/webhook/set/', '/webhook/instance/', '/webhook/'];
    const payloads = [
      { name: 'standard', data: standardPayload },
      { name: 'nested', data: nestedPayload },
      { name: 'snake_case', data: snakeCasePayload }
    ];

    for (const endpoint of endpoints) {
      for (const payload of payloads) {
        try {
          console.log(`🔄 Tentando ${endpoint}${instanceName} com formato ${payload.name}:`, payload.data);
          
          const result = await this.makeRequest(`${endpoint}${instanceName}`, {
            method: 'POST',
            body: JSON.stringify(payload.data),
          });
          
          console.log(`✅ Webhook aplicado com sucesso usando ${endpoint} e formato ${payload.name}:`, result);
          return result;
        } catch (error) {
          console.log(`❌ Falhou ${endpoint} com ${payload.name}:`, error.message);
          // Continue para próxima tentativa
        }
      }
    }

    // Se todas as tentativas falharam
    throw new Error(`Não foi possível aplicar webhook após testar todos os formatos e endpoints`);
  }

  /**
   * Obter configurações atuais da instância
   */
  async getInstanceSettings(instanceName: string) {
    return this.makeRequest(`/settings/find/${instanceName}`);
  }

  /**
   * Obter configurações de webhook da instância
   */
  async getWebhookSettings(instanceName: string) {
    return this.makeRequest(`/webhook/find/${instanceName}`);
  }

  /**
   * Verificar status da instância
   */
  async getInstanceStatus(instanceName: string) {
    return this.makeRequest(`/instance/connectionState/${instanceName}`);
  }

  /**
   * Listar todas as instâncias
   */
  async listInstances() {
    return this.makeRequest('/instance/fetchInstances');
  }

  /**
   * Aplicar configuração completa (settings + webhook)
   */
  async applyFullConfiguration(instanceName: string, evolutionSettings: EvolutionSettings, webhookConfig: WebhookConfig) {
    const results = {
      settings: null,
      webhook: null,
      errors: []
    };

    try {
      console.log(`🔧 [PHASE 1] Aplicando configuração completa para ${instanceName}`);
      console.log('Evolution Settings:', JSON.stringify(evolutionSettings, null, 2));
      console.log('Webhook Config:', JSON.stringify(webhookConfig, null, 2));
      
      // Fase 1: Aplicar settings primeiro
      try {
        console.log(`🔧 [PHASE 1.1] Aplicando evolution settings...`);
        results.settings = await this.applySettings(instanceName, evolutionSettings);
        console.log(`✅ [PHASE 1.1] Settings aplicados com sucesso`);
      } catch (settingsError) {
        const errorMsg = `Erro ao aplicar settings: ${settingsError.message}`;
        console.error(`❌ [PHASE 1.1] ${errorMsg}`);
        results.errors.push(errorMsg);
      }
      
      // Fase 2: Aplicar webhook (mesmo se settings falharam)
      try {
        console.log(`🔧 [PHASE 1.2] Aplicando webhook configuration...`);
        results.webhook = await this.applyWebhook(instanceName, webhookConfig);
        console.log(`✅ [PHASE 1.2] Webhook aplicado com sucesso`);
      } catch (webhookError) {
        const errorMsg = `Erro ao aplicar webhook: ${webhookError.message}`;
        console.error(`❌ [PHASE 1.2] ${errorMsg}`);
        results.errors.push(errorMsg);
      }

      // Determinar resultado final
      if (results.errors.length === 0) {
        console.log(`✅ [PHASE 1] Configuração completa aplicada com sucesso para ${instanceName}`);
        return {
          success: true,
          message: 'Todas as configurações aplicadas com sucesso',
          details: results
        };
      } else if (results.settings && !results.webhook) {
        console.log(`⚠️ [PHASE 1] Settings aplicados, mas webhook falhou para ${instanceName}`);
        return {
          success: true,
          message: 'Settings aplicados com sucesso, mas webhook falhou',
          details: results,
          warnings: results.errors
        };
      } else if (!results.settings && results.webhook) {
        console.log(`⚠️ [PHASE 1] Webhook aplicado, mas settings falharam para ${instanceName}`);
        return {
          success: true,
          message: 'Webhook aplicado com sucesso, mas settings falharam',
          details: results,
          warnings: results.errors
        };
      } else {
        console.error(`❌ [PHASE 1] Todas as configurações falharam para ${instanceName}`);
        throw new Error(`Todas as configurações falharam: ${results.errors.join('; ')}`);
      }
    } catch (error) {
      console.error(`❌ [PHASE 1] Erro crítico ao aplicar configurações para ${instanceName}:`, error);
      throw new Error(`Erro crítico na configuração: ${error.message}`);
    }
  }

  /**
   * Sincronizar configurações entre Evolution API e Supabase
   */
  async syncConfigurationFromAPI(instanceName: string) {
    try {
      console.log(`Sincronizando configurações para instância: ${instanceName}`);
      
      const [settingsResponse, webhookResponse] = await Promise.allSettled([
        this.getInstanceSettings(instanceName),
        this.getWebhookSettings(instanceName),
      ]);

      // Processar settings
      let evolutionSettings: EvolutionSettings = {
        rejectCalls: false,
        ignoreGroups: false,
        alwaysOnline: false,
        readMessages: false,
        syncFullHistory: false,
        readStatus: false,
      };

      if (settingsResponse.status === 'fulfilled') {
        const settings = settingsResponse.value;
        evolutionSettings = {
          rejectCalls: settings.reject_call || false,
          ignoreGroups: settings.groups_ignore || false,
          alwaysOnline: settings.always_online || false,
          readMessages: settings.read_messages || false,
          syncFullHistory: settings.sync_full_history || false,
          readStatus: settings.read_status || false,
        };
      } else {
        console.warn('Erro ao buscar settings:', settingsResponse.reason);
      }

      // Processar webhook
      let webhookConfig: WebhookConfig = {
        enabled: false,
        url: '',
        webhookByEvents: false,
        webhookBase64: false,
        events: [],
      };

      if (webhookResponse.status === 'fulfilled') {
        const webhook = webhookResponse.value;
        webhookConfig = {
          enabled: webhook.enabled || false,
          url: webhook.url || '',
          webhookByEvents: webhook.webhook_by_events || false,
          webhookBase64: webhook.webhook_base64 || false,
          events: webhook.events || [],
        };
      } else {
        console.warn('Erro ao buscar webhook:', webhookResponse.reason);
      }

      return {
        evolution_settings: evolutionSettings,
        webhook_config: webhookConfig,
      };
    } catch (error) {
      console.error('Erro ao sincronizar configurações:', error);
      throw new Error(`Erro ao sincronizar configurações: ${error}`);
    }
  }
}

// Instância singleton do serviço
export const evolutionAPIService = new EvolutionAPIService();

// Funções auxiliares para o Supabase
export async function loadEvolutionIntegrations() {
  const { data, error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_integrations')
    .select('*')
    .eq('is_connected', true);

  if (error) throw error;
  return data;
}

export async function updateEvolutionConfig(
  integrationId: string, 
  evolutionSettings?: EvolutionSettings, 
  webhookConfig?: WebhookConfig
) {
  const updateData: any = { updated_at: new Date().toISOString() };
  
  if (evolutionSettings) {
    updateData.evolution_settings = evolutionSettings;
  }
  
  if (webhookConfig) {
    updateData.webhook_config = webhookConfig;
  }

  const { data, error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_integrations')
    .update(updateData)
    .eq('id', integrationId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function syncEvolutionConfigWithAPI(integrationId: string, instanceName: string) {
  try {
    console.log(`Iniciando sincronização para integração ${integrationId}, instância ${instanceName}`);
    
    // 1. Buscar configurações da API
    const apiConfig = await evolutionAPIService.syncConfigurationFromAPI(instanceName);
    console.log('Configurações obtidas da API:', apiConfig);
    
    // 2. Atualizar no Supabase
    const updatedIntegration = await updateEvolutionConfig(
      integrationId,
      apiConfig.evolution_settings,
      apiConfig.webhook_config
    );
    console.log('Integração atualizada no Supabase:', updatedIntegration);

    return {
      success: true,
      data: {
        evolution_settings: apiConfig.evolution_settings,
        webhook_config: apiConfig.webhook_config,
        integration: updatedIntegration
      },
    };
  } catch (error) {
    console.error('Erro na sincronização:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Erro desconhecido',
    };
  }
}
