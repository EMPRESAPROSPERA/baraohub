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
    let query = supabase
      .from('core_automation_flows')
      .select('*')
      .eq('is_active', true);

    if (companyId) {
      query = query.eq('hub_company_id', companyId);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      console.error('[getN8nIntegration] Erro ao buscar configuração:', error);
      return null;
    }

    return data;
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
