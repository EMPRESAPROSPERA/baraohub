/**
 * Hook para buscar conversas categorizadas como Pós-venda
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useLogControl } from '@/core/modules/debug-control/hooks/useLogControl';
import type { ChatConversation } from './types';

const processConversationData = (data: any[]): ChatConversation[] => {
  return data?.map(conv => ({
    ...conv,
    assigned_to_name: conv.assigned_to_profile ? 
      `${conv.assigned_to_profile.first_name} ${conv.assigned_to_profile.last_name || ''}`.trim() : 
      undefined
  })) || [];
};

export const usePosVendaConversations = () => {
  const queryClient = useQueryClient();
  const { shouldLog } = useLogControl();

  const query = useQuery({
    queryKey: ['pos-venda-conversations'],
    queryFn: async () => {
      if (shouldLog('conversationDebugEnabled')) {
        console.log('🛍️ Buscando conversas de pós-venda...');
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
        .eq('conversation_category', 'pos_venda')
        .order('updated_at', { ascending: false });

      if (error) {
        if (shouldLog('conversationDebugEnabled')) {
          console.error('❌ Erro ao buscar conversas pós-venda:', error);
        }
        throw error;
      }

      if (shouldLog('conversationDebugEnabled')) {
        console.log('✅ Conversas pós-venda carregadas:', data?.length || 0);
      }
      return processConversationData(data || []);
    },
    enabled: true,
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    staleTime: 5000,
  });

  // Real-time updates
  useEffect(() => {
    if (shouldLog('realtimeDebugEnabled')) {
      console.log('🔄 Configurando real-time para conversas pós-venda...');
    }
    
    const channel = supabase
      .channel('pos-venda-conversations-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations'
      }, (payload) => {
        if (shouldLog('realtimeDebugEnabled')) {
          console.log('📡 Pós-venda Real-time update:', payload);
        }
      })
      .subscribe();

    return () => {
      if (shouldLog('realtimeDebugEnabled')) {
        console.log('🔌 Desconectando real-time pós-venda conversations...');
      }
      supabase.removeChannel(channel);
    };
  }, [shouldLog]);

  return query;
};

