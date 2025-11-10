import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

export interface Message {
  id: string;
  conversation_id: string;
  direction: 'in' | 'out';
  content: string;
  message_type: string;
  author_role: string;
  created_at: string;
  metadata?: any;
}

export interface Conversation {
  id: string;
  lead_id: string;
  status: string;
  last_message_at: string;
  created_at: string;
  commercial_leads: {
    id: string;
    name: string;
    phone: string;
    stage: string;
  };
}

export const useRealtimeConversations = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);

  // OTIMIZAÇÃO: Remover polling duplicado - usar apenas real-time
  const conversationsQuery = useQuery({
    queryKey: ['conversations', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          commercial_leads (
            id,
            name,
            phone,
            stage
          )
        `)
        .eq('hub_company_id', companyId)
        .eq('status', 'open')
        .order('last_message_at', { ascending: false });
      
      if (error) throw error;
      return data as Conversation[];
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000, // 10 minutos - cache persiste
    refetchOnWindowFocus: false,
    refetchInterval: false, // Remover polling - confiar apenas no real-time
  });

  // Query para buscar mensagens de uma conversa específica
  const useConversationMessages = (conversationId: string | null) => {
    return useQuery({
      queryKey: ['messages', conversationId],
      queryFn: async () => {
        if (!conversationId) return [];
        
        const { data, error } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true });
        
        if (error) throw error;
        return data as Message[];
      },
      enabled: !!conversationId,
      staleTime: 2 * 60 * 1000, // 2 minutos
      gcTime: 5 * 60 * 1000, // 5 minutos
      refetchOnWindowFocus: false,
    });
  };

  // Configurar realtime para novas mensagens
  useEffect(() => {
    if (!companyId) return;

    const channel = supabase
      .channel('conversations-realtime')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversations.company_id=eq.${companyId}`
      }, (payload) => {
        console.log('New message received:', payload);
        
        // Invalidar queries relacionadas
        queryClient.invalidateQueries({ queryKey: ['messages'] });
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
        
        // Opcional: Mostrar notificação
        if (payload.new.direction === 'in') {
          // Nova mensagem recebida
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Nova mensagem WhatsApp', {
              body: payload.new.content,
              icon: '/favicon.ico'
            });
          }
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'conversations',
        filter: `company_id=eq.${companyId}`
      }, (payload) => {
        console.log('Conversation updated:', payload);
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'conversations',
        filter: `company_id=eq.${companyId}`
      }, (payload) => {
        console.log('New conversation:', payload);
        queryClient.invalidateQueries({ queryKey: ['conversations'] });
      })
      .subscribe((status) => {
        console.log('Realtime status:', status);
        setIsConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
      setIsConnected(false);
    };
  }, [companyId, queryClient]);

  // Solicitar permissão para notificações
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  return {
    conversations: conversationsQuery.data || [],
    isLoading: conversationsQuery.isLoading,
    error: conversationsQuery.error,
    isConnected,
    useConversationMessages,
    refetch: conversationsQuery.refetch
  };
};