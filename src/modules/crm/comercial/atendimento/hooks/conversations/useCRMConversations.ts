/**
 * Hook para buscar conversas categorizadas como CRM
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';
import { useLogControl } from '@/core/modules/debug-control/hooks/useLogControl';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/hooks/useConversations';

const processConversationData = (data: any[]): ChatConversation[] => {
  return data.map((item) => ({
    ...item,
    assigned_to_name: item.assigned_to_profile 
      ? `${item.assigned_to_profile.first_name} ${item.assigned_to_profile.last_name || ''}`.trim()
      : null,
  }));
};

export const useCRMConversations = () => {
  const { shouldLog } = useLogControl();

  const query = useQuery({
    queryKey: ['crm-conversations'],
    queryFn: async () => {
      if (shouldLog('conversationDebugEnabled')) {
        console.log('🏢 Buscando conversas do CRM...');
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
        .eq('conversation_category', 'crm')
        .order('last_contact', { ascending: false });

      if (error) {
        if (shouldLog('conversationDebugEnabled')) {
          console.error('❌ Erro ao buscar conversas CRM:', error);
        }
        throw error;
      }

      if (shouldLog('conversationDebugEnabled')) {
        console.log('✅ Conversas CRM carregadas:', data?.length || 0);
      }
      return processConversationData(data || []);
    },
    staleTime: 1000 * 30, // 30 seconds
  });

  // Real-time updates
  useEffect(() => {
    if (shouldLog('realtimeDebugEnabled')) {
      console.log('🔄 Configurando real-time para conversas CRM...');
    }
    
    const channel = supabase
      .channel('crm-conversations-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'chat_conversations'
      }, (payload) => {
        if (shouldLog('realtimeDebugEnabled')) {
          console.log('📡 CRM Real-time update:', payload);
        }
      })
      .subscribe();

    return () => {
      if (shouldLog('realtimeDebugEnabled')) {
        console.log('🔌 Desconectando real-time CRM conversations...');
      }
      supabase.removeChannel(channel);
    };
  }, [query, shouldLog]);

  return query;
};
