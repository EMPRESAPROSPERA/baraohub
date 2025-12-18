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
  data?: unknown;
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
    assigned_to?: string; // ✅ user_id para o trigger usar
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
  const insertData: unknown = {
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
  const updateData: unknown = {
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
 * Processa e salva contatos retornados pelo N8N na tabela dedicada
 */
async function processAndSaveContacts(
  setupId: string,
  instanceId: string,
  companyId: string,
  contactsData: unknown
): Promise<void> {
  try {
    console.log('[n8nSetupService] 📥 Processando contatos recebidos do N8N...');
    
    // Verificar se contactsData é um array
    let contacts: unknown[] = [];
    if (Array.isArray(contactsData)) {
      contacts = contactsData;
    } else if (contactsData.contacts && Array.isArray(contactsData.contacts)) {
      contacts = contactsData.contacts;
    } else if (contactsData.data && Array.isArray(contactsData.data)) {
      contacts = contactsData.data;
    } else {
      console.warn('[n8nSetupService] ⚠️ Formato de contatos não reconhecido:', typeof contactsData);
      return;
    }

    if (contacts.length === 0) {
      console.log('[n8nSetupService] ℹ️ Nenhum contato para processar');
      return;
    }

    console.log(`[n8nSetupService] 📊 Processando ${contacts.length} contatos...`);

    // Preparar contatos para inserção
    const contactsToInsert = contacts.map((contact: unknown) => {
      // Extrair remoteJid e limpar formato WhatsApp
      const remoteJid = contact.remoteJid || contact.remote_jid || contact.jid || '';
      const phone = remoteJid.replace('@s.whatsapp.net', '').replace('@g.us', '');

      // ✅ MELHORIA: Detectar grupos também pelo formato do JID (@g.us)
      // Se o remoteJid termina com @g.us, é um grupo, mesmo que isGroup não esteja marcado
      const isGroupFromJid = remoteJid.endsWith('@g.us');
      const isGroupFromField = contact.isGroup || contact.is_group || false;
      const isGroup = isGroupFromField || isGroupFromJid;

      return {
        instance_id: instanceId,
        hub_company_id: companyId, // ✅ CRÍTICO: Adicionar hub_company_id para multi-tenancy e RLS
        ev_id: contact.id || contact.ev_id || null,
        ev_remote_jid: remoteJid,
        ev_push_name: contact.pushName || contact.push_name || contact.name || null,
        ev_profile_pic_url: contact.profilePicUrl || contact.profile_pic_url || null,
        ev_is_group: isGroup, // ✅ Usar detecção melhorada
        ev_is_saved: contact.isSaved || contact.is_saved || false,
        ev_type: contact.type || 'contact',
        ev_instance_id: contact.instanceId || contact.instance_id || null,
        ev_created_at: contact.createdAt || contact.created_at || null,
        ev_updated_at: contact.updatedAt || contact.updated_at || null,
        is_active: true,
        last_seen_at: new Date().toISOString(),
        import_source: 'evolution_api',
        metadata: {
          original_data: contact,
          imported_at: new Date().toISOString(),
        },
      };
    }).filter((contact: unknown) => contact.ev_remote_jid); // Filtrar contatos sem remoteJid

    if (contactsToInsert.length === 0) {
      console.warn('[n8nSetupService] ⚠️ Nenhum contato válido após processamento');
      return;
    }

    console.log(`[n8nSetupService] 💾 Salvando ${contactsToInsert.length} contatos na tabela...`);

    // Inserir contatos em lotes para melhor performance
    const batchSize = 100;
    let added = 0;
    let updated = 0;
    let errors = 0;

    for (let i = 0; i < contactsToInsert.length; i += batchSize) {
      const batch = contactsToInsert.slice(i, i + batchSize);
      
      // Verificar quais contatos já existem para fazer update vs insert
      const remoteJids = batch.map(c => c.ev_remote_jid).filter(Boolean);
      const { data: existing } = await supabase
        .from('mod_comercial_atendimento_whatsapp_contacts')
        .select('ev_remote_jid, id, instance_id')
        .eq('instance_id', instanceId)
        .in('ev_remote_jid', remoteJids);

      const existingJids = new Set(existing?.map(c => c.ev_remote_jid) || []);
      
      const toInsert = batch.filter(c => !existingJids.has(c.ev_remote_jid));
      const toUpdate = batch.filter(c => existingJids.has(c.ev_remote_jid));

      // Inserir novos contatos
      if (toInsert.length > 0) {
        const { data: inserted, error: insertError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_contacts')
          .insert(toInsert)
          .select('id');

        if (insertError) {
          console.error(`[n8nSetupService] ❌ Erro ao inserir lote ${i / batchSize + 1}:`, insertError);
          errors += toInsert.length;
        } else {
          added += inserted?.length || 0;
        }
      }

      // Atualizar contatos existentes em lote (mais eficiente)
      if (toUpdate.length > 0) {
        // Agrupar atualizações por campos comuns
        const updatePromises = toUpdate.map(async (contact) => {
          const { error: updateError } = await supabase
            .from('mod_comercial_atendimento_whatsapp_contacts')
            .update({
              ev_push_name: contact.ev_push_name,
              ev_profile_pic_url: contact.ev_profile_pic_url,
              ev_is_group: contact.ev_is_group,
              ev_is_saved: contact.ev_is_saved,
              ev_type: contact.ev_type,
              ev_updated_at: contact.ev_updated_at,
              is_active: true,
              last_seen_at: new Date().toISOString(),
              metadata: contact.metadata,
            })
            .eq('instance_id', instanceId)
            .eq('ev_remote_jid', contact.ev_remote_jid);

          if (updateError) {
            console.error(`[n8nSetupService] ❌ Erro ao atualizar contato ${contact.ev_remote_jid}:`, updateError);
            return false;
          }
          return true;
        });

        const updateResults = await Promise.all(updatePromises);
        updated += updateResults.filter(r => r === true).length;
        errors += updateResults.filter(r => r === false).length;
      }
    }

    // Atualizar contadores no setup
    const totalProcessed = added + updated;
    const { error: updateError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_n8n_setup')
      .update({
        step_contacts_total: contacts.length,
        step_contacts_imported: totalProcessed, // Total de contatos processados com sucesso
        updated_at: new Date().toISOString(),
      })
      .eq('id', setupId);

    if (updateError) {
      console.error('[n8nSetupService] ❌ Erro ao atualizar contadores:', updateError);
    }

    console.log(`[n8nSetupService] ✅ Contatos processados: ${added} adicionados, ${updated} atualizados, ${errors} erros de ${contacts.length} total`);
    
    // Se houver muitos erros, logar warning
    if (errors > 0 && errors / contacts.length > 0.1) {
      console.warn(`[n8nSetupService] ⚠️ Taxa de erro alta: ${((errors / contacts.length) * 100).toFixed(1)}% dos contatos falharam`);
    }
  } catch (error: unknown) {
    console.error('[n8nSetupService] ❌ Erro ao processar contatos:', error);
    // Não lançar erro para não quebrar o fluxo principal
  }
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
    return (setup as unknown)[stepFieldMap[step]] as StepStatus;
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
  template: unknown,
  variables: Record<string, unknown>
): unknown {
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
    const result: unknown = {};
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
async function getPayloadConfig(actionType: string): Promise<unknown | null> {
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
      .from('mod_comercial_atendimento_integracao_configs')
      .select('config_data')
      .eq('integration_type', 'evolution')
      .eq('hub_company_id', payload.hub_company_id)
      .eq('is_active', true)
      .maybeSingle();

    // Se não encontrar, tentar sem filtro de company (configuração global)
    if (!evolutionConfig) {
      const { data: globalConfig } = await supabase
        .from('mod_comercial_atendimento_integracao_configs')
        .select('config_data')
        .eq('integration_type', 'evolution')
        .eq('is_active', true)
        .maybeSingle();
      evolutionConfig = globalConfig;
    }

    // Tentar também com 'evolution_api' como tipo
    if (!evolutionConfig) {
      const { data: altConfig } = await supabase
        .from('mod_comercial_atendimento_integracao_configs')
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
        const config = settingsData.value as unknown;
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
  const variables: Record<string, unknown> = {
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
  let basePayload: unknown;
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

  // Para import_messages, usar o novo formato estruturado (igual ao triggerConversationImport)
  if (actionType === 'import_messages') {
    // Buscar dados da instância para enriquecer payload
    const { data: instance } = await supabase
      .from('mod_comercial_atendimento_whatsapp_instances')
      .select('instance_name, instance_id')
      .eq('id', payload.instance_id)
      .maybeSingle();

    const evInstanceId = instance?.instance_id || null;

    // Extrair remoteJid e number do payload.data se existir
    const remoteJid = (basePayload as any)?.wp_remote_jid || (basePayload as any)?.remote_jid || (payload.data as any)?.wp_remote_jid || (payload.data as any)?.remote_jid || '';
    const cleanJid = remoteJid.includes('|') ? remoteJid.split('|')[1] : remoteJid;
    const numberOnly = cleanJid.includes('@') ? cleanJid.split('@')[0] : cleanJid;

    // Gerar request_id único
    const requestId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}-${Math.random().toString(36).substring(2, 15)}`;
    const sentAt = new Date().toISOString();

    // Retornar no novo formato estruturado
    const structuredPayload = {
      // action_type no nível raiz para o N8N acessar via $json.body.action_type
      action_type: 'import_messages',
      schema_version: "1.0",
      request: {
        req_action: 'import_messages',
        req_source: "frontend",
        req_execution_mode: "production"
      },
      context: {
        sys_company_id: payload.hub_company_id,
        sys_hub_company_id: payload.hub_company_id,
        sys_assigned_to: payload.metadata?.user_id || null,
        sys_instance_id: payload.instance_id
      },
      integrations: {
        supabase: {
          sb_project_id: supabaseCreds.project_id || supabaseCreds.project_ref,
          sb_url: supabaseCreds.url,
          sb_storage_url: supabaseCreds.storage_url,
          sb_service_role_key: supabaseCreds.service_role_key || null,
          sb_bucket_name: 'whatsapp-media',
          sb_environment: supabaseCreds.environment || "production",
          sb_enabled: true,
          sb_project_ref: supabaseCreds.project_ref,
          sb_api_url: supabaseCreds.api_url,
          sb_rest_url: supabaseCreds.rest_url,
          sb_meta_url: supabaseCreds.meta_url,
          sb_auth_url: supabaseCreds.auth_url,
          sb_functions_url: supabaseCreds.functions_url,
          sb_realtime_url: supabaseCreds.realtime_url,
          sb_publishable_key: supabaseCreds.publishable_key || null,
          sb_anon_key: supabaseCreds.anon_key,
          sb_secret_key: supabaseCreds.secret_key || null
        },
        evolution: {
          ev_instance_name: instance?.instance_name || payload.instance_name || 'unknown',
          ev_instance_id: evInstanceId || null,
          ev_server_url: evolutionServerUrl,
          ev_api_key_global: evolutionApiKey || null
        }
      },
      target: remoteJid ? {
        whatsapp: {
          wp_remote_jid: cleanJid,
          wp_number: numberOnly
        }
      } : undefined,
      options: {
        opt_limit: (basePayload as any)?.opt_limit || (payload.data as any)?.opt_limit || 50
      },
      meta: {
        request_id: requestId,
        sent_at: sentAt
      }
    };

    console.log('[n8nSetupService] 📦 Payload formatado (novo formato):', {
      action_type: structuredPayload.action_type,
      ev_instance_name: structuredPayload.integrations.evolution.ev_instance_name,
      has_remote_jid: !!structuredPayload.target?.whatsapp?.wp_remote_jid,
    });

    // Retornar no formato esperado, mas marcando que é o novo formato
    // O sendToN8n vai detectar e usar corretamente
    return { 
      data: structuredPayload as any,
      _isStructuredFormat: true 
    } as any;
  }

  // Para outros steps, usar formato antigo (compatibilidade)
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
      assigned_to: basePayload.assigned_to || payload.metadata?.user_id || null,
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

  // Para import_messages, o formato já está estruturado corretamente
  // Enviar diretamente o objeto data (que contém o payload estruturado)
  const bodyToSend = formattedPayload.data && typeof formattedPayload.data === 'object' && 'action_type' in formattedPayload.data && formattedPayload.data.action_type === 'import_messages'
    ? formattedPayload.data  // Novo formato estruturado
    : formattedPayload;      // Formato antigo (com data: {...})

  console.log('[n8nSetupService] 📤 Enviando requisição ao webhook N8N:', {
    webhookUrl: webhookUrl?.substring(0, 50) + '...',
    action: payload.action,
    action_type: (bodyToSend as any).action_type || (bodyToSend as any).data?.action_type,
    instance_name: payload.instance_name,
    hasApiKey: !!apiKey,
    timestamp: new Date().toISOString()
  });

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  // Validar URL antes de fazer fetch
  if (!webhookUrl || typeof webhookUrl !== 'string' || webhookUrl.trim() === '') {
    throw new Error('URL do webhook N8N não fornecida ou inválida');
  }

  try {
    // Validar formato da URL
    let url: URL;
    try {
      url = new URL(webhookUrl);
    } catch (urlError) {
      throw new Error(`URL do webhook inválida: ${webhookUrl}. Erro: ${urlError instanceof Error ? urlError.message : 'URL malformada'}`);
    }

    // Verificar se é HTTP/HTTPS
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error(`Protocolo inválido na URL do webhook: ${url.protocol}. Use http:// ou https://`);
    }

    console.log('[n8nSetupService] 🔄 Fazendo fetch para:', webhookUrl);
    console.log('[n8nSetupService] 📦 Payload a enviar:', JSON.stringify(bodyToSend, null, 2).substring(0, 500) + '...');
    
    // Fazer fetch com timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 segundos timeout

    let response: Response;
    try {
      response = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(bodyToSend),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (fetchError: unknown) {
      clearTimeout(timeoutId);
      
      // Tratar diferentes tipos de erros de fetch
      if (fetchError.name === 'AbortError') {
        throw new Error('Timeout ao conectar com o webhook N8N. O servidor pode estar demorando muito para responder.');
      } else if (fetchError.message?.includes('Failed to fetch') || fetchError.message?.includes('NetworkError')) {
        throw new Error(`Erro de rede ao conectar com o webhook N8N. Verifique se a URL está correta e acessível: ${webhookUrl.substring(0, 100)}. Erro: ${fetchError.message}`);
      } else if (fetchError.message?.includes('CORS')) {
        throw new Error('Erro de CORS ao conectar com o webhook N8N. Verifique as configurações de CORS no servidor N8N.');
      } else {
        throw new Error(`Erro ao conectar com o webhook N8N: ${fetchError.message || 'Erro desconhecido'}`);
      }
    }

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
    let rawData: unknown;
    try {
      rawData = JSON.parse(responseText);
    } catch (parseError: unknown) {
      console.error('[n8nSetupService] ❌ Erro ao fazer parse JSON:', {
        error: parseError.message,
        responseText: responseText.substring(0, 200),
        contentType
      });
      throw new Error(`Resposta do N8N não é JSON válido: ${parseError.message}. Resposta: ${responseText.substring(0, 100)}`);
    }
    console.log('[n8nSetupService] ✅ Resposta JSON recebida (raw):', {
      isArray: Array.isArray(rawData),
      hasSuccess: !!(rawData as unknown).success,
      hasData: !!(rawData as unknown).data,
      type: typeof rawData,
      keys: Array.isArray(rawData) ? `Array[${rawData.length}]` : Object.keys(rawData || {}),
      action: payload.action
    });

    // O N8N pode retornar:
    // 1. Array com dados: [{ instance: {...}, hash: "...", ... }] ou [{ contact1 }, { contact2 }, ...]
    // 2. Objeto com { success: true, data: {...} }
    // 3. Objeto direto com os dados
    
    let formattedResponse: N8nWebhookResponse;
    
    // ✅ CORREÇÃO CRÍTICA: Para import_contacts/find_contacts, manter o array completo!
    const isContactsAction = payload.action === 'import_contacts' || payload.action === 'find_contacts';
    
    if (Array.isArray(rawData) && rawData.length > 0) {
      if (isContactsAction) {
        // ✅ Para contatos: manter o array completo (não pegar apenas o primeiro)
        formattedResponse = {
          success: true,
          data: rawData, // ✅ Array completo de contatos
          message: `${rawData.length} contatos encontrados`
        };
        console.log('[n8nSetupService] ✅ Resposta formatada (array de contatos):', {
          success: formattedResponse.success,
          totalContacts: Array.isArray(formattedResponse.data) ? formattedResponse.data.length : 0,
          firstContact: Array.isArray(formattedResponse.data) && formattedResponse.data.length > 0 
            ? formattedResponse.data[0]?.remoteJid || formattedResponse.data[0]?.remote_jid 
            : null
        });
      } else {
        // Para outras ações: pegar apenas o primeiro item (comportamento original)
        const firstItem = rawData[0];
        formattedResponse = {
          success: true,
          data: firstItem,
          message: 'Instância criada com sucesso'
        };
        console.log('[n8nSetupService] ✅ Resposta formatada (array - primeiro item):', {
          success: formattedResponse.success,
          hasInstance: !!formattedResponse.data?.instance,
          hasHash: !!formattedResponse.data?.hash,
          instanceName: formattedResponse.data?.instance?.instanceName
        });
      }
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
  } catch (error: unknown) {
    const errorMessage = error.message || 'Erro desconhecido ao enviar requisição ao N8N';
    const errorDetails = {
      error: errorMessage,
      webhookUrl: webhookUrl?.substring(0, 100) + '...',
      action: payload.action,
      instance_name: payload.instance_name,
      errorType: error.name || 'Unknown',
      stack: error.stack?.substring(0, 500),
    };

    console.error('[n8nSetupService] ❌ Erro ao enviar requisição:', errorDetails);
    
    // Melhorar mensagem de erro para o usuário
    let userFriendlyMessage = errorMessage;
    if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
      userFriendlyMessage = `Não foi possível conectar com o webhook N8N. Verifique se a URL está correta e se o servidor está acessível. URL: ${webhookUrl?.substring(0, 80)}...`;
    } else if (errorMessage.includes('Timeout')) {
      userFriendlyMessage = 'O servidor N8N demorou muito para responder. Tente novamente ou verifique se o workflow está funcionando corretamente.';
    } else if (errorMessage.includes('CORS')) {
      userFriendlyMessage = 'Erro de CORS. Verifique as configurações de CORS no servidor N8N para permitir requisições do seu domínio.';
    } else if (errorMessage.includes('URL')) {
      userFriendlyMessage = `URL do webhook inválida. Verifique a configuração do webhook N8N.`;
    }

    const enhancedError = new Error(userFriendlyMessage);
    (enhancedError as unknown).originalError = error;
    (enhancedError as unknown).details = errorDetails;
    throw enhancedError;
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
    assigned_to?: string; // ✅ user_id opcional (será usado do metadata se não fornecido)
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
      // ✅ Garantir que hub_company_id e assigned_to estão no data
      hub_company_id: payloadData.hub_company_id,
      assigned_to: payloadData.assigned_to || userId, // ✅ Usar assigned_to fornecido ou userId do metadata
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
      // Processar contatos se a ação for import_contacts ou find_contacts
      if ((action === 'import_contacts' || action === 'find_contacts') && response.data) {
        console.log('[n8nSetupService] 📥 Processando contatos da resposta N8N:', {
          action,
          hasData: !!response.data,
          isArray: Array.isArray(response.data),
          dataType: typeof response.data,
          dataKeys: Array.isArray(response.data) ? `Array[${response.data.length}]` : Object.keys(response.data || {}),
        });
        
        // A resposta pode vir em diferentes formatos:
        // 1. Array direto: [{ remoteJid: "...", pushName: "...", ... }]
        // 2. Objeto com contacts: { contacts: [...], total: 4009 }
        // 3. Objeto com data: { data: [...], total: 4009 }
        let contactsToProcess = response.data;
        
        if (!Array.isArray(contactsToProcess)) {
          // Se não é array, tentar extrair o array de dentro do objeto
          if (contactsToProcess.contacts && Array.isArray(contactsToProcess.contacts)) {
            contactsToProcess = contactsToProcess.contacts;
            console.log('[n8nSetupService] 📦 Extraído array de contacts:', contactsToProcess.length);
          } else if (contactsToProcess.data && Array.isArray(contactsToProcess.data)) {
            contactsToProcess = contactsToProcess.data;
            console.log('[n8nSetupService] 📦 Extraído array de data:', contactsToProcess.length);
          } else {
            console.warn('[n8nSetupService] ⚠️ Formato de contatos não reconhecido:', typeof contactsToProcess);
            // Tentar processar mesmo assim (pode ser um objeto único)
            contactsToProcess = [contactsToProcess];
          }
        }
        
        if (Array.isArray(contactsToProcess) && contactsToProcess.length > 0) {
          console.log(`[n8nSetupService] ✅ Processando ${contactsToProcess.length} contatos...`);
          await processAndSaveContacts(setupId, payload.instance_id, payload.hub_company_id, contactsToProcess);
        } else {
          console.warn('[n8nSetupService] ⚠️ Nenhum contato para processar');
        }
      }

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
          // Se for array de contatos, não incluir no stepData (já foram processados)
          if (Array.isArray(response.data) && (action === 'import_contacts' || action === 'find_contacts')) {
            stepData = {
              instance_name: payload.instance_name,
              total: response.data.length,
              imported: response.data.length,
              from_api: response.data.length,
            };
          } else {
            stepData = {
              instance_name: payload.instance_name,
              ...response.data,
            };
          }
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
  } catch (error: unknown) {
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
    return (setup as unknown)[stepFieldMap[step]] === 'completed';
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
    return (setup as unknown)[stepFieldMap[step]] === 'completed';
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
    
    const status = (setup as unknown)[stepFieldMap[step]] as StepStatus;
    if (status === 'pending' || status === 'failed') {
      return step;
    }
  }

  return null;
}

/**
 * Dispara o webhook para importar histórico de uma conversa específica (Single Chat Import)
 */
export async function triggerConversationImport(
  instanceId: string,
  hubCompanyId: string,
  remoteJid: string,
  userId: string
): Promise<boolean> {
  console.log('[n8nSetupService] Triggering conversation import:', { instanceId, remoteJid });

  try {
    // 1. Buscar URL do webhook global da tabela company_n8n_integrations
    const { data: n8nConfig } = await supabase
      .from('company_n8n_integrations')
      .select('webhook_url')
      .eq('is_active', true)
      .maybeSingle();

    const webhookUrl = n8nConfig?.webhook_url;

    if (!webhookUrl) {
      throw new Error('Webhook N8N não configurado. Configure em Configurações > Integrações > N8N');
    }

    // 2. Buscar dados da instância para enriquecer payload
    const { data: instance } = await supabase
      .from('mod_comercial_atendimento_whatsapp_instances')
      .select('instance_name, instance_id')
      .eq('id', instanceId)
      .single();

    // ev_instance_id está no campo instance_id da tabela de instâncias
    const evInstanceId = instance?.instance_id || null;

    // 4. Buscar credenciais do Supabase
    const supabaseCreds = await getAllSupabaseCredentials();

    // 5. Buscar configuração da Evolution API
    let evolutionServerUrl = 'https://evo.chatprospero.com.br';
    let evolutionApiKey = '';
    
    try {
      // Buscar da configuração Evolution API (tabela nova ou antiga)
      const { data: evolutionConfig } = await supabase
        .from('mod_comercial_atendimento_integracao_configs')
        .select('config_data')
        .eq('integration_type', 'evolution')
        .eq('hub_company_id', hubCompanyId)
        .eq('is_active', true)
        .maybeSingle();

      if (evolutionConfig?.config_data) {
        evolutionServerUrl = evolutionConfig.config_data.server_url 
          || evolutionConfig.config_data.api_url 
          || evolutionServerUrl;
        evolutionApiKey = evolutionConfig.config_data.api_key_global
          || evolutionConfig.config_data.api_key 
          || evolutionApiKey;
      }
      
      // Se não encontrou, usar valores padrão ou de env
      if (!evolutionApiKey) {
        evolutionApiKey = import.meta.env.VITE_EVOLUTION_API_KEY || '';
      }
    } catch (error) {
      console.warn('[n8nSetupService] Erro ao buscar config Evolution API:', error);
    }

    // 6. Montar payload no formato especificado
    // Sanitizar JID (pode vir como "UUID|JID" do frontend)
    const cleanJid = remoteJid.includes('|') ? remoteJid.split('|')[1] : remoteJid;
    const numberOnly = cleanJid.includes('@') ? cleanJid.split('@')[0] : cleanJid;

    // Gerar request_id único
    const requestId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}-${Math.random().toString(36).substring(2, 15)}`;
    const sentAt = new Date().toISOString();

    const payload = {
      // action_type no nível raiz para o N8N acessar via $json.body.action_type
      action_type: "import_conversation",
      schema_version: "1.0",
      request: {
        req_action: "import_conversation", // Também disponível via $json.body.request.req_action
        req_source: "frontend",
        req_execution_mode: "production"
      },
      context: {
        sys_company_id: hubCompanyId,
        sys_hub_company_id: hubCompanyId,
        sys_assigned_to: userId,
        sys_instance_id: instanceId
      },
      integrations: {
        supabase: {
          sb_project_id: supabaseCreds.project_id || supabaseCreds.project_ref,
          sb_url: supabaseCreds.url,
          sb_storage_url: supabaseCreds.storage_url,
          sb_service_role_key: supabaseCreds.service_role_key || null,
          sb_bucket_name: 'whatsapp-media', // Bucket padrão para mídias do WhatsApp
          // Campos adicionais (opcionais para o N8N)
          sb_environment: supabaseCreds.environment || "production",
          sb_enabled: true,
          sb_project_ref: supabaseCreds.project_ref,
          sb_api_url: supabaseCreds.api_url,
          sb_rest_url: supabaseCreds.rest_url,
          sb_meta_url: supabaseCreds.meta_url,
          sb_auth_url: supabaseCreds.auth_url,
          sb_functions_url: supabaseCreds.functions_url,
          sb_realtime_url: supabaseCreds.realtime_url,
          sb_publishable_key: supabaseCreds.publishable_key || null,
          sb_anon_key: supabaseCreds.anon_key,
          sb_secret_key: supabaseCreds.secret_key || null
        },
        evolution: {
          ev_instance_name: instance?.instance_name || 'unknown',
          ev_instance_id: evInstanceId || null,
          // Campos adicionais para Evolution API
          ev_server_url: evolutionServerUrl,
          ev_api_key_global: evolutionApiKey || null
        }
      },
      target: {
        whatsapp: {
          wp_remote_jid: cleanJid,
          wp_number: numberOnly
        }
      },
      options: {
        opt_limit: 50
      },
      meta: {
        request_id: requestId,
        sent_at: sentAt
      }
    };

    // 4. Enviar webhook
    console.log('[n8nSetupService] Sending specific webhook:', payload);

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 'apikey': payload.data.supabase.key // REMOVIDO: Evitar bloqueio CORS
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('[n8nSetupService] Webhook error:', text);
      throw new Error(`Erro ao enviar webhook: ${response.statusText}`);
    }

    return true;

  } catch (error) {
    console.error('[n8nSetupService] Error triggering conversation import:', error);
    throw error;
  }
}

/**
 * Envia uma mensagem via N8N Webhook
 */
export async function sendMessageViaN8N(
  companyId: string,
  instanceId: string,
  instanceName: string,
  remoteJid: string,
  payload: {
    type: string;
    content: string; // Texto, URL ou Base64
    caption?: string;
    ptt?: boolean;
    filename?: string;
    is_base64?: boolean;
  }
): Promise<boolean> {
  // Log resumido para não poluir console com Base64 gigante
  const logContent = payload.content.length > 200 ? payload.content.substring(0, 50) + '...[Base64 Truncado]' : payload.content;
  console.log('[n8nSetupService] Sending message via N8N:', { instanceId, remoteJid, type: payload.type, content: logContent });

  try {
    // 1. Buscar URL do webhook global da tabela company_n8n_integrations
    const { data: n8nConfig } = await supabase
      .from('company_n8n_integrations')
      .select('webhook_url')
      .eq('is_active', true)
      .maybeSingle();

    // Usar webhook_url diretamente da tabela
    // Nota: Se no futuro precisar de webhooks específicos por instância,
    // isso precisaria ser armazenado em uma estrutura separada ou extensão da tabela
    const webhookUrl = n8nConfig?.webhook_url;

    if (!webhookUrl) {
      throw new Error('Webhook N8N não configurado para esta empresa');
    }

    // 2. Sanitizar JID
    const cleanJid = remoteJid.includes('|') ? remoteJid.split('|')[1] : remoteJid;
    const numberOnly = cleanJid.includes('@') ? cleanJid.split('@')[0] : cleanJid;

    // 3. Montar payload
    // Estrutura deve ser compatível com o que o N8N espera para envio
    const n8nPayload: N8nWebhookPayloadFormatted = {
      data: {
        action_type: 'send_message',
        hub_company_id: companyId,
        company_id: companyId, // Compatibilidade
        instance_id: instanceId,
        ev_instance_name: instanceName,
        remote_jid: cleanJid,
        remoteJid: cleanJid,
        number: numberOnly,
        // Dados da mensagem
        message_type: payload.type,
        content: payload.content,
        caption: payload.caption,
        is_ptt: payload.ptt,
        filename: payload.filename,
        is_base64: payload.is_base64, // 🆕 Passar flag
        // Helper connection
        supabase: await getAllSupabaseCredentials()
      }
    };

    // 4. Enviar webhook
    // Log truncado do payload antes de enviar (DEEP COPY para evitar modificar o original por referência)
    const logPayload = { 
      ...n8nPayload,
      data: { ...n8nPayload.data } 
    };
    
    if (logPayload.data.content && typeof logPayload.data.content === 'string' && logPayload.data.content.length > 200) {
      logPayload.data.content = logPayload.data.content.substring(0, 50) + '...[Base64 Truncado]';
    }
    console.log('[n8nSetupService] Sending message webhook directly:', logPayload);

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 'apikey': n8nPayload.data.supabase.key // REMOVIDO: Evitar bloqueio CORS
      },
      body: JSON.stringify(n8nPayload)
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('[n8nSetupService] Webhook error:', text);
      // Alguns n8n retornam 500 mas processam, verifique o workflow
      throw new Error(`Erro ao enviar mensagem via N8N (Status ${response.status}): ${text || response.statusText}`);
    }

    return true;

  } catch (error) {
    console.error('[n8nSetupService] Error in sendMessageViaN8N:', error);
    throw error;
  }
}

