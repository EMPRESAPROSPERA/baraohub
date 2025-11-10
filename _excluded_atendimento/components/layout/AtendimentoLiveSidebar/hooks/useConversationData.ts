/**
 * Hook privado para carregar dados de conversas, instâncias e vendedores
 */
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLiveConversations } from '../../../../whatsapp-live/hooks/useLiveConversations';
import { useConversationCount } from '../../../../whatsapp-live/hooks/useConversationCount';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';
import { formatName, getConversationIdentifier } from '../utils/formatters';

interface UseConversationDataProps {
  instance: string;
  selectedInstance: string;
  allConversations: ChatConversation[];
  isAdmin: boolean;
}

export const useConversationData = ({
  instance,
  selectedInstance,
  allConversations,
  isAdmin,
}: UseConversationDataProps) => {
  // Carregar conversas do WhatsApp
  const { chats: allChats, loading } = useLiveConversations('');
  
  // Contador otimizado
  const { count: todasCount } = useConversationCount(instance, {
    hasLastMessage: true
  });

  // Filtrar chats por instância selecionada
  const chats = useMemo(() => {
    if (selectedInstance === 'all') {
      return allChats;
    } else {
      return allChats.filter(chat => chat.instanceName === selectedInstance);
    }
  }, [allChats, selectedInstance]);

  // Mapear conversas por identificador
  const conversationsByIdentifier = useMemo(() => {
    const map = new Map<string, ChatConversation>();
    allConversations.forEach(conv => {
      if (conv.id) map.set(conv.id, conv);
      
      const lid = (conv as unknown as Record<string, unknown>).wa_remote_lid;
      if (lid && typeof lid === 'string') map.set(lid, conv);
      
      const jid = conv.wa_remote_jid;
      if (jid) map.set(jid, conv);
    });
    return map;
  }, [allConversations]);

  // Buscar instâncias disponíveis
  const { data: instances = [] } = useQuery({
    queryKey: ['instances-for-filter'],
    queryFn: async () => {
      const { data: activeInstances, error: activeError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('instance_name')
        .eq('is_active', true)
        .order('instance_name');
      
      if (!activeError && activeInstances && activeInstances.length > 0) {
        return activeInstances.map(row => row.instance_name).filter(Boolean).sort();
      }
      
      const { data: conversationInstances, error: convError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('wa_instance_name')
        .not('wa_instance_name', 'is', null)
        .order('wa_instance_name');
        
      if (convError) throw convError;
      
      const uniqueInstances = [...new Set(conversationInstances.map(row => row.wa_instance_name).filter(Boolean))];
      return uniqueInstances.sort();
    }
  });

  // Buscar vendedores (só para admin)
  const { data: sellers = [] } = useQuery({
    queryKey: ['sellers-for-filter', allConversations.length, selectedInstance],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_profiles')
        .select('id, first_name, last_name, role')
        .in('role', ['vendedor', 'admin', 'supervisor'])
        .eq('status', 'approved')
        .eq('is_active', true)
        .order('first_name');
        
      if (error) throw error;
      
      const conversationsToCount = selectedInstance === 'all' 
        ? allConversations 
        : allConversations.filter(conv => conv.wa_instance_name === selectedInstance);
      
      const sellersWithCounts = data.map(user => {
        const assignedConversations = conversationsToCount.filter(conv => conv.conv_assigned_to === user.id);
        const chatCount = assignedConversations.length;
        
        return {
          id: user.id as string,
          name: formatName(user.first_name as string || 'Sem nome'),
          role: user.role as string,
          chatCount
        };
      });
      
      return sellersWithCounts.sort((a, b) => {
        if (b.chatCount !== a.chatCount) {
          return b.chatCount - a.chatCount;
        }
        return a.name.localeCompare(b.name);
      });
    },
    enabled: isAdmin
  });

  return {
    chats,
    loading,
    todasCount,
    conversationsByIdentifier,
    instances,
    sellers,
  };
};


