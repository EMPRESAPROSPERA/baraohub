/**
 * Helper para obter configuração N8N global do banco de dados
 * 
 * Busca a configuração global da tabela company_n8n_integrations
 * As configurações N8N são globais, não por empresa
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
 * Obtém a configuração N8N global (apenas configuração ativa)
 */
export async function getN8nIntegration(): Promise<N8nIntegration | null> {
  try {
    const { data, error } = await supabase
      .from('company_n8n_integrations')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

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
 * Obtém apenas a URL do webhook N8N global
 */
export async function getN8nWebhookUrl(): Promise<string | null> {
  const config = await getN8nIntegration();
  return config?.webhook_url || null;
}

/**
 * @deprecated Use getN8nIntegration() instead - configurações são globais
 * Mantido para compatibilidade durante migração
 */
export async function getCompanyN8nIntegration(
  _companyId?: string
): Promise<N8nIntegration | null> {
  return getN8nIntegration();
}

/**
 * @deprecated Use getN8nWebhookUrl() instead - configurações são globais
 * Mantido para compatibilidade durante migração
 */
export async function getCompanyN8nWebhookUrl(
  _companyId?: string
): Promise<string | null> {
  return getN8nWebhookUrl();
}

