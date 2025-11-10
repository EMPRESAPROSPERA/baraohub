import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';
import { useLogControl } from '@/core/modules/debug-control/hooks/useLogControl';

const processConversationData = (data: any[]): ChatConversation[] => {
  return data.map(conv => ({
    ...conv,
    last_message_time: conv.last_message_time ? new Date(conv.last_message_time) : null,
    created_at: new Date(conv.conv_created_at),
    updated_at: new Date(conv.conv_updated_at),
    assigned_to_name: conv.assigned_to_profile 
      ? `${conv.assigned_to_profile.first_name} ${conv.assigned_to_profile.last_name || ''}`.trim()
      : null,
  }));
};

export const useAllConversations = () => {
  const { shouldLog } = useLogControl();

  return useQuery({
    queryKey: ['all-conversations'],
    queryFn: async () => {
      if (shouldLog('conversationDebugEnabled')) {
        console.log('🔄 FETCHING all conversations');
      }
      
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select(`
          *,
          assigned_to_profile:profiles!assigned_to(
            id,
            first_name,
            last_name
          )
        `)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      
      const processedData = processConversationData(data);
      
      if (shouldLog('conversationDebugEnabled')) {
        console.log('✅ All conversations loaded:', processedData.length);
      }
      
      return processedData;
    },
    enabled: true,
    refetchInterval: 30000, // ⚠️ CORRIGIDO: 30s em vez de 5s para evitar loop
    refetchOnWindowFocus: true,
    staleTime: 15000, // ⚠️ CORRIGIDO: 15s de cache
  });
};

export const useQueueConversations = () => {
  const queryClient = useQueryClient();
  const { shouldLog } = useLogControl();

  const query = useQuery({
    queryKey: ['queue-conversations'],
    queryFn: async () => {
      if (shouldLog('conversationDebugEnabled')) {
        console.log('🔄 FETCHING queue conversations - FIFO order by created_at');
      }
      
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select(`
          *,
          assigned_to_profile:profiles!assigned_to(
            id,
            first_name,
            last_name
          )
        `)
        .in('status', ['pending', 'open', 'aguardando', 'aberta'])
        .is('assigned_to', null)
        .order('created_at', { ascending: true }); // FIFO rigoroso

      if (error) throw error;
      
      const processedData = processConversationData(data);
      
      // Ordenação estável por created_at + id para garantir consistência
      const stableSorted = processedData.sort((a, b) => {
        const timeA = new Date(a.conv_created_at).getTime();
        const timeB = new Date(b.conv_created_at).getTime();
        if (timeA !== timeB) return timeA - timeB;
        return a.id.localeCompare(b.id); // Fallback por ID para estabilidade
      });
      
      const queueWithPosition = stableSorted.map((conv, index) => {
        const waitTime = Math.floor((Date.now() - new Date(conv.conv_created_at).getTime()) / 1000 / 60); // minutos
        return { 
          ...conv, 
          is_waiting: true,
          queue_position: index + 1,
          wait_time_minutes: waitTime
        };
      });
      
      if (shouldLog('conversationDebugEnabled')) {
        console.log('✅ Queue FIFO order:', queueWithPosition.map(c => ({ 
          id: c.id.slice(-8), 
          position: c.conv_queue_position, 
          created: c.conv_created_at,
          wait_minutes: c.wait_time_minutes
        })));
      }
      
      return queueWithPosition;
    },
    enabled: true,
    refetchInterval: 15000, // ⚠️ CORRIGIDO: 15s em vez de 3s para evitar loop
    refetchOnWindowFocus: true,
    staleTime: 8000, // ⚠️ CORRIGIDO: 8s de cache
  });

  useEffect(() => {
    const channel = supabase
      .channel('queue-conversations-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations'
      }, (payload: any) => {
        if (shouldLog('realtimeDebugEnabled')) {
          console.log('🔄 Real-time queue update:', payload);
        }
        
        // Invalidate if the change affects queue conversations
        const shouldInvalidate = payload.new?.conv_status === 'pending' || 
                                payload.new?.conv_status === 'open' || 
                                payload.old?.conv_status === 'pending' || 
                                payload.old?.conv_status === 'open' ||
                                (payload.new?.conv_assigned_to === null || payload.old?.conv_assigned_to === null);

        if (shouldInvalidate) {
          if (shouldLog('realtimeDebugEnabled')) {
            console.log('🔄 Invalidating queue cache due to real-time change');
          }
          // Force immediate refresh
          queryClient.invalidateQueries({ queryKey: ['queue-conversations'] });
          queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
          
          // Refetch immediately
          query.refetch();
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, query, shouldLog]);

  return query;
};

export const useActiveConversations = () => {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['active-conversations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select(`
          *,
          assigned_to_profile:profiles!assigned_to(
            id,
            first_name,
            last_name
          )
        `)
        .in('status', ['assigned', 'active', 'atribuida', 'ativa'])
        .not('assigned_to', 'is', null)
        .order('last_contact', { ascending: false });

      if (error) throw error;
      return processConversationData(data);
    },
    enabled: true,
    refetchInterval: 15000,
  });

  useEffect(() => {
    const channel = supabase
      .channel('active-conversations-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations'
      }, (payload: any) => {
        // Invalidate if the change affects active conversations
        if (payload.new?.conv_status === 'assigned' || payload.new?.conv_status === 'active' ||
            payload.old?.conv_status === 'assigned' || payload.old?.conv_status === 'active' ||
            payload.new?.conv_assigned_to || payload.old?.conv_assigned_to) {
          queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
          queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return query;
};

