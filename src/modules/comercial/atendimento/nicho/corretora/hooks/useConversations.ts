/**
 * Hook para gerenciar conversas - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { ConversationService, ChatConversation } from '../services/conversationService';
import { useWhatsAppIntegration } from '@/integrations/evolution';

export const useConversations = () => {
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { integrations } = useWhatsAppIntegration();

  // Determinar quais instâncias o usuário pode ver
  const allInstances = integrations?.map(i => i.instance_name) || [];
  const connectedInstances = integrations?.filter(i => i.is_connected).map(i => i.instance_name) || [];

  console.log('🔍 [useConversations] Empresa:', companyId);
  console.log('🔍 [useConversations] Todas as instâncias:', allInstances);
  console.log('🔍 [useConversations] Instâncias conectadas:', connectedInstances);

  /**
   * Query principal para buscar conversas no Supabase
   */
  const query = useQuery({
    queryKey: ['conversations-grouped', companyId, allInstances, connectedInstances],
    queryFn: async () => {
      console.log('🔍 [useConversations] Buscando conversas para empresa:', companyId);

      let query = supabase
        .from('chat_conversations')
        .select('*')
        .order('conv_last_message_at', { ascending: false });

      // Aplicar filtro de empresa se disponível
      if (companyId) {
        query = query.eq('hub_company_id', companyId);
      }

      // Aplicar filtros baseados nas instâncias do WhatsApp
      if (allInstances.length > 0) {
        query = query.or(`wa_instance_name.in.(${allInstances.join(',')}),wa_instance_name.is.null`);
        console.log('🔍 [useConversations] Filtrando conversas por instâncias:', allInstances);
      }

      const { data, error } = await query;

      if (error) {
        console.error('❌ [useConversations] Erro ao buscar conversas:', error);
        throw error;
      }

      console.log(`✅ [useConversations] Dados recebidos: ${data?.length || 0} conversas`);
      
      // Ordenar conversas por data da última mensagem ou criação
      const sortedData = data?.sort((a, b) => 
        new Date(b.conv_last_message_at || b.conv_created_at).getTime() - 
        new Date(a.conv_last_message_at || a.conv_created_at).getTime()
      ) || [];

      return sortedData as ChatConversation[];
    },
    enabled: !!companyId,
  });

  /**
   * Separar conversas por status
   */
  const activeConversations = query.data?.filter(conv => {
    const isActive = (conv.conv_status === 'atribuida' || conv.conv_status === 'ativa' || conv.conv_status === 'assigned') && conv.conv_assigned_to;
    return isActive;
  }) || [];

  const queueConversations = query.data?.filter(conv => {
    const isInQueue = (conv.conv_status === 'aberta' || conv.conv_status === 'aguardando' || conv.conv_status === 'open' || conv.conv_status === 'pending') && !conv.conv_assigned_to;
    return isInQueue;
  }) || [];

  const closedConversations = query.data?.filter(conv => 
    conv.conv_status === 'fechada' || conv.conv_status === 'finalizada' || conv.conv_status === 'closed'
  ) || [];

  console.log('📊 [useConversations] Distribuição:');
  console.log('   - Total:', query.data?.length || 0);
  console.log('   - Ativas:', activeConversations.length);
  console.log('   - Fila:', queueConversations.length); 
  console.log('   - Fechadas:', closedConversations.length);

  /**
   * Real-time subscriptions
   */
  useEffect(() => {
    if (!companyId) return;

    const channel = supabase
      .channel(`conversations-realtime-${companyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_conversations',
          filter: companyId ? `hub_company_id=eq.${companyId}` : undefined
        },
        (payload) => {
          console.log('🔄 [useConversations] Conversation updated:', payload);
          queryClient.invalidateQueries({ queryKey: ['conversations-grouped', companyId] });
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [companyId, queryClient]);

  return {
    ...query,
    data: query.data || [],
    activeConversations,
    queueConversations,
    closedConversations
  };
};

