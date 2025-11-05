/**
 * N8N Setup Service
 * Serviço para gerenciar o setup completo de instâncias Evolution via N8N
 */

import { supabase } from '@/integrations/supabase/client';

// ==========================================
// TYPES & INTERFACES
// ==========================================

export type SetupStep = 'create_instance' | 'connect' | 'settings' | 'webhooks' | 'find_contacts' | 'import_messages' | 'delete_instance';
export type StepStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface N8nSetupConfig {
  webhookUrl: string;
  company_id: string;
  created_by: string;
}

export interface StepData {
  status: StepStatus;
  data?: Record<string, any>;
  error?: string;
  completed_at?: string;
}

export interface N8nWebhookPayload {
  // ==========================================
  // NOSSO SISTEMA (Controle e rastreamento)
  // ==========================================
  action: SetupStep; // Ação que o N8N deve executar (create, connect, settings, etc.)
  instance_id?: string; // ID da instância no nosso banco
  metadata?: {
    setup_id?: string; // ID do processo de setup no nosso banco
    timestamp: string;
    user_id: string;
  };
  
  // ==========================================
  // EVOLUTION API (Dados enviados para a Evolution API)
  // ==========================================
  data: {
    // Action type (sempre presente, primeiro campo)
    action_type: SetupStep | string;
    
    // Configuração global da Evolution API (com prefixo ev_)
    ev_server_url?: string; // URL do servidor Evolution API
    ev_api_key_global?: string; // API Key global da Evolution API
    
    // Instance name (com prefixo ev_)
    ev_instance_name?: string; // Nome da instância
    
    // Campos individuais da Evolution API (com prefixo ev_)
    ev_instance_id?: string | null; // ID da instância na Evolution API
    ev_instance_key?: string | null; // Instance Key (hash) retornado pela Evolution API
    ev_status?: string; // Status da instância (ex: 'close', 'open')
    ev_integration?: string | null; // Tipo de integração (ex: 'WHATSAPP-BAILEYS')
    ev_webhook_wa_business?: string | null; // Webhook WA Business
    ev_access_token_wa_business?: string; // Access Token WA Business
    ev_settings?: Record<string, any>; // Configurações da Evolution API
    ev_webhook?: Record<string, any>; // Configuração de webhook da Evolution API
    
    // Campos de controle (não são da Evolution API, não precisam prefixo)
    days?: number; // Dias para importar mensagens
    import_media?: boolean; // Importar mídia
    import_all?: boolean; // Importar todos os contatos
    
    // Campos do nosso sistema (sem prefixo) - apenas para steps específicos
    instance_name?: string; // Nome da instância (apenas no create)
    company_id?: string; // ID da empresa (apenas no create)
    
    [key: string]: any; // Outros campos flexíveis
  };
}

export interface N8nWebhookResponse {
  success: boolean;
  data?: any;
  error?: string;
  message?: string;
}

// ==========================================
// SETUP TRACKING
// ==========================================

/**
 * Cria um novo processo de setup N8N
 */
export async function createSetupProcess(config: N8nSetupConfig) {
  try {
    const currentWebhookUrl = await getCurrentWebhookUrl(config.company_id);
    
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .insert({
        company_id: config.company_id,
        n8n_webhook_url: currentWebhookUrl || config.webhookUrl, // Usar URL atual, fallback para URL passada
        created_by: config.created_by,
        overall_status: 'in_progress',
      })
      .select()
      .single();

    if (error) throw error;

    return { success: true, data };
  } catch (error: any) {
    console.error('[n8nSetupService] Error creating setup process:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Busca um processo de setup pelo ID da instância
 */
export async function getSetupProcess(instanceId: string) {
  try {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .select('*')
      .eq('instance_id', instanceId)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') throw error;

    return { success: true, data };
  } catch (error: any) {
    console.error('[n8nSetupService] ❌ Error getting setup process:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Busca setups em andamento para uma empresa
 */
export async function getInProgressSetups(companyId: string) {
  try {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .select(`
        *,
        instance:mod_comercial_atendimento_whatsapp_instances(*)
      `)
      .eq('company_id', companyId)
      .in('overall_status', ['in_progress', 'not_started'])
      .order('created_at', { ascending: false });

    if (error) throw error;

    return { success: true, data: data || [] };
  } catch (error: any) {
    console.error('[n8nSetupService] Error getting in-progress setups:', error);
    return { success: false, error: error.message, data: [] };
  }
}

/**
 * Atualiza o status de uma etapa específica
 */
export async function updateStepStatus(
  setupId: string,
  step: SetupStep,
  status: StepStatus,
  data?: Record<string, any>,
  error?: string
) {
  try {
    // Mapear create_instance para create (banco ainda usa step_create_status)
    // Mapear find_contacts para contacts (banco usa step_contacts_status)
    // Mapear import_messages para messages (banco usa step_messages_status)
    let dbStepKey: string = step;
    if (step === 'create_instance') {
      dbStepKey = 'create';
    } else if (step === 'find_contacts') {
      dbStepKey = 'contacts';
    } else if (step === 'import_messages') {
      dbStepKey = 'messages';
    }
    
    const updates: Record<string, any> = {
      [`step_${dbStepKey}_status`]: status,
    };

    if (data) {
      updates[`step_${dbStepKey}_data`] = data;
    }

    if (error) {
      updates[`step_${dbStepKey}_error`] = error;
    }

    if (status === 'completed') {
      updates[`step_${dbStepKey}_completed_at`] = new Date().toISOString();
    }

    const { data: result, error: updateError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .update(updates)
      .eq('id', setupId)
      .select()
      .single();

    if (updateError) throw updateError;
    return { success: true, data: result };
  } catch (error: any) {
    console.error('[n8nSetupService] Error updating step status:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Atualiza o status geral do setup
 */
export async function updateOverallStatus(
  setupId: string,
  status: 'not_started' | 'in_progress' | 'completed' | 'failed'
) {
  try {
    const updates: Record<string, any> = {
      overall_status: status,
    };

    if (status === 'completed') {
      updates.completed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .update(updates)
      .eq('id', setupId)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error: any) {
    console.error('[n8nSetupService] Error updating overall status:', error);
    return { success: false, error: error.message };
  }
}

// ==========================================
// N8N WEBHOOK CONFIGURATION
// ==========================================

/**
 * Busca a URL ATUAL do webhook N8N da configuração
 * SEMPRE usa a URL atual da configuração, não a URL salva quando o setup foi criado
 */
export async function getCurrentWebhookUrl(companyId: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('integration_configs')
      .select('config_data')
      .eq('company_id', companyId)
      .eq('integration_type', 'n8n_webhook')
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      console.error('[n8nSetupService] Erro ao buscar webhook URL:', error);
      return null;
    }

    if (!data) {
      console.warn('[n8nSetupService] Configuração N8N não encontrada para company_id:', companyId);
      return null;
    }

    const webhookUrl = (data.config_data as any)?.webhookUrl;
    return webhookUrl || null;
  } catch (error) {
    console.error('[n8nSetupService] Erro ao buscar webhook URL:', error);
    return null;
  }
}

// ==========================================
// N8N WEBHOOK COMMUNICATION
// ==========================================

/**
 * Envia uma requisição para o webhook N8N
 */
export async function sendToN8n(
  webhookUrl: string,
  payload: N8nWebhookPayload
): Promise<N8nWebhookResponse> {
  const startTime = Date.now();
  
  try {
    // Validar webhook URL
    if (!webhookUrl || webhookUrl.trim() === '') {
      throw new Error('Webhook URL está vazia. Configure o webhook no N8N antes de continuar.');
    }
    
    if (!webhookUrl.startsWith('http://') && !webhookUrl.startsWith('https://')) {
      throw new Error(`Webhook URL inválida: ${webhookUrl}. Deve começar com http:// ou https://`);
    }

    const payloadString = JSON.stringify(payload);
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: payloadString,
    });

    const duration = Date.now() - startTime;
    const responseData = await response.json();

    // Log da requisição
    if (payload.metadata?.setup_id) {
      await logN8nRequest({
        setup_id: payload.metadata.setup_id,
        instance_id: payload.instance_id,
        action_type: payload.action,
        request_payload: payload,
        response_payload: responseData,
        status_code: response.status,
        success: response.ok,
        error_message: response.ok ? undefined : responseData.error || 'Request failed',
        duration_ms: duration,
      });
    }

    if (!response.ok) {
      return {
        success: false,
        error: responseData.error || `HTTP ${response.status}`,
        message: responseData.message,
      };
    }

    return {
      success: true,
      data: responseData,
      message: responseData.message,
    };
  } catch (error: any) {
    const duration = Date.now() - startTime;
    let errorMessage = error.message || 'Erro desconhecido';
    
    // Detectar tipo específico de erro
    const isCorsError = error.message === 'Failed to fetch' && 
                       typeof window !== 'undefined' && 
                       webhookUrl.startsWith('http');
    
    const isNetworkError = error.message?.includes('NetworkError') || 
                          error.message?.includes('ERR_NETWORK');
    
    if (isCorsError) {
      // Erro CORS - muito específico para desenvolvimento local
      const origin = typeof window !== 'undefined' ? window.location.origin : 'desconhecida';
      errorMessage = `❌ Erro de CORS bloqueando a requisição.\n\n` +
                     `🔍 Diagnóstico:\n` +
                     `• Origin: ${origin}\n` +
                     `• Webhook: ${webhookUrl}\n` +
                     `• Ação: ${payload.action}\n\n` +
                     `✅ Solução:\n` +
                     `Configure o webhook N8N para aceitar requisições de ${origin}:\n` +
                     `1. Abra o workflow no N8N\n` +
                     `2. Configure Response Headers no nó Webhook:\n` +
                     `   - Access-Control-Allow-Origin: ${origin} (ou *)\n` +
                     `   - Access-Control-Allow-Methods: POST, OPTIONS\n` +
                     `   - Access-Control-Allow-Headers: Content-Type\n` +
                     `3. Adicione tratamento para requisições OPTIONS (preflight)`;
    } else if (error.message === 'Failed to fetch') {
      errorMessage = '❌ Não foi possível conectar ao N8N. Possíveis causas:\n' +
                     '1. Webhook URL incorreta ou inacessível\n' +
                     '2. N8N offline ou não está respondendo\n' +
                     '3. Problema de rede/CORS\n' +
                     `4. URL: ${webhookUrl}`;
    } else if (isNetworkError) {
      errorMessage = 'Erro de rede. Verifique sua conexão com a internet.';
    } else if (error.message?.includes('CORS')) {
      errorMessage = 'Erro de CORS. O N8N precisa permitir requisições desta origem.';
    }

    // Log do erro
    if (payload.metadata?.setup_id) {
      await logN8nRequest({
        setup_id: payload.metadata.setup_id,
        instance_id: payload.instance_id,
        action_type: payload.action,
        request_payload: payload,
        status_code: 0,
        success: false,
        error_message: error.message,
        duration_ms: duration,
      });
    }

    return {
      success: false,
      error: errorMessage, // Usar mensagem melhorada em vez de error.message
    };
  }
}

/**
 * Extrai o nome da instância de step_create_data
 * Suporta diferentes formatos: objeto, array, com/sem prefixo ev_
 */
export function extractInstanceName(setupData: any): string | null {
  if (!setupData?.step_create_data) return null;
  
  let createData = setupData.step_create_data;
  
  // Se for array, pegar primeiro elemento
  if (Array.isArray(createData)) {
    createData = createData[0] || {};
  }
  
  // Tentar múltiplos caminhos possíveis
  return createData.instance_name 
    || createData.ev_instance?.ev_instanceName
    || createData.ev_instance?.instanceName
    || createData.instance?.instanceName
    || null;
}

/**
 * Processa dados retornados pela Evolution API adicionando prefixo ev_
 * Todos os campos retornados pela Evolution API devem ter prefixo ev_ para padronização
 */
function processEvolutionApiResponse(data: any, step: SetupStep): any {
  // Retornar valores primitivos como estão
  if (data === null || data === undefined || typeof data !== 'object') {
    return data;
  }

  // Se for array, processar cada item
  if (Array.isArray(data)) {
    return data.map(item => processEvolutionApiResponse(item, step));
  }

  // Se for Date, retornar como está
  if (data instanceof Date) {
    return data;
  }

  const processed: Record<string, any> = {};
  
  // Campos do nosso sistema (não devem ter prefixo ev_)
  const systemFields = [
    'setup_id', 
    'instance_id', 
    'instance_name', 
    'company_id',
    'instance_scope',
    'scope_set_id',
    'user_access_type',
    'allowed_roles',
    'allowed_users',
    'created_at',
    'updated_at',
    'qr_code', // Campo de compatibilidade para QR code
  ];
  
  // Processar cada campo
  for (const [key, value] of Object.entries(data)) {
    // Se for campo do nosso sistema ou já tem prefixo ev_, manter como está
    if (systemFields.includes(key) || key.startsWith('ev_')) {
      // Se o valor for um objeto ou array, processar recursivamente
      if (value && typeof value === 'object' && !(value instanceof Date)) {
        processed[key] = processEvolutionApiResponse(value, step);
      } else {
        processed[key] = value;
      }
    } else {
      // Todos os outros campos são da Evolution API - adicionar prefixo ev_
      const newKey = `ev_${key}`;
      
      // Se o valor for um objeto ou array, processar recursivamente
      if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        processed[newKey] = processEvolutionApiResponse(value, step);
      } else if (Array.isArray(value)) {
        processed[newKey] = value.map(item => processEvolutionApiResponse(item, step));
      } else {
        processed[newKey] = value;
      }
    }
  }
  
  // Log final para verificar se ev_qrcode está no resultado
  if (step === 'create_instance' && processed.ev_qrcode) {
    console.log('[processEvolutionApiResponse] ✅ ev_qrcode NO RESULTADO FINAL:', {
      ev_qrcode: processed.ev_qrcode,
      ev_qrcode_keys: Object.keys(processed.ev_qrcode),
      has_ev_base64: !!processed.ev_qrcode.ev_base64,
    });
  }
  
  return processed;
}

/**
 * Executa uma etapa do setup enviando para N8N
 */
export async function executeSetupStep(
  setupId: string,
  step: SetupStep,
  webhookUrl: string, // DEPRECATED: será ignorado, busca da configuração
  data: Record<string, any>,
  userId: string
): Promise<N8nWebhookResponse> {
  try {
    // Atualiza status para "processing"
    await updateStepStatus(setupId, step, 'processing');

    // ==========================================
    // ESTRUTURA PADRONIZADA DE PAYLOAD
    // Todos os envios para N8N seguem este formato
    // ==========================================
    
    // 1. Buscar dados do setup (step_create_data) e instância para obter dados da Evolution API
    const { data: setupData } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .select('step_create_data, instance_id, company_id')
      .eq('id', setupId)
      .single();
    
    const currentWebhookUrl = await getCurrentWebhookUrl(setupData?.company_id);
    if (!currentWebhookUrl) {
      throw new Error('Webhook N8N não configurado. Configure em Configurações → Integrações.');
    }
    
    const rawCreateData = setupData?.step_create_data || {};
    const { ev_qrcode, qr_code, qrcode, ...createData } = rawCreateData;
    const setupInstanceId = setupData?.instance_id || data.instance_id;
    const companyId = setupData?.company_id || data.company_id;
    
    // Buscar instance_name também da tabela de instâncias (fallback confiável)
    let instanceNameFromTable: string | null = null;
    if (setupInstanceId) {
      const { data: instanceData } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('instance_name')
        .eq('id', setupInstanceId)
        .maybeSingle();
      instanceNameFromTable = instanceData?.instance_name || null;
    }
    
    // 2. Buscar configuração global da Evolution API
    const { data: evolutionConfig } = await supabase
      .from('core_settings')
      .select('value')
      .eq('key', 'evolution_api_config')
      .maybeSingle();
    
    const globalConfig = evolutionConfig?.value as any;
    const serverUrl = globalConfig?.api_url || '';
    const apiKeyGlobal = globalConfig?.api_key || '';
    
    // 3. Extrair dados da Evolution API do step_create_data
    // IMPORTANTE: Os dados podem estar no nível raiz OU dentro de ev_instance (devido ao processEvolutionApiResponse)
    const evInstanceObj = createData.ev_instance || {};
    
    // Extrair campos da Evolution API (priorizar ev_instance, depois nível raiz)
    const instanceKey = createData.ev_hash || createData.ev_instance_key || null;
    const evInstanceId = evInstanceObj.ev_instanceId || evInstanceObj.instanceId || createData.ev_instance_id || null;
    const evStatus = evInstanceObj.ev_status || evInstanceObj.status || createData.ev_status || null;
    const evIntegration = evInstanceObj.ev_integration || evInstanceObj.integration || createData.ev_integration || null;
    const evWebhookWaBusiness = evInstanceObj.ev_webhookWaBusiness || evInstanceObj.webhookWaBusiness || createData.ev_webhook_wa_business || null;
    const evAccessTokenWaBusiness = evInstanceObj.ev_accessTokenWaBusiness || evInstanceObj.accessTokenWaBusiness || createData.ev_access_token_wa_business || '';
    
    // instance_name pode vir de várias fontes (prioridade):
    // 1. data passado explicitamente
    // 2. Tabela de instâncias (mais confiável)
    // 3. step_create_data.instance_name (nível raiz)
    // 4. ev_instance.ev_instanceName (dentro do objeto processado)
    // 5. ev_instance.instanceName (fallback)
    const instanceName = data.instance_name 
                       || instanceNameFromTable
                       || createData.instance_name 
                       || evInstanceObj.ev_instanceName 
                       || evInstanceObj.instanceName
                       || data.data?.instance_name 
                       || null;
    
    // 4. Montar estrutura padronizada de dados
    // TODOS os campos relacionados à Evolution API devem ter prefixo ev_
    // IMPORTANTE: Manter payload < 512 bytes para evitar preflight OPTIONS (que causa CORS)
    const actionType = data.data?.action_type || (step === 'create_instance' ? 'create_instance' : step);
    
    let evolutionData: Record<string, any> = {
      // Action type primeiro (sempre presente)
      action_type: actionType,
      
      // Configuração global da Evolution API (com prefixo ev_)
      ev_server_url: serverUrl,
      ev_api_key_global: apiKeyGlobal,
      
      // Instance name apenas (com prefixo ev_)
      // IMPORTANTE: Usar instance_name do createData se disponível, senão do data passado
      ev_instance_name: instanceName || null,
      
      // Campos individuais da Evolution API (com prefixo ev_)
      ev_instance_id: evInstanceId || data.instance_id || null,
      ev_instance_key: instanceKey,
    };
    
    // Adicionar campos adicionais SOMENTE quando necessários (para manter payload pequeno)
    // Para connection_state, só precisamos de: server_url, api_key, instance_name, instance_key
    if (actionType !== 'connection_state') {
      evolutionData.ev_status = evStatus;
      evolutionData.ev_integration = evIntegration;
      evolutionData.ev_webhook_wa_business = evWebhookWaBusiness;
      evolutionData.ev_access_token_wa_business = evAccessTokenWaBusiness || '';
    }
    
    // 7. Processar campos específicos do step atual
    if (data.data) {
      // Se já existe um campo data formatado, mesclar preservando a estrutura padrão
      // IMPORTANTE: Não sobrescrever campos que já foram montados (ev_server_url, ev_api_key_global, etc)
      // Remover action_type do data.data se existir (já foi definido como primeiro)
      const { action_type: actionTypeFromDataParam, ...dataWithoutActionType } = data.data;
      
      // Mesclar apenas campos que não existem em evolutionData OU campos que NÃO são da Evolution API
      // Preservar TODOS os campos da Evolution API já montados (não sobrescrever com null/undefined/vazio)
      Object.keys(dataWithoutActionType).forEach(key => {
        const value = dataWithoutActionType[key];
        
        // NÃO sobrescrever campos da Evolution API (ev_*) se já foram montados com valores válidos
        if (key.startsWith('ev_')) {
          const currentValue = evolutionData[key];
          // Só sobrescrever se:
          // 1. Campo não existe ainda em evolutionData, OU
          // 2. Valor atual é null/undefined/vazio E valor novo é válido
          if (!(key in evolutionData)) {
            // Campo não existe, adicionar
            evolutionData[key] = value;
          } else if ((currentValue === null || currentValue === undefined || currentValue === '') 
                     && (value !== null && value !== undefined && value !== '')) {
            // Campo existe mas está vazio, e valor novo é válido -> sobrescrever
            evolutionData[key] = value;
          }
          // Se currentValue já tem valor válido, preservar ele (não sobrescrever)
        } else if (key === 'instance_name' || key === 'company_id') {
          // Campos do nosso sistema: podem ser sobrescritos se valor for válido
          if (value !== null && value !== undefined) {
            evolutionData[key] = value;
            // Se instance_name foi passado e ev_instance_name está vazio, atualizar também
            if (key === 'instance_name' && (!evolutionData.ev_instance_name || evolutionData.ev_instance_name === null)) {
              evolutionData.ev_instance_name = value;
            }
          }
        } else {
          // Outros campos do nosso sistema: podem ser sobrescritos
          evolutionData[key] = value;
        }
      });
      
      // Se action_type foi passado explicitamente, usar ele (mas converter generate_qr para instance_connect)
      let finalActionType = step === 'create_instance' ? 'create_instance' : step;
      if (actionTypeFromDataParam) {
        finalActionType = actionTypeFromDataParam === 'generate_qr' ? 'instance_connect' : actionTypeFromDataParam;
      }
      
      // Garantir que action_type permanece como primeiro campo
      const { action_type: _currentActionTypeFromData, ...rest } = evolutionData;
      evolutionData = { action_type: finalActionType, ...rest };
    } else {
      // Se action_type foi passado explicitamente, usar ele (mas converter generate_qr para instance_connect)
      if (data.action_type) {
        evolutionData.action_type = data.action_type === 'generate_qr' ? 'instance_connect' : data.action_type;
      }
      
      // Adicionar settings se existir (com prefixo ev_)
      if (data.settings !== undefined) {
        evolutionData.ev_settings = data.settings;
      }
      
      // Adicionar webhook se existir (com prefixo ev_)
      if (data.webhook !== undefined) {
        evolutionData.ev_webhook = data.webhook;
      }
      
      // Campos de controle (não são da Evolution API, não precisam prefixo)
      const controlFields = ['days', 'import_media', 'import_all'];
      controlFields.forEach(field => {
        if (data[field] !== undefined) {
          evolutionData[field] = data[field];
        }
      });
      
      // Garantir que action_type permanece como primeiro campo (já foi definido anteriormente)
      const { action_type: currentActionType, ...rest } = evolutionData;
      const defaultActionType = step === 'create_instance' ? 'create_instance' : step;
      evolutionData = { 
        action_type: currentActionType || defaultActionType, 
        ...rest 
      };
    }
    
    // 8. Payload final com estrutura padronizada
    // QR Code já foi removido em createData (linha 621), então evolutionData não contém mais QR Code
    // IMPORTANTE: Manter payload < 512 bytes para evitar preflight OPTIONS
    const payload: N8nWebhookPayload = {
      // Nosso sistema (controle) - nível raiz
      action: step,
      instance_id: data.instance_id,
      
      // Evolution API (dados) - TODOS com prefixo ev_ quando aplicável
      // SEM QR CODE e SEM METADATA para manter payload pequeno (<512 bytes = sem preflight)
      data: {
        ...evolutionData,
        action_type: evolutionData.action_type || (step === 'create_instance' ? 'create_instance' : step),
      },
    };
    
    // Adicionar metadata SOMENTE para steps críticos (não para connection_state)
    if (evolutionData.action_type !== 'connection_state') {
      payload.metadata = {
        setup_id: setupId,
        timestamp: new Date().toISOString(),
        user_id: userId,
      };
    }
    
    // VALIDAÇÃO CRÍTICA: ev_instance_name é OBRIGATÓRIO para todos os steps exceto create_instance
    if (step !== 'create_instance' && !payload.data.ev_instance_name) {
      return {
        success: false,
        error: `Nome da instância não encontrado. Verifique se a instância foi criada corretamente. Step: ${step}`,
        data: null,
      };
    }

    // Envia para N8N usando URL ATUAL da configuração
    const response = await sendToN8n(currentWebhookUrl, payload);

    // Atualiza o status baseado na resposta
    let processedData = response.data;
    
    if (response.success) {
      // Para o step "create_instance", processar QR code se vier na resposta
      if (step === 'create_instance' && response.data) {
        const responseArray = Array.isArray(response.data) ? response.data : [response.data];
        const firstItem = responseArray[0];
        
        // Verificar se tem QR code no retorno da criação
        if (firstItem && firstItem.qrcode && (firstItem.qrcode.base64 || firstItem.qrcode.code)) {
          processedData = processEvolutionApiResponse(firstItem, step);
          
          if (processedData.ev_qrcode?.ev_base64) {
            processedData.qr_code = processedData.ev_qrcode.ev_base64;
          }
        } else {
          processedData = processEvolutionApiResponse(firstItem || response.data, step);
        }
      }
      // Para o step "connect", processar o retorno (pode ser QR code ou connection_state)
      else if (step === 'connect' && response.data) {
        // O retorno pode ser:
        // 1. QR code: [{ pairingCode, code, base64, count }]
        // 2. Connection state: [{ instance: { instanceName, state: "connecting" | "connected" } }]
        const responseArray = Array.isArray(response.data) 
          ? response.data 
          : (Array.isArray(response.data.data) ? response.data.data : [response.data]);
        
        const firstItem = responseArray[0];
        
        // Verificar se é QR code (tem base64 ou code)
        if (firstItem && (firstItem.base64 || firstItem.code)) {
          // Processar dados do QR code com prefixo ev_
          processedData = processEvolutionApiResponse(firstItem, step);
          // Manter qr_code para compatibilidade (aponta para ev_base64)
          if (processedData.ev_base64) {
            processedData.qr_code = processedData.ev_base64;
          }
        } 
        // Verificar se é connection_state (tem instance.state)
        else if (firstItem && firstItem.instance && firstItem.instance.state) {
          // Processar dados de connection_state
          processedData = processEvolutionApiResponse(firstItem, step);
          // Extrair state da estrutura instance.state e salvar como ev_state
          const connectionState = firstItem.instance.state;
          processedData.ev_state = connectionState;
          processedData.state = connectionState; // Compatibilidade
          
          // Se estiver conectado, também salvar como ev_status
          if (connectionState === 'connected' || connectionState === 'open') {
            processedData.ev_status = 'connected';
            processedData.status = 'connected'; // Compatibilidade
          }
        }
        // Fallback: processar qualquer outro formato
        else if (response.data) {
          processedData = processEvolutionApiResponse(response.data, step);
        }
      }
      // Para o step "find_contacts", processar array de contatos e salvar na tabela dedicada
      else if (step === 'find_contacts' && response.data) {
        // O retorno pode ser um array direto ou aninhado: [{ id, remoteJid, pushName, ... }]
        // Também pode vir como [[{...}]] (array de arrays do N8N)
        let contactsArray: any[] = [];
        
        if (Array.isArray(response.data)) {
          // Se é array, verificar se o primeiro item é um array (formato aninhado do N8N)
          if (response.data.length > 0 && Array.isArray(response.data[0])) {
            // Formato: [[{contact1}, {contact2}, ...]]
            contactsArray = response.data[0];
          } else {
            // Formato: [{contact1}, {contact2}, ...]
            contactsArray = response.data;
          }
        } else if (response.data.data && Array.isArray(response.data.data)) {
          // Formato: { data: [{contact1}, {contact2}, ...] }
          contactsArray = response.data.data;
        } else {
          // Tentar processar como objeto único
          contactsArray = [response.data];
        }
        
        if (!setupInstanceId || !companyId) {
          throw new Error('instance_id e company_id são obrigatórios para importar contatos');
        }
        
        // Buscar contatos existentes da tabela (não mais do JSONB)
        const { data: existingContacts } = await supabase
          .from('mod_comercial_atendimento_whatsapp_contacts')
          .select('*')
          .eq('instance_id', setupInstanceId)
          .eq('is_active', true);
        
        const existingContactsList = existingContacts || [];
        
        // Criar um Map usando ev_id como chave (IMPORTANTE: usa ID da Evolution, não JID)
        const existingContactsMap = new Map<string, any>();
        existingContactsList.forEach((contact: any) => {
          if (contact.ev_id) {
            existingContactsMap.set(contact.ev_id, contact);
          }
        });
        
        const now = new Date().toISOString();
        const foundEvIds = new Set<string>();
        let updatedCount = 0;
        let addedCount = 0;
        let reactivatedCount = 0;
        
        // Atualizar progresso inicial
        await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .update({
            import_progress: 0,
            import_progress_current: 0,
            import_progress_total: contactsArray.length,
          })
          .eq('id', setupId);
        
        // OTIMIZAÇÃO: Separar contatos para UPDATE (um por um) vs INSERT (em batch)
        console.log('[n8nSetupService] 📇 Iniciando processamento de', contactsArray.length, 'contatos...');
        
        const contactsToInsert: any[] = [];
        const contactsToUpdate: { id: string; data: any }[] = [];
        
        // Primeira passada: classificar contatos entre novos e existentes
        for (let i = 0; i < contactsArray.length; i++) {
          const contact = contactsArray[i];
          
          if (!contact || typeof contact !== 'object' || !contact.id) {
            console.warn(`[n8nSetupService] ⚠️ Contato ${i + 1}/${contactsArray.length} inválido ignorado:`, contact);
            continue;
          }
          
          const evId = contact.id;
          foundEvIds.add(evId);
          
          const contactData: any = {
            ev_id: evId,
            ev_remote_jid: contact.remoteJid || null,
            ev_push_name: contact.pushName || null,
            ev_profile_pic_url: contact.profilePicUrl || null,
            ev_instance_id: contact.instanceId || null,
            ev_is_group: contact.isGroup || false,
            ev_is_saved: contact.isSaved || false,
            ev_type: contact.type || null,
            ev_created_at: contact.createdAt || null,
            ev_updated_at: contact.updatedAt || null,
            last_seen_at: now,
          };
          
          const existingContact = existingContactsMap.get(evId);
          
          if (existingContact) {
            // Contato existe - adicionar à lista de updates
            const isReactivation = !existingContact.is_active;
            if (isReactivation) {
              reactivatedCount++;
            } else {
              updatedCount++;
            }
            
            contactsToUpdate.push({
              id: existingContact.id,
              data: {
                ...contactData,
                is_active: true,
                deleted_at: null,
              }
            });
          } else {
            // Contato novo - adicionar à lista de inserts
            addedCount++;
            contactsToInsert.push({
              ...contactData,
              instance_id: setupInstanceId,
              company_id: companyId,
              is_active: true,
              import_source: 'evolution_api',
              created_by: userId,
            });
          }
        }
        
        // Segunda passada: Salvar contatos em batches (MUITO MAIS RÁPIDO)
        console.log('[n8nSetupService] 💾 Salvando contatos:', {
          toInsert: contactsToInsert.length,
          toUpdate: contactsToUpdate.length,
        });
        
        // INSERT em batches de 100 (muito mais eficiente)
        const insertBatchSize = 100;
        for (let i = 0; i < contactsToInsert.length; i += insertBatchSize) {
          const batch = contactsToInsert.slice(i, i + insertBatchSize);
          
          const { error: insertError } = await supabase
            .from('mod_comercial_atendimento_whatsapp_contacts')
            .insert(batch);
          
          if (insertError) {
            console.error(`[n8nSetupService] ❌ Erro ao inserir batch ${i}-${i + batch.length}:`, insertError);
          }
          
          // Atualizar progresso
          const progressCurrent = i + batch.length + contactsToUpdate.length;
          const progressPercent = Math.round((progressCurrent / contactsArray.length) * 100);
          
          await supabase
            .from('mod_comercial_atendimento_whatsapp_n8n_setup')
            .update({
              import_progress: progressPercent,
              import_progress_current: progressCurrent,
              import_progress_total: contactsArray.length,
            })
            .eq('id', setupId);
          
          console.log(`[n8nSetupService] ✅ Inseridos ${Math.min(i + insertBatchSize, contactsToInsert.length)}/${contactsToInsert.length} novos contatos (${progressPercent}%)...`);
        }
        
        // UPDATE em batches de 50 (updates são mais lentos que inserts)
        const updateBatchSize = 50;
        for (let i = 0; i < contactsToUpdate.length; i += updateBatchSize) {
          const batch = contactsToUpdate.slice(i, i + updateBatchSize);
          
          // Fazer updates em paralelo dentro do batch
          await Promise.all(
            batch.map(({ id, data }) =>
              supabase
                .from('mod_comercial_atendimento_whatsapp_contacts')
                .update(data)
                .eq('id', id)
            )
          );
          
          // Atualizar progresso
          const progressCurrent = contactsToInsert.length + i + batch.length;
          const progressPercent = Math.round((progressCurrent / contactsArray.length) * 100);
          
          await supabase
            .from('mod_comercial_atendimento_whatsapp_n8n_setup')
            .update({
              import_progress: progressPercent,
              import_progress_current: progressCurrent,
              import_progress_total: contactsArray.length,
            })
            .eq('id', setupId);
          
          console.log(`[n8nSetupService] ✅ Atualizados ${Math.min(i + updateBatchSize, contactsToUpdate.length)}/${contactsToUpdate.length} contatos existentes (${progressPercent}%)...`);
        }
        
        // IMPORTANTE: NÃO marcar contatos como inativos durante importação normal
        // O N8N pode retornar apenas uma parte dos contatos (limite/paginação)
        // Só marcar como inativo se tivermos certeza de que recebemos TODOS os contatos
        // Por segurança, vamos apenas atualizar/adicionar os que vieram, sem deletar os outros
        let deletedCount = 0;
        
        // VERIFICAÇÃO: Só marcar como inativo se recebemos uma quantidade significativa
        // Isso evita deletar contatos quando o N8N retorna apenas uma amostra
        const shouldMarkInactive = contactsArray.length >= 500; // Se recebemos pelo menos 500, assumir que é uma lista completa
        
        if (shouldMarkInactive) {
          // Apenas se recebemos uma quantidade grande, assumir que é a lista completa
          for (const existingContact of existingContactsList) {
            if (!foundEvIds.has(existingContact.ev_id)) {
              deletedCount++;
              
              const { error: deleteError } = await supabase
                .from('mod_comercial_atendimento_whatsapp_contacts')
                .update({
                  is_active: false,
                  deleted_at: now,
                })
                .eq('id', existingContact.id);
              
              if (deleteError) {
                console.error('[n8nSetupService] ❌ Erro ao marcar contato como inativo:', deleteError, existingContact.id);
              }
            }
          }
        } else {
          // Se recebemos poucos contatos (< 500), não marcar outros como inativos
          // Provavelmente é uma importação parcial ou há limite no N8N
          console.warn(`[n8nSetupService] ⚠️ Recebidos apenas ${contactsArray.length} contatos. Não marcando outros como inativos para evitar perda de dados.`);
        }
        
        // Buscar total atualizado de contatos ativos
        const { count: activeContactsCount } = await supabase
          .from('mod_comercial_atendimento_whatsapp_contacts')
          .select('*', { count: 'exact', head: true })
          .eq('instance_id', setupInstanceId)
          .eq('is_active', true);
        
        const totalActive = activeContactsCount || 0;
        const totalFromApi = contactsArray.length;
        const finalTotal = Math.max(totalFromApi, totalActive);
        
        // Criar processedData com apenas metadados (não mais os contatos completos)
        processedData = {
          total: finalTotal,
          imported: totalActive,
          updated: updatedCount,
          added: addedCount,
          deleted: deletedCount,
          reactivated: reactivatedCount,
          from_api: totalFromApi,
        };
      }
      else if (response.data) {
        // Para todos os outros steps, processar dados da Evolution API
        processedData = processEvolutionApiResponse(response.data, step);
      }
      
      // IMPORTANTE: Para o step "connect", o status só deve ser "completed" se realmente estiver conectado
      // Se apenas gerou o QR code, mantém como "processing" (aguardando conexão)
      let stepStatus: StepStatus = 'completed';
      
      if (step === 'connect') {
        // Verificar se a instância está realmente conectada
        // Pode vir como ev_state, ev_status, state, ou status
        const connectionState = processedData?.ev_state || processedData?.ev_status || processedData?.state || processedData?.status;
        
        if (connectionState === 'connected' || connectionState === 'open') {
          stepStatus = 'completed';
        } else {
          stepStatus = 'processing';
        }
      }
      
      await updateStepStatus(setupId, step, stepStatus, processedData);
      
      // Para o step "connect", também salvar o QR code em step_connect_qr_code
      if (step === 'connect' && processedData.qr_code) {
        const { error: qrError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .update({
            step_connect_qr_code: processedData.qr_code,
          })
          .eq('id', setupId);
        
        if (qrError) {
          console.error('[n8nSetupService] Error saving QR code:', qrError);
        } else {
          console.log('[n8nSetupService] ✅ QR code salvo no banco de dados');
        }
      }

      // Para o step "find_contacts", atualizar totais no banco (contatos já foram salvos na tabela)
      if (step === 'find_contacts' && processedData?.total !== undefined) {
        const finalTotal = processedData.total || 0;
        const totalImported = processedData.imported || 0;
        
        // Atualizar no banco de dados do setup (apenas metadados/estatísticas)
        const { error: contactsError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .update({
            step_contacts_total: finalTotal,
            step_contacts_imported: totalImported,
            step_contacts_data: processedData, // Metadados: updated, added, deleted, reactivated
            import_progress: 100, // Finalizar progresso
            import_progress_current: processedData.from_api || 0,
            import_progress_total: processedData.from_api || 0,
          })
          .eq('id', setupId);
        
        if (contactsError) {
          console.error('[n8nSetupService] Error updating contacts totals:', contactsError);
        } else {
          console.log('[n8nSetupService] ✅ Contatos totals atualizados no banco:', {
            total: finalTotal,
            imported: totalImported,
            updated: processedData.updated || 0,
            added: processedData.added || 0,
            deleted: processedData.deleted || 0,
            reactivated: processedData.reactivated || 0,
          });
        }
      }
    } else {
      await updateStepStatus(setupId, step, 'failed', undefined, response.error);
    }

    // Retornar resposta com dados processados
    return {
      ...response,
      data: processedData,
    };
  } catch (error: any) {
    console.error('[n8nSetupService] Error executing setup step:', error);
    await updateStepStatus(setupId, step, 'failed', undefined, error.message);
    
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Cancela um processo de setup e deleta a instância no Evolution API
 * Retorna true se foi bem-sucedido
 */
export async function cancelSetup(
  setupId: string,
  webhookUrl: string, // DEPRECATED: será ignorado, busca da configuração
  instanceId: string | null,
  instanceName: string | null,
  companyId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const currentWebhookUrl = await getCurrentWebhookUrl(companyId);

    // 1. Buscar dados completos do setup (step_create_data)
    const { data: setupData } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .select('step_create_data')
      .eq('id', setupId)
      .single();

    const createData = setupData?.step_create_data || {};
    
    // IMPORTANTE: Os dados podem estar no nível raiz OU dentro de ev_instance (devido ao processEvolutionApiResponse)
    const evInstanceObj = createData.ev_instance || {};
    
    // 2. Buscar configuração global da Evolution API (api_key_global e server_url)
    const { data: evolutionConfig } = await supabase
      .from('core_settings')
      .select('value')
      .eq('key', 'evolution_api_config')
      .maybeSingle();

    const globalConfig = evolutionConfig?.value as any;
    const serverUrl = globalConfig?.api_url || '';
    const apiKeyGlobal = globalConfig?.api_key || '';

    // 3. Extrair dados da Evolution API do step_create_data
    // Priorizar ev_instance, depois nível raiz
    const instanceKey = createData.ev_hash || createData.ev_instance_key || null;
    const evInstanceId = evInstanceObj.ev_instanceId || evInstanceObj.instanceId || createData.ev_instance_id || instanceId || null;
    const evStatus = evInstanceObj.ev_status || evInstanceObj.status || createData.ev_status || null;
    const evIntegration = evInstanceObj.ev_integration || evInstanceObj.integration || createData.ev_integration || null;
    const evWebhookWaBusiness = evInstanceObj.ev_webhookWaBusiness || evInstanceObj.webhookWaBusiness || createData.ev_webhook_wa_business || null;
    const evAccessTokenWaBusiness = evInstanceObj.ev_accessTokenWaBusiness || evInstanceObj.accessTokenWaBusiness || createData.ev_access_token_wa_business || '';
    
    // instance_name: priorizar parâmetro, depois step_create_data
    const finalInstanceName = instanceName 
                             || createData.instance_name 
                             || evInstanceObj.ev_instanceName 
                             || evInstanceObj.instanceName
                             || null;

    // 4. Preparar payload para deletar instância no Evolution API
    // Seguindo a estrutura padronizada (mesma de todos os steps)
    const payload: N8nWebhookPayload = {
      action: 'delete_instance',
      instance_id: instanceId,
      metadata: {
        setup_id: setupId,
        timestamp: new Date().toISOString(),
        user_id: userId,
      },
      data: {
        // Action type primeiro (sempre presente)
        action_type: 'delete_instance',
        
        // Configuração global da Evolution API (com prefixo ev_)
        ev_server_url: serverUrl,
        ev_api_key_global: apiKeyGlobal,
        
        // Instance name apenas (com prefixo ev_)
        ev_instance_name: finalInstanceName,
        
        // Campos individuais da Evolution API (com prefixo ev_)
        ev_instance_id: evInstanceId || instanceId,
        ev_instance_key: instanceKey,
        ev_status: evStatus || 'close',
        ev_integration: evIntegration || null,
        ev_webhook_wa_business: evWebhookWaBusiness,
        ev_access_token_wa_business: evAccessTokenWaBusiness || '',
      },
    };

    // Enviar para N8N usando URL ATUAL da configuração (se disponível)
    let deleteSuccess = false;
    
    if (currentWebhookUrl) {
      const response = await sendToN8n(currentWebhookUrl, payload);
      
      if (response.success && response.data) {
        let responseData = response.data;
        
        if (Array.isArray(response.data)) {
          responseData = response.data[0];
          if (Array.isArray(responseData)) {
            responseData = responseData[0];
          }
        }
        
        if (responseData?.status === 'SUCCESS' && responseData?.error === false) {
          deleteSuccess = true;
        } else if (responseData?.response?.message === 'Instance deleted') {
          deleteSuccess = true;
        } else if (responseData?.message === 'Instance deleted') {
          deleteSuccess = true;
        }
      }
    }

    // IMPORTANTE: Se não há instanceId, deletar apenas do banco
    if (!instanceId || !instanceName) {
      // Deletar logs primeiro (FK depende de setup)
      await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_logs')
        .delete()
        .eq('setup_id', setupId);

      // Deletar setup
      const { error: deleteSetupError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .delete()
        .eq('id', setupId);

      if (deleteSetupError) {
        console.error('[n8nSetupService] Error deleting setup:', deleteSetupError);
        return {
          success: false,
          error: `Erro ao limpar setup do banco: ${deleteSetupError.message}`,
        };
      }

      return { success: true };
    }
    
    // Se delete foi bem-sucedido no Evolution API, deletar tudo do banco
    if (deleteSuccess) {
      // Deletar logs primeiro (FK depende de setup)
      const { error: deleteLogsError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_logs')
        .delete()
        .eq('setup_id', setupId);

      if (deleteLogsError) {
        console.error('[n8nSetupService] Error deleting logs:', deleteLogsError);
        // Continuar mesmo se falhar em deletar logs
      }

      // IMPORTANTE: Deletar instância ANTES do setup (FK pode impedir)
      if (instanceId) {
        const { error: deleteInstanceError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .delete()
          .eq('id', instanceId);

        if (deleteInstanceError) {
          if (deleteInstanceError.code === '42501') {
            console.error('[n8nSetupService] ❌ PERMISSÃO NEGADA para deletar instância. Verifique se o usuário é admin.');
            console.error('[n8nSetupService] Error details:', deleteInstanceError);
          } else {
            console.error('[n8nSetupService] Error deleting instance:', deleteInstanceError);
          }
          // Continuar mesmo se falhar
        }
      }

      // Deletar setup por último
      const { error: deleteSetupError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .delete()
        .eq('id', setupId);

      if (deleteSetupError) {
        console.error('[n8nSetupService] Error deleting setup:', deleteSetupError);
        return {
          success: false,
          error: `Instância deletada no Evolution, mas erro ao limpar banco: ${deleteSetupError.message}`,
        };
      }

      return { success: true };
    } else {
      // Se não conseguiu deletar no Evolution API, ainda assim tentar limpar o banco
      // Deletar logs
      await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_logs')
        .delete()
        .eq('setup_id', setupId);

      // Deletar instância
      if (instanceId) {
        const { error: deleteInstanceError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .delete()
          .eq('id', instanceId);
        
        if (deleteInstanceError) {
          if (deleteInstanceError.code === '42501') {
            console.error('[n8nSetupService] ❌ PERMISSÃO NEGADA para deletar instância. Verifique se o usuário é admin.');
          } else if (deleteInstanceError.code !== 'PGRST116') {
            console.error('[n8nSetupService] Error deleting instance (fallback):', deleteInstanceError);
          }
        }
      }

      // Deletar setup
      const { error: deleteSetupError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .delete()
        .eq('id', setupId);

      if (deleteSetupError) {
        return {
          success: false,
          error: `Falha ao deletar no Evolution API e erro ao limpar banco: ${deleteSetupError.message}`,
        };
      }

      return {
        success: true,
        error: 'Instância não foi deletada no Evolution API, mas o setup foi limpo do banco.',
      };
    }
  } catch (error: any) {
    console.error('[n8nSetupService] Error canceling setup:', error);
    return {
      success: false,
      error: error.message || 'Erro desconhecido ao cancelar setup',
    };
  }
}

// ==========================================
// LOGGING
// ==========================================

interface LogN8nRequestParams {
  setup_id?: string;
  instance_id?: string;
  action_type: SetupStep;
  request_payload: any;
  response_payload?: any;
  status_code: number;
  success: boolean;
  error_message?: string;
  duration_ms: number;
}

/**
 * Registra uma chamada ao N8N no log
 */
async function logN8nRequest(params: LogN8nRequestParams) {
  try {
    const { error } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_logs')
      .insert({
        setup_id: params.setup_id,
        instance_id: params.instance_id,
        action_type: params.action_type,
        request_payload: params.request_payload,
        response_payload: params.response_payload,
        status_code: params.status_code,
        success: params.success,
        error_message: params.error_message,
        duration_ms: params.duration_ms,
      });

    if (error) {
      console.error('[n8nSetupService] Error logging request:', error);
    }
  } catch (error: any) {
    console.error('[n8nSetupService] Error logging request:', error);
  }
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

/**
 * Calcula o progresso do setup (0-100%)
 */
export function calculateSetupProgress(setup: any): number {
  const steps: SetupStep[] = ['create_instance', 'settings', 'webhooks', 'connect', 'find_contacts', 'import_messages'];
  const totalSteps = steps.length;
  let completedSteps = 0;

  for (const step of steps) {
    // Mapear IDs de etapas para nomes de campos no banco
    const stepIdToDbField: Record<string, string> = {
      'create_instance': 'create',
      'settings': 'settings',
      'webhooks': 'webhooks',
      'connect': 'connect',
      'find_contacts': 'contacts',
      'import_messages': 'messages',
    };
    
    const dbStepKey = stepIdToDbField[step] || step;
    const status = setup[`step_${dbStepKey}_status`];
    if (status === 'completed') {
      completedSteps++;
    }
  }

  return Math.round((completedSteps / totalSteps) * 100);
}

/**
 * Verifica se todas as etapas foram concluídas
 */
export function areAllStepsCompleted(setup: any): boolean {
  const steps: SetupStep[] = ['create_instance', 'settings', 'webhooks', 'connect', 'find_contacts', 'import_messages'];
  
  // Mapear IDs de etapas para nomes de campos no banco
  const stepIdToDbField: Record<string, string> = {
    'create_instance': 'create',
    'settings': 'settings',
    'webhooks': 'webhooks',
    'connect': 'connect',
    'find_contacts': 'contacts',
    'import_messages': 'messages',
  };
  
  return steps.every(step => {
    const dbStepKey = stepIdToDbField[step] || step;
    const status = setup[`step_${dbStepKey}_status`];
    return status === 'completed';
  });
}

/**
 * Retorna a próxima etapa pendente ou null se todas estiverem concluídas
 */
export function getNextPendingStep(setup: any): SetupStep | null {
  const stepOrder: SetupStep[] = ['create_instance', 'settings', 'webhooks', 'connect', 'find_contacts', 'import_messages'];

  // Mapear IDs de etapas para nomes de campos no banco
  const stepIdToDbField: Record<string, string> = {
    'create_instance': 'create',
    'settings': 'settings',
    'webhooks': 'webhooks',
    'connect': 'connect',
    'find_contacts': 'contacts',
    'import_messages': 'messages',
  };

  for (const step of stepOrder) {
    const dbStepKey = stepIdToDbField[step] || step;
    const status = setup[`step_${dbStepKey}_status`];
    if (status !== 'completed') {
      return step;
    }
  }

  return null;
}
