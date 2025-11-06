
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useCloseConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          status: 'closed',
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .select()
        .single();

      if (error) throw error;

      // Log da ação
      await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert([{
          conversation_id: conversationId,
          user_id: user.id,
          action: 'closed',
          details: 'Conversa finalizada pelo atendente'
        }]);

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Conversa finalizada com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao finalizar conversa:', error);
      toast.error('Erro ao finalizar conversa');
    },
  });
};

export const useViewConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Log da ação de visualização
      await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert([{
          conversation_id: conversationId,
          user_id: user.id,
          action: 'viewed',
          details: 'Conversa visualizada em modo espião'
        }]);

      return { conversationId, userId: user.id };
    },
    onSuccess: () => {
      toast.success('Visualização ativada');
    },
    onError: (error) => {
      console.error('Erro ao visualizar conversa:', error);
      toast.error('Erro ao acessar conversa');
    },
  });
};

export const useTransferConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, targetUserId }: { conversationId: string; targetUserId: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          assigned_to: targetUserId,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .select()
        .single();

      if (error) throw error;

      // Log da transferência
      await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert([{
          conversation_id: conversationId,
          user_id: user.id,
          action: 'transferred',
          details: `Conversa transferida para outro atendente`
        }]);

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Conversa transferida com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao transferir conversa:', error);
      toast.error('Erro ao transferir conversa');
    },
  });
};

export const useUpdateConversationPriority = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, priority }: { conversationId: string; priority: number }) => {
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          priority,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Prioridade atualizada!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar prioridade:', error);
      toast.error('Erro ao atualizar prioridade');
    },
  });
};
