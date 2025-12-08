/**
 * Hook para mensagens pendentes - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { ConversationMessage } from '../services/messageService';

export const usePendingMessages = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['pending-messages', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      // Buscar mensagens não lidas de conversas da empresa
      let query = supabase
        .from('chat_conversations_messages')
        .select(`
          *,
          conversation:chat_conversations!inner (
            id,
            client_name,
            client_phone,
            hub_company_id
          )
        `)
        .is('ts_read', null)
        .eq('sender_is_agent', false)
        .order('ts_message', { ascending: false });

      // Filtrar por empresa através da conversa
      if (companyId) {
        query = query.eq('conversation.hub_company_id', companyId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Erro ao buscar mensagens pendentes:', error);
        return [];
      }

      return (data || []) as ConversationMessage[];
    },
    enabled: !!companyId,
    refetchInterval: 30000, // Atualizar a cada 30 segundos
  });
};

