/**
 * Hook para configuração de integrações - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

interface IntegrationConfig {
  instanceName: string;
  serverUrl: string;
  apiKey: string;
}

export const useIntegrationConfig = (conversationId: string) => {
  const [config, setConfig] = useState<IntegrationConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!companyId) {
          throw new Error('Empresa não identificada');
        }

        // Buscar a conversa para obter o user_id
        const { data: conversation, error: conversationError } = await supabase
          .from('chat_conversations')
          .select('user_id')
          .eq('id', conversationId)
          .eq('hub_company_id', companyId)
          .single();

        if (conversationError) {
          throw new Error('Conversa não encontrada');
        }

        // Buscar a integração ativa da empresa (a tabela não tem user_id, usa created_by ou busca por empresa)
        const { data: integration, error: integrationError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .select('instance_name, instance_key')
          .eq('hub_company_id', companyId)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (integrationError) {
          // Fallback para configurações padrão
          console.warn('Integração não encontrada, usando configurações padrão');
          setConfig({
            instanceName: process.env.NEXT_PUBLIC_DEFAULT_INSTANCE_NAME || 'default',
            serverUrl: process.env.NEXT_PUBLIC_EVOLUTION_API_URL || '',
            apiKey: process.env.NEXT_PUBLIC_EVOLUTION_API_KEY || ''
          });
        } else {
          // Mapear instance_key para apiKey e usar URL padrão da Evolution API
          setConfig({
            instanceName: integration.instance_name,
            serverUrl: process.env.NEXT_PUBLIC_EVOLUTION_API_URL || 'https://api.chatprospero.com.br',
            apiKey: integration.instance_key || ''
          });
        }

      } catch (err) {
        console.error('Erro ao buscar configuração da integração:', err);
        setError(err instanceof Error ? err.message : 'Erro desconhecido');
        
        // Fallback para configurações padrão
        setConfig({
          instanceName: process.env.NEXT_PUBLIC_DEFAULT_INSTANCE_NAME || 'default',
          serverUrl: process.env.NEXT_PUBLIC_EVOLUTION_API_URL || '',
          apiKey: process.env.NEXT_PUBLIC_EVOLUTION_API_KEY || ''
        });
      } finally {
        setLoading(false);
      }
    };

    if (conversationId && companyId) {
      fetchConfig();
    }
  }, [conversationId, companyId]);

  return { config, loading, error };
};

