/**
 * n8nSetupService.ts
 * -----------------------------------------------------------------------------
 * Serviço para comunicação com N8N no processo de setup de instâncias WhatsApp.
 *
 * ✅ Objetivo desta versão
 * - Manter TUDO que você já envia hoje (compatibilidade total)
 * - Porém enviar de forma ESTRUTURADA em um envelope fixo (previsível no n8n)
 * - Sem "bifurcação" de formato (um dia vai data:{...}, outro dia root:{...})
 *
 * -----------------------------------------------------------------------------
 * ✅ COMO O N8N VAI RECEBER (Webhook Node)
 * No n8n, o payload chega em: $json.body
 *
 * Agora SEMPRE enviamos este ENVELOPE (root):
 *  - action_type
 *  - schema_version
 *  - request
 *  - context
 *  - integrations
 *  - target
 *  - options
 *  - payload
 *  - legacy.data  ✅ (AQUI vai o "formato antigo" completo, igual ao que você já mandava)
 *
 * Assim, seu node "Edit Fields" pode continuar lendo:
 *  - $json.body.action_type
 *  - $json.body.request.req_action
 *  - $json.body.context.sys_instance_id
 *  - $json.body.integrations.evolution.ev_instance_name
 *  - $json.body.integrations.supabase.sb_project_id
 *  - $json.body.target.whatsapp.wp_remote_jid
 *
 * E se você ainda tiver workflows antigos que esperam { data: {...} },
 * você pega em:
 *  - $json.body.legacy.data
 *
 * -----------------------------------------------------------------------------
 * ⚠️ Observação sobre SEGREDOS:
 * Você pediu "enviar tudo que já enviamos". Então esta versão CONTINUA enviando
 * service_role_key e outras chaves, como já estava.
 * (Recomendação futura: mover secrets para n8n Credentials / backend.)
 */

import { supabase } from '@/integrations/supabase/client';
import { getAllSupabaseCredentials } from '@/core/systems/database/helpers/getSupabaseCredentials';
import { TABLES } from '@/core/utils/supabase-tables';

/* =============================================================================
 * Tipos do Setup (seu domínio)
 * ========================================================================== */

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
  [key: string]: unknown;
}

/**
 * Payload interno "do seu sistema" usado pelo serviço antes de formatar para o N8N.
 * (isso é o que seu executeSetupStep monta)
 */
export interface N8nInternalPayload {
  action: SetupStep;
  instance_id: string;       // id interno do seu sistema
  instance_name: string;     // nome da instância (Evolution)
  hub_company_id: string;    // multi-tenant
  data: StepData;            // dados específicos de cada step
  metadata: {
    setup_id: string;
    timestamp: string;
    user_id: string;
  };
}

/**
 * Resposta padronizada do serviço após chamar o N8N
 */
export interface N8nWebhookResponse {
  success: boolean;
  data?: unknown;
  error?: string;
  message?: string;
}

/* =============================================================================
 * Tipos do "Envelope Estruturado" que o N8N recebe
 * ========================================================================== */

export type N8nActionType =
  | 'create_instance'
  | 'instance_connect'
  | 'settings'
  | 'webhooks'
  | 'find_contacts'
  | 'import_messages'
  | 'import_conversation'
  | 'send_message'
  | 'delete_instance'
  | 'connection_state';

/**
 * Envelope fixo que o n8n recebe em $json.body
 * - payload: dados específicos da ação (estruturado)
 * - legacy.data: tudo que você já enviava (formato antigo), para compatibilidade total
 */
export interface N8nEnvelope<TPayload = unknown> {
  action_type: N8nActionType;
  schema_version: '1.0';

  request: {
    req_action: N8nActionType;
    req_source: 'frontend' | 'system';
    req_execution_mode: 'production' | 'test';
  };

  context: {
    sys_instance_id: string;
    sys_hub_company_id: string;
    sys_company_id: string;
    sys_assigned_to: string | null;
    sys_setup_id?: string;
  };

  integrations: {
    evolution: {
      ev_server_url: string;
      ev_api_key_global: string | null;
      ev_instance_name: string;
      ev_instance_id: string | null;
    };
    supabase: {
      sb_project_id: string;
      sb_project_ref: string;
      sb_url: string;
      sb_api_url?: string;
      sb_rest_url?: string;
      sb_meta_url?: string;
      sb_auth_url?: string;
      sb_storage_url?: string;
      sb_functions_url?: string;
      sb_realtime_url?: string;

      // ✅ mantendo como você já envia hoje:
      sb_anon_key?: string;
      sb_service_role_key?: string | null;
      sb_publishable_key?: string | null;
      sb_secret_key?: string | null;

      sb_bucket_name: string;
      sb_environment: string;
      sb_enabled: boolean;
    };
  };

  target?: {
    whatsapp?: {
      wp_remote_jid: string;
      wp_number: string;
    };
  };

  options?: {
    opt_limit?: number;
    [k: string]: unknown;
  };

  /**
   * payload (estruturado) — dados específicos do comando atual
   * Ex: enviar mensagem, parâmetros da importação etc.
   */
  payload?: TPayload;

  /**
   * legacy.data — compatibilidade total:
   * aqui vai tudo que você já mandava no "formato antigo"
   */
  legacy: {
    data: Record<string, unknown>;
  };

  meta: {
    request_id: string;
    sent_at: string;
  };
}

/* =============================================================================
 * Helpers gerais
 * ========================================================================== */

function nowIso(): string {
  return new Date().toISOString();
}

function newRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Alguns lugares do frontend mandam remoteJid como "UUID|jid@..."
 * Aqui normalizamos para:
 * - wp_remote_jid = "jid@..."
 * - wp_number = "5515..."
 */
function sanitizeRemoteJid(remoteJid: string): { cleanJid: string; numberOnly: string } {
  const cleanJid = remoteJid.includes('|') ? remoteJid.split('|')[1] : remoteJid;
  const numberOnly = cleanJid.includes('@') ? cleanJid.split('@')[0] : cleanJid;
  return { cleanJid, numberOnly };
}

/** Evita logar base64 gigante e/ou secrets completos */
function truncateForLog(value: unknown, max = 120): unknown {
  if (typeof value !== 'string') return value;
  if (value.length <= max) return value;
  return value.slice(0, 40) + `...[trunc ${value.length} chars]`;
}

/* =============================================================================
 * Mapeamento SetupStep -> action_type (N8N)
 * ========================================================================== */

const stepToActionType: Record<SetupStep, N8nActionType> = {
  create: 'create_instance',
  connect: 'instance_connect',
  settings: 'settings',
  webhooks: 'webhooks',
  import_contacts: 'find_contacts',
  find_contacts: 'find_contacts',
  import_messages: 'import_messages',
};

/* =============================================================================
 * CRUD do Setup no Supabase (mantido)
 * ========================================================================== */

/**
 * Cria um novo processo de setup no banco de dados
 */
export async function createSetupProcess(
  instanceId: string,
  companyId: string,
  webhookUrl: string,
  userId: string
): Promise<string> {
  console.log('[n8nSetupService] Criando setup process:', {
    instanceId,
    companyId,
    webhookUrl: webhookUrl?.substring(0, 50) + '...',
    userId,
  });

  // Inserir com ambos os campos para compatibilidade até a migração ser aplicada
  const insertData: Record<string, unknown> = {
    instance_id: instanceId,
    hub_company_id: companyId,
    company_id: companyId, // ⚠️ temporário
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
    .from(TABLES.WHATSAPP_N8N_SETUP)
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
      instanceId,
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
    .from(TABLES.WHATSAPP_N8N_SETUP)
    .select('*')
    .eq('id', setupId)
    .single();

  if (error) throw new Error(`Erro ao buscar setup: ${error.message}`);
  return data;
}

/**
 * Atualiza o status de uma etapa específica (mantido)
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
    find_contacts: 'step_contacts',
  };

  const stepPrefix = stepFieldMap[step];

  const updateData: Record<string, unknown> = {
    [`${stepPrefix}_status`]: status,
    [`${stepPrefix}_completed_at`]: status === 'completed' ? nowIso() : null,
    [`${stepPrefix}_error`]: error || null,
    updated_at: nowIso(),
  };

  if (data) {
    if (step === 'connect' && data.qr_code) {
      updateData.step_connect_qr_code = data.qr_code;
    }
    updateData[`${stepPrefix}_data`] = data;
  }

  const { error: updateError } = await supabase
    .from(TABLES.WHATSAPP_N8N_SETUP)
    .update(updateData)
    .eq('id', setupId);

  if (updateError) throw new Error(`Erro ao atualizar status: ${updateError.message}`);

  await updateOverallStatus(setupId);
}

/**
 * Atualiza o status geral do setup (mantido)
 */
export async function updateOverallStatus(setupId: string) {
  const setup = await getSetupProcess(setupId);

  const steps: SetupStep[] = ['create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'];

  const statuses = steps.map((step) => {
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

  const allCompleted = statuses.every((s) => s === 'completed');
  const hasFailed = statuses.some((s) => s === 'failed');
  const hasProcessing = statuses.some((s) => s === 'processing');
  const hasPending = statuses.some((s) => s === 'pending');

  let overallStatus: 'not_started' | 'in_progress' | 'completed' | 'failed';
  if (allCompleted) overallStatus = 'completed';
  else if (hasFailed) overallStatus = 'failed';
  else if (hasProcessing || hasPending) overallStatus = 'in_progress';
  else overallStatus = 'not_started';

  await supabase
    .from(TABLES.WHATSAPP_N8N_SETUP)
    .update({
      overall_status: overallStatus,
      completed_at: overallStatus === 'completed' ? nowIso() : null,
      updated_at: nowIso(),
    })
    .eq('id', setupId);
}

/* =============================================================================
 * Processamento de contatos (mantido)
 * ========================================================================== */

async function processAndSaveContacts(
  setupId: string,
  instanceId: string,
  companyId: string,
  contactsData: unknown
): Promise<void> {
  try {
    console.log('[n8nSetupService] 📥 Processando contatos recebidos do N8N...');

    let contacts: unknown[] = [];
    const cd: unknown = contactsData as unknown;

    if (Array.isArray(cd)) contacts = cd;
    else if (cd?.contacts && Array.isArray(cd.contacts)) contacts = cd.contacts;
    else if (cd?.data && Array.isArray(cd.data)) contacts = cd.data;
    else {
      console.warn('[n8nSetupService] ⚠️ Formato de contatos não reconhecido:', typeof contactsData);
      return;
    }

    if (contacts.length === 0) {
      console.log('[n8nSetupService] ℹ️ Nenhum contato para processar');
      return;
    }

    console.log(`[n8nSetupService] 📊 Processando ${contacts.length} contatos...`);

    const contactsToInsert = contacts
      .map((contact: unknown) => {
        const remoteJid = contact.remoteJid || contact.remote_jid || contact.jid || '';
        const isGroupFromJid = typeof remoteJid === 'string' && remoteJid.endsWith('@g.us');
        const isGroupFromField = contact.isGroup || contact.is_group || false;
        const isGroup = !!(isGroupFromField || isGroupFromJid);

        return {
          instance_id: instanceId,
          hub_company_id: companyId,
          ev_id: contact.id || contact.ev_id || null,
          ev_remote_jid: remoteJid,
          ev_push_name: contact.pushName || contact.push_name || contact.name || null,
          ev_profile_pic_url: contact.profilePicUrl || contact.profile_pic_url || null,
          ev_is_group: isGroup,
          ev_is_saved: contact.isSaved || contact.is_saved || false,
          ev_type: contact.type || 'contact',
          ev_instance_id: contact.instanceId || contact.instance_id || null,
          ev_created_at: contact.createdAt || contact.created_at || null,
          ev_updated_at: contact.updatedAt || contact.updated_at || null,
          is_active: true,
          last_seen_at: nowIso(),
          import_source: 'evolution_api',
          metadata: {
            original_data: contact,
            imported_at: nowIso(),
          },
        };
      })
      .filter((c: unknown) => !!c.ev_remote_jid);

    if (contactsToInsert.length === 0) {
      console.warn('[n8nSetupService] ⚠️ Nenhum contato válido após processamento');
      return;
    }

    console.log(`[n8nSetupService] 💾 Salvando ${contactsToInsert.length} contatos na tabela...`);

    const batchSize = 100;
    let added = 0;
    let updated = 0;
    let errors = 0;

    for (let i = 0; i < contactsToInsert.length; i += batchSize) {
      const batch = contactsToInsert.slice(i, i + batchSize);

      const remoteJids = batch.map((c) => c.ev_remote_jid).filter(Boolean);

      const { data: existing } = await supabase
        .from(TABLES.WHATSAPP_CONTACTS)
        .select('ev_remote_jid, id, instance_id')
        .eq('instance_id', instanceId)
        .in('ev_remote_jid', remoteJids);

      const existingJids = new Set((existing || []).map((c: unknown) => c.ev_remote_jid));
      const toInsert = batch.filter((c) => !existingJids.has(c.ev_remote_jid));
      const toUpdate = batch.filter((c) => existingJids.has(c.ev_remote_jid));

      if (toInsert.length > 0) {
        const { data: inserted, error: insertError } = await supabase
          .from(TABLES.WHATSAPP_CONTACTS)
          .insert(toInsert)
          .select('id');

        if (insertError) {
          console.error(`[n8nSetupService] ❌ Erro ao inserir lote ${i / batchSize + 1}:`, insertError);
          errors += toInsert.length;
        } else {
          added += inserted?.length || 0;
        }
      }

      if (toUpdate.length > 0) {
        const updatePromises = toUpdate.map(async (contact) => {
          const { error: updateError } = await supabase
            .from(TABLES.WHATSAPP_CONTACTS)
            .update({
              ev_push_name: contact.ev_push_name,
              ev_profile_pic_url: contact.ev_profile_pic_url,
              ev_is_group: contact.ev_is_group,
              ev_is_saved: contact.ev_is_saved,
              ev_type: contact.ev_type,
              ev_updated_at: contact.ev_updated_at,
              is_active: true,
              last_seen_at: nowIso(),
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
        updated += updateResults.filter((r) => r === true).length;
        errors += updateResults.filter((r) => r === false).length;
      }
    }

    const totalProcessed = added + updated;

    const { error: updateError } = await supabase
      .from(TABLES.WHATSAPP_N8N_SETUP)
      .update({
        step_contacts_total: contacts.length,
        step_contacts_imported: totalProcessed,
        updated_at: nowIso(),
      })
      .eq('id', setupId);

    if (updateError) console.error('[n8nSetupService] ❌ Erro ao atualizar contadores:', updateError);

    console.log(
      `[n8nSetupService] ✅ Contatos processados: ${added} adicionados, ${updated} atualizados, ${errors} erros de ${contacts.length} total`
    );

    if (errors > 0 && errors / contacts.length > 0.1) {
      console.warn(
        `[n8nSetupService] ⚠️ Taxa de erro alta: ${((errors / contacts.length) * 100).toFixed(1)}%`
      );
    }
  } catch (error: unknown) {
    console.error('[n8nSetupService] ❌ Erro ao processar contatos:', error);
  }
}

/* =============================================================================
 * Payload templates (mantido) — para configs custom em tabela
 * ========================================================================== */

/**
 * Substitui variáveis no template usando:
 * - {{instance_id}}, {{hub_company_id}}, {{server_url}} etc.
 */
function replaceVariables(template: unknown, variables: Record<string, unknown>): unknown {
  if (typeof template === 'string') {
    return template.replace(/\{\{([^}]+)\}\}/g, (match, variable) => {
      const key = String(variable).trim();
      if (variables[key] != null) return String(variables[key]);

      const [table, column] = key.split('.');
      if (table && column && variables[`${table}_${column}`] != null) return String(variables[`${table}_${column}`]);

      return match;
    });
  }

  if (Array.isArray(template)) return template.map((i) => replaceVariables(i, variables));

  if (template && typeof template === 'object') {
    const out: unknown = {};
    for (const [k, v] of Object.entries(template)) out[k] = replaceVariables(v, variables);
    return out;
  }

  return template;
}

/**
 * Busca configuração de template no banco (opcional).
 * Agora suporta tanto envelope_template (novo formato visual) quanto payload_template (formato antigo).
 * Se não existir, usamos o formato padrão.
 */
async function getEnvelopeTemplate(actionType: string): Promise<unknown | null> {
  try {
    const { data: config, error } = await supabase
      .from(TABLES.N8N_WEBHOOK_PAYLOAD_CONFIGS)
      .select('envelope_template, payload_template, description, is_active')
      .eq('action_type', actionType)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      if (error.code === 'PGRST116' || error.code === '42P01' || error.code === 'PGRST301') return null;
      console.warn('[n8nSetupService] ⚠️ Erro ao buscar configuração de payload:', error);
      return null;
    }

    // Priorizar envelope_template (novo formato visual)
    if (config?.envelope_template) {
      return config.envelope_template;
    }
    
    // Fallback para payload_template (formato antigo - compatibilidade)
    if (config?.payload_template) {
      return config.payload_template;
    }
    
    return null;
  } catch (e) {
    console.warn('[n8nSetupService] ⚠️ Erro ao buscar configuração de payload:', e);
    return null;
  }
}

/**
 * @deprecated Use getEnvelopeTemplate em vez disso
 * Mantido para compatibilidade
 */
 
async function _getPayloadConfig(actionType: string): Promise<unknown | null> {
  return getEnvelopeTemplate(actionType);
}

/* =============================================================================
 * Configuração Evolution / Supabase (centralizado e claro)
 * ========================================================================== */

async function getEvolutionConfig(hubCompanyId: string): Promise<{ server_url: string; api_key_global: string }> {
  let evolutionServerUrl = 'https://evo.chatprospero.com.br';
  let evolutionApiKey = '';

  try {
    let { data: evolutionConfig } = await supabase
      .from(TABLES.ATTENDANCE_INTEGRATIONS)
      .select('config_data')
      .eq('integration_type', 'evolution')
      .eq('hub_company_id', hubCompanyId)
      .eq('is_active', true)
      .maybeSingle();

    if (!evolutionConfig) {
      const { data: globalConfig } = await supabase
        .from(TABLES.ATTENDANCE_INTEGRATIONS)
        .select('config_data')
        .eq('integration_type', 'evolution')
        .eq('is_active', true)
        .maybeSingle();
      evolutionConfig = globalConfig;
    }

    if (!evolutionConfig) {
      const { data: altConfig } = await supabase
        .from(TABLES.ATTENDANCE_INTEGRATIONS)
        .select('config_data')
        .eq('integration_type', 'evolution_api')
        .eq('hub_company_id', hubCompanyId)
        .eq('is_active', true)
        .maybeSingle();
      evolutionConfig = altConfig;
    }

    if (!evolutionConfig) {
      const { data: settingsData } = await supabase
        .from(TABLES.CORE_SETTINGS)
        .select('value')
        .eq('key', 'evolution_api_config')
        .maybeSingle();

      const cfg: unknown = settingsData?.value;
      if (cfg?.enabled && cfg?.api_url && cfg?.api_key) {
        evolutionServerUrl = cfg.api_url;
        evolutionApiKey = cfg.api_key;
        return { server_url: evolutionServerUrl, api_key_global: evolutionApiKey };
      }
    }

    if ((evolutionConfig as unknown)?.config_data) {
      const cd = (evolutionConfig as unknown).config_data;
      evolutionServerUrl = cd.server_url || cd.api_url || cd.url || evolutionServerUrl;
      evolutionApiKey = cd.api_key_global || cd.api_key || cd.apiKey || evolutionApiKey;
    }

    // fallback env
    if (!evolutionServerUrl || evolutionServerUrl === 'https://evo.chatprospero.com.br') {
      evolutionServerUrl = (import.meta as unknown).env?.VITE_EVOLUTION_API_URL || evolutionServerUrl;
    }
    if (!evolutionApiKey) {
      evolutionApiKey = (import.meta as unknown).env?.VITE_EVOLUTION_API_KEY || evolutionApiKey;
    }
  } catch (e) {
    console.warn('[n8nSetupService] ⚠️ erro ao buscar config Evolution API:', e);
  }

  return { server_url: evolutionServerUrl, api_key_global: evolutionApiKey };
}

/* =============================================================================
 * Montagem do LEGACY (tudo que você já enviava)
 * ========================================================================== */

/**
 * Monta o objeto antigo (flat) que você já enviava.
 * Isso vai para envelope.legacy.data (compatibilidade total).
 */
async function buildLegacyData(internal: N8nInternalPayload, actionType: N8nActionType): Promise<Record<string, unknown>> {
  const sb: unknown = await getAllSupabaseCredentials();
  const evo = await getEvolutionConfig(internal.hub_company_id);

  // variáveis p/ template (se existir config)
  const variables: Record<string, unknown> = {
    instance_id: internal.instance_id,
    instance_name: internal.instance_name,
    company_id: internal.hub_company_id,
    hub_company_id: internal.hub_company_id,
    user_id: internal.metadata?.user_id,
    setup_id: internal.metadata?.setup_id,
    timestamp: nowIso(),

    server_url: evo.server_url,
    api_key_global: evo.api_key_global,

    supabase_url: sb.url,
    supabase_project_ref: sb.project_ref,

    ...internal.data,
  };

  const savedTemplate = await getEnvelopeTemplate(actionType);

  // base "antigo padrão"
  const { action_type: _ignored, ...dataWithoutActionType } = internal.data || {};

  let baseLegacy: unknown = {
    action_type: actionType,
    ev_instance_name: internal.instance_name,
    instance_id: internal.instance_id,
    hub_company_id: internal.hub_company_id,
    assigned_to: internal.data?.assigned_to || internal.metadata?.user_id || null,
    server_url: evo.server_url,
    api_key_global: evo.api_key_global,
    ...dataWithoutActionType,
  };

  // se existir template salvo, aplica e faz merge
  if (savedTemplate) {
    const templated = replaceVariables(savedTemplate, variables);
    // nunca permitir quebrar action_type
    if (!templated.action_type) templated.action_type = actionType;
    baseLegacy = { ...templated, ...dataWithoutActionType, action_type: actionType };
  }

  // sempre incluir supabase completo, como você já fazia antes
  baseLegacy.supabase = {
    url: sb.url,
    api_url: sb.api_url,
    rest_url: sb.rest_url,
    meta_url: sb.meta_url,
    auth_url: sb.auth_url,
    storage_url: sb.storage_url,
    functions_url: sb.functions_url,
    realtime_url: sb.realtime_url,
    key: sb.key,
    anon_key: sb.anon_key,
    service_role_key: sb.service_role_key || null,
    publishable_key: sb.publishable_key || null,
    secret_key: sb.secret_key || null,
    login: sb.login || null,
    password: sb.password || null,
    database_password: sb.database_password || null,
    project_ref: sb.project_ref,
    project_id: sb.project_id || sb.project_ref,
    region: sb.region || null,
    environment: sb.environment || 'production',
  };

  return baseLegacy;
}

/* =============================================================================
 * Processamento de Template Visual (envelope_template)
 * ========================================================================== */

/**
 * Busca variáveis customizadas do banco de dados
 */
async function getCustomVariables(hubCompanyId: string): Promise<Record<string, unknown>> {
  try {
    const { data: variables, error } = await supabase
      .from('core_n8n_variables')
      .select('*')
      .eq('is_active', true)
      .or(`is_global.eq.true,hub_company_id.eq.${hubCompanyId}`);

    if (error) {
      if (error.code === 'PGRST116' || error.code === '42P01' || error.code === 'PGRST301') {
        return {};
      }
      console.warn('[n8nSetupService] ⚠️ Erro ao buscar variáveis customizadas:', error);
      return {};
    }

    const resolved: Record<string, unknown> = {};
    (variables || []).forEach((v: unknown) => {
      try {
        switch (v.variable_type) {
          case 'fixed':
            resolved[v.variable_name] = v.value_config?.value ?? null;
            break;
          case 'function':
            if (v.value_config?.function === 'nowIso') {
              resolved[v.variable_name] = nowIso();
            } else if (v.value_config?.function === 'randomId') {
              resolved[v.variable_name] = newRequestId();
            } else if (v.value_config?.function === 'uuid') {
              resolved[v.variable_name] = crypto.randomUUID();
            }
            break;
          // computed e database serão resolvidos depois com contexto
          default:
            resolved[v.variable_name] = null;
        }
      } catch (e) {
        console.warn(`[n8nSetupService] ⚠️ Erro ao resolver variável ${v.variable_name}:`, e);
      }
    });

    return resolved;
  } catch (e) {
    console.warn('[n8nSetupService] ⚠️ Erro ao buscar variáveis customizadas:', e);
    return {};
  }
}

/**
 * Processa um template visual (envelope_template) e constrói o envelope real.
 * Resolve variáveis, campos do banco, e valores fixos.
 */
async function processVisualTemplate(
  template: unknown,
  internal: N8nInternalPayload,
  actionType: N8nActionType,
  sb: unknown,
  evo: { server_url: string; api_key_global: string },
  evInstanceId: string | null,
  targetWhatsapp: { wp_remote_jid: string; wp_number: string } | null,
  _optLimit: number
): Promise<N8nEnvelope<unknown>> {
  // Buscar variáveis customizadas
  const customVars = await getCustomVariables(internal.hub_company_id);

  // Variáveis disponíveis (sistema + customizadas)
  const variables: Record<string, unknown> = {
    action_type: actionType,
    instance_id: internal.instance_id,
    instance_name: internal.instance_name,
    hub_company_id: internal.hub_company_id,
    company_id: internal.hub_company_id,
    user_id: internal.metadata?.user_id,
    setup_id: internal.metadata?.setup_id,
    timestamp: nowIso(),
    server_url: evo.server_url,
    api_key_global: evo.api_key_global,
    supabase_url: sb.url,
    supabase_anon_key: sb.anon_key,
    supabase_service_role_key: sb.service_role_key,
    remote_jid: targetWhatsapp?.wp_remote_jid || '',
    number: targetWhatsapp?.wp_number || '',
    ...internal.data,
    ...customVars, // Variáveis customizadas sobrescrevem se houver conflito
  };

  const envelope: unknown = {
    action_type: actionType,
    schema_version: template.schema_version || '1.0',
  };

  // Processar cada seção do template
  if (template.sections && Array.isArray(template.sections)) {
    template.sections.forEach((section: unknown) => {
      if (!section.enabled) return;

      const sectionValue: unknown = {};
      section.fields?.forEach((field: unknown) => {
        if (!field.enabled || !field.key) return;

        let value: unknown;
        switch (field.valueType) {
          case 'fixed':
            value = field.fixedValue;
            break;
          case 'variable':
            value = variables[field.variableName || field.key] ?? null;
            break;
          case 'database':
            // Para campos do banco, usar valores conhecidos ou variáveis
            if (field.databaseTable === TABLES.WHATSAPP_INSTANCES && field.databaseColumn === 'instance_id') {
              value = evInstanceId;
            } else if (field.databaseTable === 'core_hub_companies' && field.databaseColumn === 'id') {
              value = internal.hub_company_id;
            } else {
              // Fallback: tentar encontrar em variáveis
              value = variables[field.databaseColumn] ?? null;
            }
            break;
          default:
            value = null;
        }
        sectionValue[field.key] = value;
      });

      // Navegar pela estrutura aninhada (ex: "integrations.evolution")
      const keys = section.key.split('.');
      let current = envelope;
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
      }
      const lastKey = keys[keys.length - 1];
      if (Object.keys(sectionValue).length > 0) {
        current[lastKey] = { ...(current[lastKey] || {}), ...sectionValue };
      }
    });
  }

  // Garantir que meta sempre existe
  if (!envelope.meta) {
    envelope.meta = {
      request_id: newRequestId(),
      sent_at: nowIso(),
    };
  }

  // Garantir que legacy.data sempre existe (compatibilidade)
  if (!envelope.legacy) {
    envelope.legacy = {
      data: await buildLegacyData(internal, actionType),
    };
  }

  return envelope as N8nEnvelope<unknown>;
}

/* =============================================================================
 * Montagem do ENVELOPE ESTRUTURADO (novo padrão fixo)
 * ========================================================================== */

/**
 * Constrói o envelope estruturado que o N8N recebe em $json.body.
 * ✅ Inclui legacy.data com o formato antigo completo.
 * ✅ Inclui context/integrations/target/options/payload para o formato novo.
 * ✅ Agora suporta templates visuais configurados na interface.
 */
async function buildEnvelope(internal: N8nInternalPayload): Promise<N8nEnvelope<unknown>> {
  const actionType: N8nActionType = stepToActionType[internal.action] || (internal.action as unknown);

  const sb: unknown = await getAllSupabaseCredentials();
  const evo = await getEvolutionConfig(internal.hub_company_id);

  // tente obter ev_instance_id de:
  // - step_create_data (já incluído no internal.data pelo executeSetupStep)
  // - ou campos diretos
  const evInstanceId =
    internal.data?.ev_instance_id ||
    internal.data?.ev_instanceId ||
    null;

  // target (whatsapp) — só inclui se houver jid
  const jidRaw =
    internal.data?.wp_remote_jid ||
    internal.data?.remote_jid ||
    internal.data?.remoteJid ||
    internal.data?.jid ||
    '';

  const targetWhatsapp = jidRaw
    ? (() => {
        const { cleanJid, numberOnly } = sanitizeRemoteJid(String(jidRaw));
        return { wp_remote_jid: cleanJid, wp_number: numberOnly };
      })()
    : null;

  // options.opt_limit (padrão)
  const optLimit =
    internal.data?.opt_limit ??
    internal.data?.options?.opt_limit ??
    50;

  // payload (dados específicos do comando)
  // aqui você coloca "o que varia por ação" (o n8n pode usar)
  const payload = {
    ...internal.data,
  };

  // Verificar se existe template visual configurado
  const savedTemplate = await getEnvelopeTemplate(actionType);
  
  // Se existe template visual (envelope_template com sections), usar ele
  if (savedTemplate && savedTemplate.sections && Array.isArray(savedTemplate.sections)) {
    try {
      const envelope = await processVisualTemplate(
        savedTemplate,
        internal,
        actionType,
        sb,
        evo,
        evInstanceId,
        targetWhatsapp,
        optLimit
      );
      
      console.log('[n8nSetupService] 📦 Envelope construído a partir de template visual:', {
        action_type: envelope.action_type,
        template_sections: savedTemplate.sections.length,
      });
      
      return envelope;
    } catch (error: unknown) {
      console.warn('[n8nSetupService] ⚠️ Erro ao processar template visual, usando padrão:', error);
      // Continuar com estrutura padrão abaixo
    }
  }

  // Estrutura padrão (fallback ou quando não há template visual)
  const legacyData = await buildLegacyData(internal, actionType);

  const envelope: N8nEnvelope<unknown> = {
    action_type: actionType,
    schema_version: '1.0',

    request: {
      req_action: actionType,
      req_source: 'frontend',
      req_execution_mode: 'production',
    },

    context: {
      sys_instance_id: internal.instance_id,
      sys_hub_company_id: internal.hub_company_id,
      sys_company_id: internal.hub_company_id,
      sys_assigned_to: internal.data?.assigned_to || internal.metadata?.user_id || null,
      sys_setup_id: internal.metadata?.setup_id,
    },

    integrations: {
      evolution: {
        ev_server_url: evo.server_url,
        ev_api_key_global: evo.api_key_global || null,
        ev_instance_name: internal.instance_name,
        ev_instance_id: evInstanceId,
      },
      supabase: {
        sb_project_id: sb.project_id || sb.project_ref,
        sb_project_ref: sb.project_ref,
        sb_url: sb.url,
        sb_api_url: sb.api_url,
        sb_rest_url: sb.rest_url,
        sb_meta_url: sb.meta_url,
        sb_auth_url: sb.auth_url,
        sb_storage_url: sb.storage_url,
        sb_functions_url: sb.functions_url,
        sb_realtime_url: sb.realtime_url,
        sb_anon_key: sb.anon_key,
        sb_service_role_key: sb.service_role_key || null,
        sb_publishable_key: sb.publishable_key || null,
        sb_secret_key: sb.secret_key || null,
        sb_bucket_name: 'whatsapp-media',
        sb_environment: sb.environment || 'production',
        sb_enabled: true,
      },
    },

    target: targetWhatsapp ? { whatsapp: targetWhatsapp } : undefined,

    options: {
      opt_limit: Number(optLimit) || 50,
    },

    payload,

    legacy: {
      data: legacyData,
    },

    meta: {
      request_id: newRequestId(),
      sent_at: nowIso(),
    },
  };

  // log enxuto
  console.log('[n8nSetupService] 📦 Envelope pronto para enviar:', {
    action_type: envelope.action_type,
    sys_instance_id: envelope.context.sys_instance_id,
    sys_hub_company_id: envelope.context.sys_hub_company_id,
    ev_instance_name: envelope.integrations.evolution.ev_instance_name,
    has_target: !!envelope.target?.whatsapp?.wp_remote_jid,
    opt_limit: envelope.options?.opt_limit,
    legacy_keys: Object.keys(envelope.legacy.data || {}).slice(0, 15),
  });

  return envelope;
}

/* =============================================================================
 * POST no Webhook N8N (agora sempre envia envelope estruturado)
 * ========================================================================== */

async function postToN8n(
  webhookUrl: string,
  envelope: N8nEnvelope<unknown>,
  apiKey?: string
): Promise<N8nWebhookResponse> {
  if (!webhookUrl || typeof webhookUrl !== 'string' || webhookUrl.trim() === '') {
    throw new Error('URL do webhook N8N não fornecida ou inválida');
  }

  // valida URL
  let url: URL;
  try {
    url = new URL(webhookUrl);
  } catch (e: unknown) {
    throw new Error(`URL do webhook inválida: ${webhookUrl}. Erro: ${e?.message || 'URL malformada'}`);
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`Protocolo inválido na URL do webhook: ${url.protocol}. Use http:// ou https://`);
  }

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

  // log limpo
  console.log('[n8nSetupService] 📤 POST N8N:', {
    url: webhookUrl.slice(0, 70) + '...',
    action_type: envelope.action_type,
    request_id: envelope.meta.request_id,
    hasApiKey: !!apiKey,
    body_preview: {
      action_type: envelope.action_type,
      context: envelope.context,
      target: envelope.target,
      options: envelope.options,
    },
  });

  // timeout 60s
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);

  let response: Response;
  try {
    response = await fetch(webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(envelope),
      signal: controller.signal,
    });
  } catch (fetchError: unknown) {
    if (fetchError?.name === 'AbortError') throw new Error('Timeout ao conectar com o webhook N8N.');
    if (String(fetchError?.message || '').includes('CORS')) throw new Error('Erro de CORS ao conectar com o webhook N8N.');
    throw new Error(`Erro ao conectar com o webhook N8N: ${fetchError?.message || 'Erro desconhecido'}`);
  } finally {
    clearTimeout(timeoutId);
  }

  const responseText = await response.text().catch(() => '');

  console.log('[n8nSetupService] 📥 Resposta HTTP:', {
    status: response.status,
    ok: response.ok,
    statusText: response.statusText,
    bodyPreview: responseText ? responseText.slice(0, 180) : '(empty)',
  });

  if (!response.ok) {
    throw new Error(`Erro HTTP: ${response.status} ${response.statusText}. ${responseText.slice(0, 180)}`);
  }

  if (!responseText || responseText.trim() === '') {
    return { success: true, data: null, message: 'Operação realizada com sucesso (resposta vazia)' };
  }

  let rawData: unknown;
  try {
    rawData = JSON.parse(responseText);
  } catch (e: unknown) {
    throw new Error(`Resposta do N8N não é JSON válido: ${e?.message || 'parse error'}. Resposta: ${responseText.slice(0, 180)}`);
  }

  // normalização da resposta (mantida)
  // contatos: manter array completo
  if (Array.isArray(rawData) && rawData.length > 0) {
    const isContactsAction =
      envelope.action_type === 'find_contacts';

    if (isContactsAction) {
      return {
        success: true,
        data: rawData,
        message: `${rawData.length} contatos encontrados`,
      };
    }

    return {
      success: true,
      data: rawData[0],
      message: 'Operação realizada com sucesso',
    };
  }

  if (rawData && typeof rawData === 'object' && 'success' in rawData) {
    return rawData as N8nWebhookResponse;
  }

  if (rawData && typeof rawData === 'object') {
    return { success: true, data: rawData, message: 'Operação realizada com sucesso' };
  }

  return { success: false, error: 'Formato de resposta desconhecido do N8N', data: rawData };
}

/* =============================================================================
 * Logs (mantido)
 * ========================================================================== */

async function logN8nRequest(
  setupId: string,
  instanceId: string,
  action: SetupStep,
  envelope: N8nEnvelope<unknown>,
  response: N8nWebhookResponse,
  duration: number,
  success: boolean,
  error?: string
) {
  await supabase.from('mod_comercial_atendimento_whatsapp_n8n_logs').insert({
    setup_id: setupId,
    instance_id: instanceId,
    action_type: action,
    request_payload: envelope, // ✅ agora guardamos exatamente o que foi enviado
    response_payload: response,
    success,
    error_message: error,
    duration_ms: duration,
  });
}

/* =============================================================================
 * Execução do Setup Step (mantido externamente; internamente usa envelope)
 * ========================================================================== */

export async function executeSetupStep(
  setupId: string,
  action: SetupStep,
  webhookUrl: string,
  payloadData: {
    instance_id: string;
    instance_name: string;
    hub_company_id: string;
    assigned_to?: string;
    data: StepData;
  },
  userId: string,
  apiKey?: string
): Promise<N8nWebhookResponse> {
  const startTime = Date.now();

  // buscar setup para carregar dados já existentes (ex: ev_instance_id da create)
  const setup = await getSetupProcess(setupId);

  // payload interno (do seu sistema) — depois será transformado em envelope estruturado
  const internal: N8nInternalPayload = {
    action,
    instance_id: payloadData.instance_id,
    instance_name: payloadData.instance_name,
    hub_company_id: payloadData.hub_company_id,
    data: {
      ...payloadData.data,

      // ✅ garantir contexto base também dentro de "data" (mantém compatibilidade antiga)
      hub_company_id: payloadData.hub_company_id,
      assigned_to: payloadData.assigned_to || userId,

      // ✅ incluir dados de create (para próximos steps)
      ...(setup?.step_create_data && {
        ev_instance_id: setup.step_create_data.ev_instance_id,
        ev_hash: setup.step_create_data.ev_hash,
        ev_integration: setup.step_create_data.ev_integration,
        ev_status: setup.step_create_data.ev_status,
      }),
    },
    metadata: {
      setup_id: setupId,
      timestamp: nowIso(),
      user_id: userId,
    },
  };

  await updateStepStatus(setupId, action, 'processing');

  try {
    // 1) build envelope (novo padrão)
    const envelope = await buildEnvelope(internal);

    // 2) POST no N8N
    const response = await postToN8n(webhookUrl, envelope, apiKey);

    const duration = Date.now() - startTime;

    // 3) log
    await logN8nRequest(
      setupId,
      payloadData.instance_id,
      action,
      envelope,
      response,
      duration,
      response.success,
      response.error
    );

    // 4) atualiza status e salva step data
    if (response.success) {
      // Se for contatos, processa e salva
      if ((action === 'import_contacts' || action === 'find_contacts') && response.data) {
        let contactsToProcess: unknown = response.data as unknown;

        if (!Array.isArray(contactsToProcess)) {
          if (contactsToProcess?.contacts && Array.isArray(contactsToProcess.contacts)) contactsToProcess = contactsToProcess.contacts;
          else if (contactsToProcess?.data && Array.isArray(contactsToProcess.data)) contactsToProcess = contactsToProcess.data;
          else contactsToProcess = [contactsToProcess];
        }

        if (Array.isArray(contactsToProcess) && contactsToProcess.length > 0) {
          await processAndSaveContacts(setupId, internal.instance_id, internal.hub_company_id, contactsToProcess);
        }
      }

      // monta stepData para persistir no setup
      let stepData: StepData = { instance_name: internal.instance_name };

      const rd: unknown = response.data as unknown;
      if (rd) {
        if (rd.instance) {
          stepData = {
            instance_name: internal.instance_name,
            ev_instance_id: rd.instance.instanceId,
            ev_instance_name: rd.instance.instanceName,
            ev_hash: rd.hash,
            ev_integration: rd.instance.integration,
            ev_status: rd.instance.status,
            qrcode: rd.qrcode,
            settings: rd.settings,
            webhook: rd.webhook,
          };
        } else {
          if (Array.isArray(rd) && (action === 'import_contacts' || action === 'find_contacts')) {
            stepData = {
              instance_name: internal.instance_name,
              total: rd.length,
              imported: rd.length,
              from_api: rd.length,
            };
          } else {
            stepData = { instance_name: internal.instance_name, ...rd };
          }
        }
      }

      await updateStepStatus(setupId, action, 'completed', stepData);
    } else {
      await updateStepStatus(setupId, action, 'failed', undefined, response.error || 'Erro desconhecido');
    }

    return response;
  } catch (error: unknown) {
    const duration = Date.now() - startTime;
    const errorMessage = error?.message || 'Erro desconhecido';

    // log erro
    try {
      const envelope = await buildEnvelope(internal);
      await logN8nRequest(
        setupId,
        payloadData.instance_id,
        action,
        envelope,
        { success: false, error: errorMessage },
        duration,
        false,
        errorMessage
      );
    } catch {}

    await updateStepStatus(setupId, action, 'failed', undefined, errorMessage);
    throw error;
  }
}

/* =============================================================================
 * Utilidades do Setup (mantidas)
 * ========================================================================== */

export async function areAllStepsCompleted(setupId: string): Promise<boolean> {
  const setup = await getSetupProcess(setupId);
  const steps: SetupStep[] = ['create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'];

  return steps.every((step) => {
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

export async function calculateSetupProgress(setupId: string): Promise<number> {
  const setup = await getSetupProcess(setupId);
  const steps: SetupStep[] = ['create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'];

  const completedCount = steps.filter((step) => {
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
    if (status === 'pending' || status === 'failed') return step;
  }

  return null;
}

/* =============================================================================
 * Webhook específico: Importar conversa (Single Chat Import)
 * Agora também usa envelope + legacy (sem perder nada)
 * ========================================================================== */

export async function triggerConversationImport(
  instanceId: string,
  hubCompanyId: string,
  remoteJid: string,
  userId: string
): Promise<boolean> {
  console.log('[n8nSetupService] Triggering conversation import:', { instanceId, remoteJid });

  // 1) webhook global ou por empresa com fallbacks
  const { getN8nWebhookUrl } = await import('@/core/helpers/getCompanyN8nIntegration');
  const webhookUrl = await getN8nWebhookUrl(hubCompanyId);
  
  if (!webhookUrl) throw new Error('Webhook N8N não configurado. Configure em Configurações > Integrações > N8N');

  // 2) buscar instance (para ev_instance_name e ev_instance_id)
  const { data: instance } = await supabase
    .from(TABLES.WHATSAPP_INSTANCES)
    .select('instance_name, instance_id')
    .eq('id', instanceId)
    .single();

  const internal: N8nInternalPayload = {
    action: 'import_messages', // não importa aqui; vamos mandar action_type fixo no legacy e no envelope manualmente
    instance_id: instanceId,
    instance_name: instance?.instance_name || 'unknown',
    hub_company_id: hubCompanyId,
    data: {
      // dados específicos
      remote_jid: remoteJid,
      opt_limit: 50,
      assigned_to: userId,
      ev_instance_id: instance?.instance_id || null,
    },
    metadata: {
      setup_id: `conversation-import-${instanceId}`,
      timestamp: nowIso(),
      user_id: userId,
    },
  };

  // Envelope manual (action_type = import_conversation)
  const envelope = await buildEnvelope({
    ...internal,
    // forçamos o action_type via step (não existe step para import_conversation),
    // então vamos colocar como payload e corrigir no legacy também.
    action: 'import_messages',
  });

  // sobrescreve ação para o n8n
  envelope.action_type = 'import_conversation';
  envelope.request.req_action = 'import_conversation';

  // target
  const { cleanJid, numberOnly } = sanitizeRemoteJid(remoteJid);
  envelope.target = { whatsapp: { wp_remote_jid: cleanJid, wp_number: numberOnly } };
  envelope.options = { opt_limit: 50 };

  // payload específico (se quiser)
  envelope.payload = { opt_limit: 50 };

  // legacy também (mantém compatibilidade)
  envelope.legacy.data.action_type = 'import_conversation';
  envelope.legacy.data.remote_jid = cleanJid;
  envelope.legacy.data.remoteJid = cleanJid;
  envelope.legacy.data.number = numberOnly;

  const res = await postToN8n(webhookUrl, envelope);
  if (!res.success) throw new Error(res.error || 'Erro desconhecido ao importar conversa');

  return true;
}

/* =============================================================================
 * Envio de mensagem via N8N (agora envelope + legacy)
 * ========================================================================== */

export async function sendMessageViaN8N(
  companyId: string,
  instanceId: string,
  instanceName: string,
  remoteJid: string,
  payload: {
    type: string;
    content: string;
    caption?: string;
    ptt?: boolean;
    filename?: string;
    is_base64?: boolean;
  }
): Promise<boolean> {
  const logContent = truncateForLog(payload.content, 200);
  console.log('[n8nSetupService] Sending message via N8N:', {
    instanceId,
    remoteJid,
    type: payload.type,
    content: logContent,
  });

  // 1) webhook com fallbacks (instância -> empresa -> global)
  // Tentar primeiro configuração específica da instância em mod_comercial_atendimento_integracao_configs
  const { data: instanceConfig } = await supabase
    .from('vw_mod_comercial_atendimento_integracao_configs')
    .select('config_data')
    .eq('integration_type', 'n8n')
    .eq('is_active', true)
    .maybeSingle();

  let webhookUrl = (instanceConfig?.config_data as unknown)?.sendMessageWebhooks?.[instanceId] || 
                   (instanceConfig?.config_data as unknown)?.webhookUrl;

  if (!webhookUrl) {
    const { getN8nWebhookUrl } = await import('@/core/helpers/getCompanyN8nIntegration');
    webhookUrl = await getN8nWebhookUrl(companyId);
  }

  if (!webhookUrl) throw new Error('Webhook N8N não configurado para esta empresa ou instância');

  // Buscar detalhes da instância (nome e ID Evolution)
  const { data: instanceData, error: instanceError } = await supabase
    .from(TABLES.WHATSAPP_INSTANCES)
    .select('instance_name, instance_id')
    .eq('id', instanceId)
    .single();

  if (instanceError || !instanceData) {
    console.warn('[n8nSetupService] ⚠️ Instância não encontrada no banco:', instanceId);
  }

  const effectiveInstanceName = instanceData?.instance_name || instanceName;
  const evInstanceId = instanceData?.instance_id || null;

  const { cleanJid, numberOnly } = sanitizeRemoteJid(remoteJid);

  // Monta internal para reaproveitar buildEnvelope (legacy + integrations + context)
  const internal: N8nInternalPayload = {
    action: 'settings', // não importa; vamos sobrescrever action_type
    instance_id: instanceId,
    instance_name: effectiveInstanceName,
    hub_company_id: companyId,
    data: {
      assigned_to: null,
      remote_jid: cleanJid,
      wp_remote_jid: cleanJid,
      number: numberOnly,
      opt_limit: 0,
      message_type: payload.type,
      content: payload.content,
      caption: payload.caption,
      is_ptt: payload.ptt,
      filename: payload.filename,
      is_base64: payload.is_base64,
      ev_instance_id: evInstanceId, // Incluir no data para buildEnvelope
    },
    metadata: {
      setup_id: `send-message-${instanceId}`,
      timestamp: nowIso(),
      user_id: 'system',
    },
  };

  const envelope = await buildEnvelope(internal);

  // sobrescreve ação para o n8n
  envelope.action_type = 'send_message';
  envelope.request.req_action = 'send_message';

  envelope.target = { whatsapp: { wp_remote_jid: cleanJid, wp_number: numberOnly } };

  // payload novo estruturado
  envelope.payload = {
    message_type: payload.type,
    content: payload.content,
    caption: payload.caption,
    ptt: payload.ptt,
    filename: payload.filename,
    is_base64: payload.is_base64,
  };

  // legacy.data: manter como você já mandava (formato antigo)
  envelope.legacy.data.action_type = 'send_message';
  envelope.legacy.data.hub_company_id = companyId;
  envelope.legacy.data.company_id = companyId;
  envelope.legacy.data.instance_id = instanceId;
  envelope.legacy.data.ev_instance_name = instanceName;
  envelope.legacy.data.remote_jid = cleanJid;
  envelope.legacy.data.remoteJid = cleanJid;
  envelope.legacy.data.number = numberOnly;
  envelope.legacy.data.message_type = payload.type;
  envelope.legacy.data.content = payload.content;
  envelope.legacy.data.caption = payload.caption;
  envelope.legacy.data.is_ptt = payload.ptt;
  envelope.legacy.data.filename = payload.filename;
  envelope.legacy.data.is_base64 = payload.is_base64;

  // log truncado
  console.log('[n8nSetupService] Envelope send_message (preview):', {
    action_type: envelope.action_type,
    target: envelope.target,
    payload: { ...envelope.payload, content: truncateForLog((envelope.payload as unknown)?.content, 120) },
  });

  const res = await postToN8n(webhookUrl, envelope);

  if (!res.success) {
    throw new Error(`Erro ao enviar mensagem via N8N: ${res.error || 'desconhecido'}`);
  }

  return true;
}
