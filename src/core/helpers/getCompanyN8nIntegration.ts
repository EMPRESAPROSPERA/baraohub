/**
 * Helper para obter configuração N8N global ou por empresa do banco de dados
 * 
 * Busca a configuração da tabela core_automation_flows
 */

import { supabase } from '@/integrations/supabase/client';

export interface N8nIntegration {
  id: string;
  n8n_url: string;
  n8n_api_key: string;
  workflow_id?: string | null;
  webhook_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Obtém a configuração N8N global ou por empresa (apenas configuração ativa)
 */
export async function getN8nIntegration(companyId?: string): Promise<N8nIntegration | null> {
  try {
    // 1. Tentar tabela nova (Core Automation)
    let query = supabase
      .from('core_automation_flows')
      .select('*')
      .eq('is_active', true);

    if (companyId) {
      query = query.eq('hub_company_id', companyId);
    }

    const { data, error } = await query.maybeSingle();

    if (!error && data) {
      return data;
    }

    // 2. Fallback: Tabela legada (Company N8N Integrations)
    console.log('[getN8nIntegration] Tentando fallback para tabela legada...');
    const legacyQuery = supabase
      .from('vw_core_company_n8n_integrations')
      .select('*')
      .eq('is_active', true);

    const { data: legacyData, error: legacyError } = await legacyQuery.maybeSingle();

    if (!legacyError && legacyData) {
      return legacyData as unknown as N8nIntegration;
    }

    // 3. Fallback: Tabela de integrações do atendimento
    console.log('[getN8nIntegration] Tentando fallback para mod_comercial_atendimento_integracao_configs...');
    const { data: atendimentoData, error: atendimentoError } = await supabase
      .from('vw_mod_comercial_atendimento_integracao_configs')
      .select('config_data')
      .eq('integration_type', 'n8n')
      .eq('is_active', true)
      .maybeSingle();

    if (!atendimentoError && atendimentoData?.config_data) {
      const cd = atendimentoData.config_data as unknown;
      return {
        id: 'atendimento-config',
        n8n_url: cd.url || '',
        n8n_api_key: cd.apiKey || '',
        webhook_url: cd.webhookUrl || '',
        workflow_id: cd.workflowId || null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    }

    if (error && error.code !== 'PGRST116' && error.code !== '42P01') {
      console.error('[getN8nIntegration] Erro ao buscar configuração:', error);
    }
    
    return null;
  } catch (error) {
    console.error('[getN8nIntegration] Erro:', error);
    return null;
  }
}

/**
 * Obtém apenas a URL do webhook N8N global ou por empresa
 */
export async function getN8nWebhookUrl(companyId?: string): Promise<string | null> {
  const config = await getN8nIntegration(companyId);
  return config?.webhook_url || null;
}

/**
 * @deprecated Use getN8nIntegration(companyId)
 * Mantido para compatibilidade durante migração
 */
export async function getCompanyN8nIntegration(
  companyId?: string
): Promise<N8nIntegration | null> {
  return getN8nIntegration(companyId);
}

/**
 * @deprecated Use getN8nWebhookUrl(companyId)
 * Mantido para compatibilidade durante migração
 */
export async function getCompanyN8nWebhookUrl(
  companyId?: string
): Promise<string | null> {
  return getN8nWebhookUrl(companyId);
}
