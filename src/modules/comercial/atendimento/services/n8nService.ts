/**
 * Service para gerenciar integração com N8N
 * Gerencia o envio de dados para webhooks do N8N
 */

import { supabase } from '@/integrations/supabase/client';

export interface N8nConfig {
  url: string;
  apiKey: string;
  workflowId?: string;
  instanceName: string;
  instanceTag: string;
  webhookUrl: string;
}

export interface N8nWebhookPayload {
  instance_name: string;
  instance_tag: string;
  event_type: string;
  data: any;
  timestamp: string;
}

/**
 * Carrega configuração do N8N do banco de dados
 */
export async function loadN8nConfig(): Promise<N8nConfig | null> {
  try {
    // Obter company_id do usuário atual
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data: profile } = await supabase
      .from('core_profiles')
      .select('email')
      .eq('user_id', user.id)
      .single();

    if (!profile) return null;

    // Buscar configuração do N8N
    const { data, error } = await supabase
      .from('integration_configs')
      .select('*')
      .eq('integration_type', 'n8n')
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      console.error('Erro ao carregar configuração N8N:', error);
      return null;
    }

    if (!data?.config_data) return null;

    return data.config_data as N8nConfig;
  } catch (error) {
    console.error('Erro ao carregar configuração N8N:', error);
    return null;
  }
}

/**
 * Envia payload para webhook do N8N
 */
export async function sendToN8n(
  eventType: string,
  data: any,
  instanceName: string,
  instanceTag: string
): Promise<boolean> {
  try {
    const config = await loadN8nConfig();
    
    if (!config) {
      console.warn('Configuração N8N não encontrada');
      return false;
    }

    // Verificar se a instância corresponde à configurada
    if (config.instanceName !== instanceName) {
      console.warn(`Instância ${instanceName} não corresponde à configurada: ${config.instanceName}`);
      return false;
    }

    const payload: N8nWebhookPayload = {
      instance_name: instanceName,
      instance_tag: instanceTag,
      event_type: eventType,
      data,
      timestamp: new Date().toISOString(),
    };

    const webhookUrl = config.webhookUrl || config.url;
    
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': config.apiKey,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error('Erro ao enviar para N8N:', response.statusText);
      return false;
    }

    console.log('Payload enviado com sucesso para N8N');
    return true;
  } catch (error) {
    console.error('Erro ao enviar para N8N:', error);
    return false;
  }
}

/**
 * Busca dados do banco de dados para enviar ao N8N
 */
export async function fetchInstanceData(
  instanceName: string
): Promise<any> {
  try {
    // Buscar informações da instância
    const { data: instance, error: instanceError } = await supabase
      .from('mod_comercial_atendimento_whatsapp_instances')
      .select('*')
      .eq('instance_name', instanceName)
      .single();

    if (instanceError) {
      console.error('Erro ao buscar instância:', instanceError);
      return null;
    }

    // Buscar conversas ativas
    const { data: conversations, error: convError } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .eq('instance_id', instance.id)
      .eq('status', 'active')
      .limit(100);

    if (convError) {
      console.error('Erro ao buscar conversas:', convError);
    }

    // Buscar mensagens recentes
    const { data: messages, error: msgError } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('*')
      .eq('conversation_id', instance.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (msgError) {
      console.error('Erro ao buscar mensagens:', msgError);
    }

    return {
      instance,
      conversations: conversations || [],
      messages: messages || [],
    };
  } catch (error) {
    console.error('Erro ao buscar dados da instância:', error);
    return null;
  }
}

/**
 * Processa evento e envia dados para N8N
 */
export async function processAndSendToN8n(
  eventType: string,
  instanceName: string,
  instanceTag: string,
  additionalData?: any
): Promise<boolean> {
  try {
    // Buscar dados do banco
    const instanceData = await fetchInstanceData(instanceName);
    
    if (!instanceData) {
      console.warn('Dados da instância não encontrados');
      return false;
    }

    // Preparar payload combinando dados do banco e dados adicionais
    const payload = {
      ...instanceData,
      event_type: eventType,
      metadata: additionalData || {},
    };

    // Enviar para N8N
    return await sendToN8n(eventType, payload, instanceName, instanceTag);
  } catch (error) {
    console.error('Erro ao processar e enviar para N8N:', error);
    return false;
  }
}

