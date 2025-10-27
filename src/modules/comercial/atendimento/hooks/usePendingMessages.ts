import { supabase } from '@/integrations/supabase/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

interface PendingMessage {
  id: string;
  conversation_id: string;
  created_at: string;
  message: string;
}

/**
 * Hook para gerenciar mensagens pendentes e forçar sincronização
 */
export const usePendingMessages = () => {
  const queryClient = useQueryClient();

  // Buscar mensagens pendentes
  const fetchPendingMessages = async (): Promise<PendingMessage[]> => {
    const { data, error } = await supabase
      .from('mod_comercial_atendimento_chat_conversations_messages')
      .select('id, conversation_id, created_at, message')
      .eq('sent_via', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  };

  // Forçar sincronização de mensagens através do webhook
  const forceSyncMessages = async (instanceName?: string) => {
    try {
      // Chamar função do Supabase para forçar sincronização
      const { data, error } = await supabase.functions.invoke('whatsapp-sync', {
        body: { 
          action: 'sync_messages',
          instanceName: instanceName || 'auto'
        }
      });

      if (error) throw error;

      return data?.syncedCount || 0;
    } catch (error) {
      console.error('Erro na sincronização forçada:', error);
      throw error;
    }
  };

  // Atualizar mensagens pendentes
  const updatePendingMessages = async () => {
    const pendingMessages = await fetchPendingMessages();
    
    let updatedCount = 0;
    
    for (const message of pendingMessages) {
      try {
        // Marcar mensagens antigas como entregues
        const messageAge = Date.now() - new Date(message.conv_created_at).getTime();
        const fiveMinutes = 5 * 60 * 1000;
        
        if (messageAge > fiveMinutes) {
          await supabase
            .from('mod_comercial_atendimento_chat_conversations_messages')
            .update({ sent_via: 'delivered' })
            .eq('id', message.id);
          
          updatedCount++;
        }
      } catch (error) {
        console.error(`Erro ao atualizar mensagem ${message.id}:`, error);
      }
    }
    
    return updatedCount;
  };

  // Mutation para sincronização forçada
  const syncMessagesMutation = useMutation({
    mutationFn: forceSyncMessages,
    onSuccess: (syncedCount) => {
      toast.success(`${syncedCount} mensagens sincronizadas com sucesso!`);
      // Invalidar queries de conversas e mensagens
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversation-messages'] });
    },
    onError: (error) => {
      console.error('Erro na sincronização:', error);
      toast.error('Erro ao sincronizar mensagens');
    }
  });

  // Mutation para atualizar mensagens pendentes
  const updatePendingMutation = useMutation({
    mutationFn: updatePendingMessages,
    onSuccess: (updatedCount) => {
      if (updatedCount > 0) {
        toast.success(`${updatedCount} mensagens pendentes atualizadas!`);
        queryClient.invalidateQueries({ queryKey: ['conversation-messages'] });
      }
    },
    onError: (error) => {
      console.error('Erro ao atualizar mensagens pendentes:', error);
      toast.error('Erro ao atualizar mensagens pendentes');
    }
  });

  return {
    forceSyncMessages: syncMessagesMutation.mutate,
    updatePendingMessages: updatePendingMutation.mutate,
    isSyncing: syncMessagesMutation.isPending || updatePendingMutation.isPending,
    fetchPendingMessages
  };
};
