/**
 * Serviço para comunicação com N8N no processo de setup de instâncias WhatsApp
 * 
 * Este serviço gerencia todas as etapas do processo de criação e configuração
 * de instâncias WhatsApp via Evolution API através do N8N.
 */

import { supabase } from '@/integrations/supabase/client';
import { getAllSupabaseCredentials } from '@/core/systems/database/helpers/getSupabaseCredentials';

export type SetupStep = 
  | 'create' 
  | 'connect' 
  | 'settings' 
  | 'webhooks' 
  | 'import_contacts' 
  | 'import_messages'
  | 'find_contacts';

export type StepStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface N8nSetupConfig {
  webhookUrl: string;
  apiKey?: string;
}

export interface StepData {
  [key: string]: any;
}

export interface N8nWebhookPayload {
  action: SetupStep;
  instance_id: string;
  instance_name: string;
  hub_company_id: string; // ✅ Usar hub_company_id em vez de company_id
  data: StepData;
  metadata: {
    setup_id: string;
    timestamp: string;
    user_id: string;
  };
}

export interface N8nWebhookResponse {
  success: boolean;
  data?: any;
  error?: string;
  message?: string;
}

// Payload formatado para N8N (formato esperado pelo webhook)
// O N8N recebe o payload em $json.body, então enviamos { data: {...} }
// que fica disponível como $json.body.data.*
export interface N8nWebhookPayloadFormatted {
  data: {
    action_type: string;
    ev_instance_name: string;
    instance_id?: string;
    hub_company_id?: string;
    server_url?: string;
    api_key_global?: string;
    supabase: {
      url: string;
      api_url: string;
      rest_url: string;
      meta_url: string;
      auth_url: string;
      storage_url: string;
      functions_url: string;
      realtime_url: string;
      key: string;
      anon_key: string;
      service_role_key?: string | null;
      publishable_key?: string | null;
      secret_key?: string | null;
      login?: string | null;
      password?: string | null;
      database_password?: string | null;
      project_ref: string;
      project_id: string;
      region?: string | null;
      environment?: string;
    };
    [key: string]: any; // Para dados adicionais de cada etapa
  };
}

/**
 * Cria um novo processo de setup no banco de dados
 */
export async function createSetupProcess(
  instanceId: string,
  companyId: string,
  webhookUrl: string,
  userId: string
): Promise<string> {
  // Log para debug
  console.log('[n8nSetupService] Criando setup process:', {
    instanceId,
    companyId,
    webhookUrl: webhookUrl?.substring(0, 50) + '...',
    userId
  });

  // Inserir com ambos os campos para compatibilidade até a migração ser aplicada
  // Após a migração, company_id será nullable e podemos remover
  const insertData: any = {
    instance_id: instanceId,
    hub_company_id: companyId, // ✅ Padrão multi-tenant (principal)
    company_id: companyId, // ⚠️ Temporário: manter até migração ser aplicada
    n8n_webhook_url: webhookUrl,
    created_by: userId,
    overall_status: 'not_started',
    step_create_status: 'pending',
    step_connect_status: 'pending',
    step_settings_status: 'pending',
    step_webhooks_status: 'pending',
    step_contacts_status: 'pending',
    step_messages_status: 'pending',
  };

  const { data, error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_n8n_setup')
    .insert(insertData)
    .select('id')
    .single();

  if (error) {
    console.error('[n8nSetupService] Erro ao criar setup:', {
      error,
      errorMessage: error.message,
      errorCode: error.code,
      errorDetails: error.details,
      companyId,
      instanceId
    });
    throw new Error(`Erro ao criar setup: ${error.message}`);
  }

  console.log('[n8nSetupService] ✅ Setup criado com sucesso:', data.id);
  return data.id;
}

/**
 * Busca um processo de setup existente
 */
export async function getSetupProcess(setupId: string) {
  const { data, error } = await supabase
    .from('mod_comercial_atendimento_whatsapp_n8n_setup')
    .select('*')
    .eq('id', setupId)
    .single();

  if (error) {
    throw new Error(`Erro ao buscar setup: ${error.message}`);
  }

  return data;
}

/**
 * Atualiza o status de uma etapa específica
 */
export async function updateStepStatus(
  setupId: string,
  step: SetupStep,
  status: StepStatus,
  data?: StepData,
  error?: string
) {
  const stepFieldMap: Record<SetupStep, string> = {
    create: 'step_create',
    connect: 'step_connect',
    settings: 'step_settings',
    webhooks: 'step_webhooks',
    import_contacts: 'step_contacts',
    import_messages: 'step_messages',
    find_contacts: 'step_contacts', // find_contacts usa step_contacts
  };

  const stepPrefix = stepFieldMap[step];
  const updateData: any = {
    [`${stepPrefix}_status`]: status,
    [`${stepPrefix}_completed_at`]: status === 'completed' ? new Date().toISOString() : null,
    [`${stepPrefix}_error`]: error || null,
    updated_at: new Date().toISOString(),
  };

  // Atualizar dados específicos da etapa
  if (data) {
    if (step === 'connect' && data.qr_code) {
      updateData.step_connect_qr_code = data.qr_code;
    }
    updateData[`${stepPrefix}_data`] = data;
  }

  const { error: updateError } = await supabase
    .from('mod_comercial_atendimento_whatsapp_n8n_setup')
    .update(updateData)
    .eq('id', setupId);

  if (updateError) {
    throw new Error(`Erro ao atualizar status: ${updateError.message}`);
  }

  // Atualizar status geral
  await updateOverallStatus(setupId);
}

/**
 * Atualiza o status geral do setup
 */
export async function updateOverallStatus(setupId: string) {
  const setup = await getSetupProcess(setupId);
  
  const steps: SetupStep[] = ['create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'];
  const statuses = steps.map(step => {
    const stepFieldMap: Record<SetupStep, string> = {
      create: 'step_create_status',
      connect: 'step_connect_status',
      settings: 'step_settings_status',
      webhooks: 'step_webhooks_status',
      import_contacts: 'step_contacts_status',
      import_messages: 'step_messages_status',
      find_contacts: 'step_contacts_status',
    };
    return (setup as any)[stepFieldMap[step]] as StepStatus;
  });

  const allCompleted = statuses.every(s => s === 'completed');
  const hasFailed = statuses.some(s => s === 'failed');
  const hasProcessing = statuses.some(s => s === 'processing');
  const hasPending = statuses.some(s => s === 'pending');

  let overallStatus: 'not_started' | 'in_progress' | 'completed' | 'failed';
  if (allCompleted) {
    overallStatus = 'completed';
  } else if (hasFailed) {
    overallStatus = 'failed';
  } else if (hasProcessing || hasPending) {
    overallStatus = 'in_progress';
  } else {
    overallStatus = 'not_started';
  }

  await supabase
    .from('mod_comercial_atendimento_whatsapp_n8n_setup')
    .update({
      overall_status: overallStatus,
      completed_at: overallStatus === 'completed' ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', setupId);
}

/**
 * Substitui variáveis dinâmicas no template do payload
 */
function replaceVariables(
  template: any,
  variables: Record<string, any>
): any {
  if (typeof template === 'string') {
    // Substituir variáveis no formato {{variable}} ou {{table.column}}
    return template.replace(/\{\{([^}]+)\}\}/g, (match, variable) => {
      const trimmed = variable.trim();
      
      // Tentar buscar no objeto de variáveis
      if (variables[trimmed]) {
        return variables[trimmed];
      }
      
      // Tentar buscar campo do banco no formato table.column
      const [table, column] = trimmed.split('.');
      if (table && column && variables[`${table}_${column}`]) {
        return variables[`${table}_${column}`];
      }
      
      // Se não encontrar, retornar a variável original (será substituída depois)
      return match;
    });
  } else if (Array.isArray(template)) {
    return template.map(item => replaceVariables(item, variables));
  } else if (template && typeof template === 'object') {
    const result: any = {};
    for (const [key, value] of Object.entries(template)) {
      result[key] = replaceVariables(value, variables);
    }
    return result;
  }
  return template;
}

/**
 * Busca configuração de payload salva para uma ação específica
 */
async function getPayloadConfig(actionType: string): Promise<any | null> {
  try {
    console.log('[n8nSetupService] 🔍 Buscando configuração de payload para:', actionType);
    
    const { data: config, error } = await supabase
      .from('core_n8n_webhook_payload_configs')
      .select('payload_template, description, is_active')
      .eq('action_type', actionType)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      // Se a tabela não existir ou houver erro, retornar null (usar formato padrão)
      if (error.code === 'PGRST116' || error.code === '42P01' || error.code === 'PGRST301') {
        console.log('[n8nSetupService] ⚠️ Tabela de configurações não encontrada ou acesso negado, usando formato padrão');
        return null;
      }
      console.warn('[n8nSetupService] ⚠️ Erro ao buscar configuração de payload:', error);
      return null;
    }

    if (config?.payload_template) {
      console.log('[n8nSetupService] ✅ Configuração encontrada:', {
        action_type: actionType,
        description: config.description,
        has_template: !!config.payload_template,
        template_keys: Object.keys(config.payload_template || {}),
      });
      return config.payload_template;
    }

    console.log('[n8nSetupService] ℹ️ Nenhuma configuração ativa encontrada para:', actionType);
    return null;
  } catch (error) {
    console.warn('[n8nSetupService] ⚠️ Erro ao buscar configuração de payload:', error);
    return null;
  }
}

/**
 * Formata payload interno para o formato esperado pelo N8N
 */
async function formatPayloadForN8n(
  payload: N8nWebhookPayload
): Promise<N8nWebhookPayloadFormatted> {
  // Buscar credenciais do Supabase
  const supabaseCreds = await getAllSupabaseCredentials();

  // Buscar configuração da Evolution API (server_url e api_key_global)
  let evolutionServerUrl = 'https://evo.chatprospero.com.br'; // Default
  let evolutionApiKey = ''; // Default

  try {
    // Buscar configuração da Evolution API no banco
    // Tentar primeiro com hub_company_id
    let { data: evolutionConfig } = await supabase
      .from('integration_configs')
      .select('config_data')
      .eq('integration_type', 'evolution')
      .eq('hub_company_id', payload.hub_company_id)
      .eq('is_active', true)
      .maybeSingle();

    // Se não encontrar, tentar sem filtro de company (configuração global)
    if (!evolutionConfig) {
      const { data: globalConfig } = await supabase
        .from('integration_configs')
        .select('config_data')
        .eq('integration_type', 'evolution')
        .eq('is_active', true)
        .maybeSingle();
      evolutionConfig = globalConfig;
    }

    // Tentar também com 'evolution_api' como tipo
    if (!evolutionConfig) {
      const { data: altConfig } = await supabase
        .from('integration_configs')
        .select('config_data')
        .eq('integration_type', 'evolution_api')
        .eq('hub_company_id', payload.hub_company_id)
        .eq('is_active', true)
        .maybeSingle();
      evolutionConfig = altConfig;
    }

    // Tentar também em core_settings (sistema antigo)
    if (!evolutionConfig) {
      const { data: settingsData } = await supabase
        .from('core_settings')
        .select('value')
        .eq('key', 'evolution_api_config')
        .maybeSingle();
      
      if (settingsData?.value) {
        const config = settingsData.value as any;
        if (config.enabled && config.api_url && config.api_key) {
          evolutionServerUrl = config.api_url;
          evolutionApiKey = config.api_key;
          console.log('[n8nSetupService] ✅ Configuração Evolution API encontrada em core_settings');
        }
      }
    }

    if (evolutionConfig?.config_data) {
      evolutionServerUrl = evolutionConfig.config_data.server_url 
        || evolutionConfig.config_data.api_url 
        || evolutionConfig.config_data.url 
        || evolutionServerUrl;
      evolutionApiKey = evolutionConfig.config_data.api_key_global
        || evolutionConfig.config_data.api_key 
        || evolutionConfig.config_data.apiKey 
        || evolutionApiKey;
      
      console.log('[n8nSetupService] ✅ Configuração Evolution API encontrada:', {
        server_url: evolutionServerUrl?.substring(0, 30) + '...',
        has_api_key: !!evolutionApiKey,
        api_key_length: evolutionApiKey?.length || 0
      });
    }

    // Fallback para variáveis de ambiente se não encontrar no banco
    if (!evolutionServerUrl || evolutionServerUrl === 'https://evo.chatprospero.com.br') {
      evolutionServerUrl = import.meta.env.VITE_EVOLUTION_API_URL || evolutionServerUrl;
    }
    if (!evolutionApiKey) {
      evolutionApiKey = import.meta.env.VITE_EVOLUTION_API_KEY || evolutionApiKey;
    }

    if (!evolutionApiKey) {
      console.warn('[n8nSetupService] ⚠️ API Key da Evolution API não encontrada! Verifique a configuração.');
    }
  } catch (error) {
    console.warn('[n8nSetupService] Erro ao buscar configuração Evolution API, usando defaults:', error);
  }

  // Mapear action para action_type (formato esperado pelo N8N)
  const actionTypeMap: Record<SetupStep, string> = {
    create: 'create_instance', // N8N espera 'create_instance'
    connect: 'instance_connect', // N8N espera 'instance_connect'
    settings: 'settings', // Manter genérico
    webhooks: 'webhooks', // Manter genérico
    import_contacts: 'find_contacts', // N8N usa 'find_contacts' para importar contatos
    import_messages: 'import_messages', // N8N espera 'import_messages'
    find_contacts: 'find_contacts', // N8N espera 'find_contacts'
  };

  const actionType = actionTypeMap[payload.action] || payload.action;

  // Tentar buscar configuração salva para esta ação
  const savedConfig = await getPayloadConfig(actionType);
  
  // Preparar variáveis para substituição
  const variables: Record<string, any> = {
    // Variáveis especiais
    instance_id: payload.instance_id,
    instance_name: payload.instance_name,
    company_id: payload.hub_company_id,
    hub_company_id: payload.hub_company_id,
    user_id: payload.metadata?.user_id,
    setup_id: payload.metadata?.setup_id,
    timestamp: new Date().toISOString(),
    // Evolution API
    server_url: evolutionServerUrl,
    api_key_global: evolutionApiKey,
    // Supabase (para uso em variáveis)
    supabase_url: supabaseCreds.url,
    supabase_project_ref: supabaseCreds.project_ref,
    // Dados adicionais do payload
    ...payload.data,
  };

  // Se houver configuração salva, usar ela como base
  let basePayload: any;
  if (savedConfig) {
    console.log('[n8nSetupService] ✅ Usando configuração salva para ação:', actionType);
    // Substituir variáveis no template salvo
    basePayload = replaceVariables(savedConfig, variables);
    
    // Garantir que action_type está correto (não permitir sobrescrever)
    if (!basePayload.action_type || basePayload.action_type !== actionType) {
      basePayload.action_type = actionType;
    }
    
    // Mesclar dados adicionais do payload (mas não sobrescrever campos essenciais)
    if (payload.data && Object.keys(payload.data).length > 0) {
      const { action_type: _, ...dataWithoutActionType } = payload.data;
      basePayload = {
        ...basePayload,
        ...dataWithoutActionType, // Mesclar dados adicionais, mas não action_type
      };
    }
  } else {
    // Usar formato padrão
    console.log('[n8nSetupService] 📝 Usando formato padrão (nenhuma configuração salva encontrada)');
    const { action_type: _, ...dataWithoutActionType } = payload.data || {};
    basePayload = {
      action_type: actionType,
      ev_instance_name: payload.instance_name,
      instance_id: payload.instance_id,
      hub_company_id: payload.hub_company_id,
      server_url: evolutionServerUrl,
      api_key_global: evolutionApiKey,
      ...dataWithoutActionType, // Mesclar dados adicionais, mas não action_type
    };
  }

  // Garantir que sempre temos supabase e campos essenciais
  const formatted: N8nWebhookPayloadFormatted = {
    data: {
      ...basePayload,
      // Sempre incluir supabase (mesmo se não estiver no template)
      supabase: {
        url: supabaseCreds.url,
        api_url: supabaseCreds.api_url,
        rest_url: supabaseCreds.rest_url,
        meta_url: supabaseCreds.meta_url,
        auth_url: supabaseCreds.auth_url,
        storage_url: supabaseCreds.storage_url,
        functions_url: supabaseCreds.functions_url,
        realtime_url: supabaseCreds.realtime_url,
        key: supabaseCreds.key,
        anon_key: supabaseCreds.anon_key,
        service_role_key: supabaseCreds.service_role_key || null,
        publishable_key: supabaseCreds.publishable_key || null,
        secret_key: supabaseCreds.secret_key || null,
        login: supabaseCreds.login || null,
        password: supabaseCreds.password || null,
        database_password: supabaseCreds.database_password || null,
        project_ref: supabaseCreds.project_ref,
        project_id: supabaseCreds.project_id || supabaseCreds.project_ref,
        region: supabaseCreds.region || null,
        environment: supabaseCreds.environment || 'production',
      },
      // Garantir campos essenciais (mesmo se não estiverem no template)
      action_type: basePayload.action_type || actionType,
      ev_instance_name: basePayload.ev_instance_name || payload.instance_name,
      instance_id: basePayload.instance_id || payload.instance_id,
      hub_company_id: basePayload.hub_company_id || payload.hub_company_id,
      server_url: basePayload.server_url || evolutionServerUrl,
      api_key_global: basePayload.api_key_global || evolutionApiKey,
    },
  };

  console.log('[n8nSetupService] 📦 Payload formatado:', {
    action_type: formatted.data.action_type,
    ev_instance_name: formatted.data.ev_instance_name,
    server_url: formatted.data.server_url,
    has_api_key_global: !!formatted.data.api_key_global,
    api_key_global_length: formatted.data.api_key_global?.length || 0,
    has_supabase: !!formatted.data.supabase,
  });

  return formatted;
}

/**
 * Envia requisição para o webhook N8N
 */
async function sendToN8n(
  webhookUrl: string,
  payload: N8nWebhookPayload,
  apiKey?: string
): Promise<N8nWebhookResponse> {
  // Formatar payload para o formato esperado pelo N8N
  const formattedPayload = await formatPayloadForN8n(payload);

  console.log('[n8nSetupService] 📤 Enviando requisição ao webhook N8N:', {
    webhookUrl: webhookUrl?.substring(0, 50) + '...',
    action: payload.action,
    action_type: formattedPayload.data.action_type,
    instance_name: payload.instance_name,
    hasApiKey: !!apiKey,
    hasSupabaseCreds: !!formattedPayload.data.supabase,
    timestamp: new Date().toISOString()
  });

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  try {
    console.log('[n8nSetupService] 🔄 Fazendo fetch para:', webhookUrl);
    console.log('[n8nSetupService] 📦 Payload formatado:', JSON.stringify(formattedPayload, null, 2).substring(0, 500) + '...');
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(formattedPayload),
    });

    console.log('[n8nSetupService] 📥 Resposta recebida:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
      headers: Object.fromEntries(response.headers.entries())
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Erro ao ler resposta');
      console.error('[n8nSetupService] ❌ Erro HTTP:', {
        status: response.status,
        statusText: response.statusText,
        errorText: errorText.substring(0, 200)
      });
      throw new Error(`Erro HTTP: ${response.status} ${response.statusText}. ${errorText.substring(0, 100)}`);
    }

    // Verificar se há conteúdo na resposta antes de tentar fazer parse JSON
    const contentType = response.headers.get('content-type') || '';
    const contentLength = response.headers.get('content-length');
    
    console.log('[n8nSetupService] 📋 Headers da resposta:', {
      contentType,
      contentLength,
      hasContentType: !!contentType,
      isJson: contentType.includes('application/json')
    });

    // Ler o texto primeiro para verificar se está vazio
    const responseText = await response.text().catch(() => '');
    
    if (!responseText || responseText.trim() === '') {
      console.warn('[n8nSetupService] ⚠️ Resposta vazia do N8N');
      // Resposta vazia pode ser um sucesso (alguns webhooks retornam 200 sem corpo)
      return {
        success: true,
        data: null,
        message: 'Operação realizada com sucesso (resposta vazia)'
      };
    }

    // Tentar fazer parse JSON
    let rawData: any;
    try {
      rawData = JSON.parse(responseText);
    } catch (parseError: any) {
      console.error('[n8nSetupService] ❌ Erro ao fazer parse JSON:', {
        error: parseError.message,
        responseText: responseText.substring(0, 200),
        contentType
      });
      throw new Error(`Resposta do N8N não é JSON válido: ${parseError.message}. Resposta: ${responseText.substring(0, 100)}`);
    }
    console.log('[n8nSetupService] ✅ Resposta JSON recebida (raw):', {
      isArray: Array.isArray(rawData),
      hasSuccess: !!(rawData as any).success,
      hasData: !!(rawData as any).data,
      type: typeof rawData,
      keys: Array.isArray(rawData) ? `Array[${rawData.length}]` : Object.keys(rawData || {})
    });

    // O N8N pode retornar:
    // 1. Array com dados: [{ instance: {...}, hash: "...", ... }]
    // 2. Objeto com { success: true, data: {...} }
    // 3. Objeto direto com os dados
    
    let formattedResponse: N8nWebhookResponse;
    
    if (Array.isArray(rawData) && rawData.length > 0) {
      // Resposta é um array - tratar como sucesso e extrair dados
      const firstItem = rawData[0];
      formattedResponse = {
        success: true,
        data: firstItem,
        message: 'Instância criada com sucesso'
      };
      console.log('[n8nSetupService] ✅ Resposta formatada (array):', {
        success: formattedResponse.success,
        hasInstance: !!formattedResponse.data?.instance,
        hasHash: !!formattedResponse.data?.hash,
        instanceName: formattedResponse.data?.instance?.instanceName
      });
    } else if (rawData && typeof rawData === 'object' && 'success' in rawData) {
      // Já está no formato esperado
      formattedResponse = rawData as N8nWebhookResponse;
      console.log('[n8nSetupService] ✅ Resposta já formatada:', {
        success: formattedResponse.success,
        hasData: !!formattedResponse.data,
        hasError: !!formattedResponse.error
      });
    } else if (rawData && typeof rawData === 'object') {
      // Objeto direto com dados - tratar como sucesso
      formattedResponse = {
        success: true,
        data: rawData,
        message: 'Operação realizada com sucesso'
      };
      console.log('[n8nSetupService] ✅ Resposta formatada (objeto direto):', {
        success: formattedResponse.success,
        hasData: !!formattedResponse.data
      });
    } else {
      // Formato desconhecido - tratar como erro
      formattedResponse = {
        success: false,
        error: 'Formato de resposta desconhecido do N8N',
        data: rawData
      };
      console.warn('[n8nSetupService] ⚠️ Formato de resposta desconhecido:', rawData);
    }

    return formattedResponse;
  } catch (error: any) {
    console.error('[n8nSetupService] ❌ Erro ao enviar requisição:', {
      error: error.message,
      stack: error.stack,
      webhookUrl: webhookUrl?.substring(0, 50) + '...'
    });
    throw error;
  }
}

/**
 * Registra uma requisição ao N8N nos logs
 */
async function logN8nRequest(
  setupId: string,
  instanceId: string,
  action: SetupStep,
  payload: N8nWebhookPayload,
  response: N8nWebhookResponse,
  duration: number,
  success: boolean,
  error?: string
) {
  await supabase
    .from('mod_comercial_atendimento_whatsapp_n8n_logs')
    .insert({
      setup_id: setupId,
      instance_id: instanceId,
      action_type: action,
      request_payload: payload,
      response_payload: response,
      success,
      error_message: error,
      duration_ms: duration,
    });
}

/**
 * Executa uma etapa do setup enviando requisição ao N8N
 */
export async function executeSetupStep(
  setupId: string,
  action: SetupStep,
  webhookUrl: string,
  payloadData: {
    instance_id: string;
    instance_name: string;
    hub_company_id: string; // ✅ Usar hub_company_id
    data: StepData;
  },
  userId: string,
  apiKey?: string
): Promise<N8nWebhookResponse> {
  const startTime = Date.now();

  // Buscar setup para incluir dados anteriores
  const setup = await getSetupProcess(setupId);

  // Preparar payload completo
  const payload: N8nWebhookPayload = {
    action,
    instance_id: payloadData.instance_id,
    instance_name: payloadData.instance_name,
    hub_company_id: payloadData.hub_company_id, // ✅ Usar hub_company_id
    data: {
      ...payloadData.data,
      // Incluir dados de etapas anteriores se disponíveis
      ...(setup.step_create_data && {
        ev_instance_id: setup.step_create_data.ev_instance_id,
        ev_hash: setup.step_create_data.ev_hash,
        ev_integration: setup.step_create_data.ev_integration,
        ev_status: setup.step_create_data.ev_status,
      }),
    },
    metadata: {
      setup_id: setupId,
      timestamp: new Date().toISOString(),
      user_id: userId,
    },
  };

  // Atualizar status para processing
  await updateStepStatus(setupId, action, 'processing');

  try {
    // Enviar para N8N
    const response = await sendToN8n(webhookUrl, payload, apiKey);
    const duration = Date.now() - startTime;

    // Registrar log
    await logN8nRequest(
      setupId,
      payloadData.instance_id,
      action,
      payload,
      response,
      duration,
      response.success,
      response.error
    );

    // Atualizar status baseado na resposta
    // Se a resposta foi bem-sucedida, atualizar os dados da etapa
    if (response.success) {
      // Extrair dados relevantes da resposta para salvar na etapa
      let stepData: StepData = {};
      
      if (response.data) {
        // Se response.data tem instance, extrair informações
        if (response.data.instance) {
          stepData = {
            // Incluir instance_name do nosso sistema (importante para próximas etapas)
            instance_name: payload.instance_name,
            ev_instance_id: response.data.instance.instanceId,
            ev_instance_name: response.data.instance.instanceName,
            ev_hash: response.data.hash,
            ev_integration: response.data.instance.integration,
            ev_status: response.data.instance.status,
            qrcode: response.data.qrcode,
            settings: response.data.settings,
            webhook: response.data.webhook,
          };
        } else {
          // Dados diretos - garantir que instance_name esteja incluído
          stepData = {
            instance_name: payload.instance_name,
            ...response.data,
          };
        }
      } else {
        // Se não há dados na resposta, pelo menos salvar o instance_name
        stepData = {
          instance_name: payload.instance_name,
        };
      }
      // Salvar dados da resposta (usar stepData formatado se disponível, senão usar response.data)
      await updateStepStatus(setupId, action, 'completed', Object.keys(stepData).length > 0 ? stepData : response.data);
    } else {
      await updateStepStatus(setupId, action, 'failed', undefined, response.error || 'Erro desconhecido');
    }

    return response;
  } catch (error: any) {
    const duration = Date.now() - startTime;
    const errorMessage = error.message || 'Erro desconhecido';

    // Registrar log de erro
    await logN8nRequest(
      setupId,
      payloadData.instance_id,
      action,
      payload,
      { success: false, error: errorMessage },
      duration,
      false,
      errorMessage
    );

    // Atualizar status para failed
    await updateStepStatus(setupId, action, 'failed', undefined, errorMessage);

    throw error;
  }
}

/**
 * Verifica se todas as etapas foram concluídas
 */
export async function areAllStepsCompleted(setupId: string): Promise<boolean> {
  const setup = await getSetupProcess(setupId);
  const steps: SetupStep[] = ['create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'];
  
  return steps.every(step => {
    const stepFieldMap: Record<SetupStep, string> = {
      create: 'step_create_status',
      connect: 'step_connect_status',
      settings: 'step_settings_status',
      webhooks: 'step_webhooks_status',
      import_contacts: 'step_contacts_status',
      import_messages: 'step_messages_status',
      find_contacts: 'step_contacts_status',
    };
    return (setup as any)[stepFieldMap[step]] === 'completed';
  });
}

/**
 * Calcula o progresso do setup (0-100%)
 */
export async function calculateSetupProgress(setupId: string): Promise<number> {
  const setup = await getSetupProcess(setupId);
  const steps: SetupStep[] = ['create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'];
  
  const completedCount = steps.filter(step => {
    const stepFieldMap: Record<SetupStep, string> = {
      create: 'step_create_status',
      connect: 'step_connect_status',
      settings: 'step_settings_status',
      webhooks: 'step_webhooks_status',
      import_contacts: 'step_contacts_status',
      import_messages: 'step_messages_status',
      find_contacts: 'step_contacts_status',
    };
    return (setup as any)[stepFieldMap[step]] === 'completed';
  }).length;

  return Math.round((completedCount / steps.length) * 100);
}

/**
 * Retorna a próxima etapa pendente
 */
export async function getNextPendingStep(setupId: string): Promise<SetupStep | null> {
  const setup = await getSetupProcess(setupId);
  const steps: SetupStep[] = ['create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'];
  
  for (const step of steps) {
    const stepFieldMap: Record<SetupStep, string> = {
      create: 'step_create_status',
      connect: 'step_connect_status',
      settings: 'step_settings_status',
      webhooks: 'step_webhooks_status',
      import_contacts: 'step_contacts_status',
      import_messages: 'step_messages_status',
      find_contacts: 'step_contacts_status',
    };
    
    const status = (setup as any)[stepFieldMap[step]] as StepStatus;
    if (status === 'pending' || status === 'failed') {
      return step;
    }
  }

  return null;
}

