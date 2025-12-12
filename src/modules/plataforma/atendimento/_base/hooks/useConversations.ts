/**
 * Hook principal para gerenciar conversas no sistema de atendimento
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import type { ChatConversation } from '../types';

// Hook placeholder para useSellerAssignments
const useSellerAssignments = () => {
  return {
    myAssignment: null,
    canSeeAllInstances: true,
    getMyInstances: () => []
  };
};

/**
 * Hook principal para buscar e gerenciar conversas
 */
export function useConversations() {
  const queryClient = useQueryClient();
  const { integrations } = useWhatsAppIntegration();
  const { myAssignment, canSeeAllInstances, getMyInstances } = useSellerAssignments();

  // Determinar quais instâncias o usuário pode ver
  const allInstances = integrations?.map(i => i.instance_name) || [];
  const connectedInstances = integrations?.filter(i => i.is_connected).map(i => i.instance_name) || [];

  const query = useQuery({
    queryKey: ['conversations-grouped', allInstances, connectedInstances],
    queryFn: async () => {
      console.log('🔍 [useConversations] Buscando conversas...');
      console.log('📋 [useConversations] Instâncias disponíveis:', allInstances);
      
      // Buscar TODAS as conversas usando paginação (Supabase limita a 1000 por query)
      const pageSize = 1000;
      let allData: any[] = [];
      let page = 0;
      let hasMore = true;

      while (hasMore) {
        const from = page * pageSize;
        const to = (page + 1) * pageSize - 1;
        
        const { data, error } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .select('*')
          .range(from, to);

        if (error) {
          console.error('❌ [useConversations] Erro ao buscar conversas:', error);
          // Tentar buscar sem ordenação para debug
          const { data: allData, error: allError } = await supabase
            .from('mod_comercial_atendimento_chat_conversations')
            .select('*')
            .limit(5);
          
          if (!allError && allData) {
            console.log('📊 [useConversations] Amostra de dados (primeiras 5 conversas):', allData);
            console.log('📋 [useConversations] Campos disponíveis:', allData.length > 0 ? Object.keys(allData[0]) : []);
          }
          throw error;
        }

        if (!data || data.length === 0) {
          hasMore = false;
          break;
        }

        allData = [...allData, ...data];
        hasMore = data.length === pageSize;
        page++;

        console.log(`📄 [useConversations] Página ${page}: ${data.length} conversas (Total acumulado: ${allData.length})`);
      }
      
      console.log('✅ [useConversations] Total de conversas encontradas:', allData.length);
      
      if (allData.length > 0) {
        console.log('📋 [useConversations] Primeira conversa (amostra):', allData[0]);
        console.log('📋 [useConversations] Campos da primeira conversa:', Object.keys(allData[0]));
      }
      
      // Filtrar por instâncias no código (se necessário)
      let filteredData = allData;
      if (allInstances.length > 0 && filteredData.length > 0) {
        filteredData = filteredData.filter((conv: any) => {
          const instanceName = conv.wa_instance_name || conv.whatsapp_instance_name;
          return !instanceName || allInstances.includes(instanceName);
        });
        console.log('🔍 [useConversations] Conversas após filtro de instâncias:', filteredData.length);
      }
      
      // Ordenar conversas por data da última mensagem ou criação
      const sortedData = filteredData.sort((a: any, b: any) => {
        const dateA = new Date(a.conv_last_message_at || a.last_message_at || a.conv_created_at || a.created_at || 0).getTime();
        const dateB = new Date(b.conv_last_message_at || b.last_message_at || b.conv_created_at || b.created_at || 0).getTime();
        return dateB - dateA;
      });

      return sortedData as unknown as ChatConversation[];
    },
    enabled: true,
  });

  // Separar conversas por status
  const activeConversations = query.data?.filter(conv => {
    const status = conv.conv_status || conv.status;
    const isActive = (status === 'atribuida' || status === 'ativa' || status === 'assigned') && (conv.conv_assigned_to || conv.assigned_to);
    return isActive;
  }) || [];

  const queueConversations = query.data?.filter(conv => {
    const status = conv.conv_status || conv.status;
    // ✅ Status permitidos pela constraint: 'pending', 'active', 'resolved', 'archived'
    // Fila = status 'pending' (ou valores legados) E não atribuída
    const isInQueue = (status === 'pending' || status === 'active' || status === 'aberta' || status === 'aguardando' || status === 'open') && !(conv.conv_assigned_to || conv.assigned_to);
    return isInQueue;
  }) || [];

  // Real-time subscription para atualizar conversas automaticamente
  useEffect(() => {
    const channel = supabase
      .channel('conversations-realtime-grouped')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'mod_comercial_atendimento_chat_conversations'
        },
        (payload) => {
          console.log('📡 [useConversations] Realtime update recebido:', {
            eventType: payload.eventType,
            id: payload.new?.id || payload.old?.id
          });
          // Invalidar queries para forçar refetch
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
          queryClient.invalidateQueries({ queryKey: ['conversations-grouped'] });
        }
      )
      .subscribe((status) => {
        console.log('📡 [useConversations] Subscription status:', status);
        if (status === 'SUBSCRIBED') {
          console.log('✅ [useConversations] Subscrição realtime ativa');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ [useConversations] Erro na subscrição realtime');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return {
    ...query,
    data: query.data || [],
    activeConversations,
    queueConversations,
    refetch: query.refetch,
  };
}

export default useConversations;

