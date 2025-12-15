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
      
      // Carregar apenas 50 conversas inicialmente
      const limit = 50;
      
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*')
        .order('last_message_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('❌ [useConversations] Erro ao buscar conversas:', error);
        throw error;
      }

      console.log(`✅ [useConversations] Dados recebidos: ${data?.length || 0} conversas`);
      
      if (data && data.length > 0) {
        console.log('📋 [useConversations] Primeira conversa (amostra):', data[0]);
        console.log('📋 [useConversations] Campos da primeira conversa:', Object.keys(data[0]));
      }
      
      // Filtrar por instâncias no código (se necessário)
      let filteredData = data || [];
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

  /**
   * Carregar mais conversas
   */
  const loadMore = async () => {
    const currentConversations = queryClient.getQueryData<ChatConversation[]>(
      ['conversations-grouped', allInstances, connectedInstances]
    ) || [];

    const limit = 50;
    const offset = currentConversations.length;

    console.log(`📥 [useConversations] Carregando mais conversas: offset=${offset}, limit=${limit}, atual=${currentConversations.length}`);

    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('*')
      .order('last_message_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('❌ [useConversations] Erro ao carregar mais conversas:', error);
      return 0;
    }

    if (data && data.length > 0) {
      // Filtrar por instâncias
      let filteredData = data;
      if (allInstances.length > 0) {
        filteredData = filteredData.filter((conv: any) => {
          const instanceName = conv.wa_instance_name || conv.whatsapp_instance_name;
          return !instanceName || allInstances.includes(instanceName);
        });
      }

      // Adicionar novas conversas ao cache
      const updatedConversations = queryClient.setQueryData<ChatConversation[]>(
        ['conversations-grouped', allInstances, connectedInstances],
        (oldConversations = []) => {
          // Combinar e remover duplicatas
          const combined = [...oldConversations, ...filteredData];
          const unique = combined.filter((conv, index, self) =>
            index === self.findIndex(c => c.id === conv.id)
          );
          
          // Reordenar por data
          const sorted = unique.sort((a: any, b: any) => {
            const dateA = new Date(a.conv_last_message_at || a.last_message_at || a.conv_created_at || a.created_at || 0).getTime();
            const dateB = new Date(b.conv_last_message_at || b.last_message_at || b.conv_created_at || b.created_at || 0).getTime();
            return dateB - dateA;
          }) as ChatConversation[];
          
          console.log(`✅ [useConversations] Cache atualizado: ${oldConversations.length} → ${sorted.length} conversas`);
          return sorted;
        }
      );

      // O React Query notifica automaticamente os componentes quando setQueryData é chamado
      console.log(`✅ [useConversations] Mais ${filteredData.length} conversas carregadas (total: ${updatedConversations?.length || 0})`);
      return filteredData.length;
    }

    console.log('⚠️ [useConversations] Nenhuma conversa adicional encontrada');
    return 0;
  };

  /**
   * Verificar se há mais conversas para carregar
   */
  const hasMore = async (): Promise<boolean> => {
    const currentConversations = queryClient.getQueryData<ChatConversation[]>(
      ['conversations-grouped', allInstances, connectedInstances]
    ) || [];

    const currentCount = currentConversations.length;
    console.log(`🔍 [useConversations] Verificando se há mais conversas: atual=${currentCount}`);

    // Se carregou menos que 50, provavelmente não há mais
    if (currentCount < 50) {
      console.log('⚠️ [useConversations] Menos de 50 conversas, não há mais');
      return false;
    }

    // Verificar se há mais tentando carregar uma conversa além do limite atual
    const offset = currentCount;

    // Tentar carregar apenas 1 item na posição do offset para verificar se existe
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations')
      .select('id')
      .order('last_message_at', { ascending: false })
      .range(offset, offset)
      .limit(1);

    if (error) {
      console.error('❌ [useConversations] Erro ao verificar se há mais conversas:', error);
      return false;
    }

    const hasMoreConversations = (data?.length || 0) > 0;
    
    console.log(`📊 [useConversations] Verificação: offset=${offset}, encontrado=${data?.length || 0}, hasMore=${hasMoreConversations}`);
    
    return hasMoreConversations;
  };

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
    loadMore,
    hasMore
  };
}

export default useConversations;

