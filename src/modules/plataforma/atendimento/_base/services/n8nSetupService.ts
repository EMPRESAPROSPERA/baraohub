/**
 * Serviço para comunicação com N8N no processo de setup de instâncias WhatsApp
 * 
 * Este serviço gerencia todas as etapas do processo de criação e configuração
 * de instâncias WhatsApp via Evolution API através do N8N.
 */

import { supabase } from '@/integrations/supabase/client';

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
 * Envia requisição para o webhook N8N
 */
async function sendToN8n(
  webhookUrl: string,
  payload: N8nWebhookPayload,
  apiKey?: string
): Promise<N8nWebhookResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Erro HTTP: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data;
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
    if (response.success) {
      // Salvar dados da resposta
      await updateStepStatus(setupId, action, 'completed', response.data);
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

