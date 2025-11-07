import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useConversationStatus = () => {
  const queryClient = useQueryClient();

  const updateStatus = useMutation({
    mutationFn: async ({ 
      conversationId, 
      status, 
      reason = '' 
    }: { 
      conversationId: string; 
      status: 'aberta' | 'em_atendimento' | 'finalizada' | 'fechada';
      reason?: string;
    }) => {
      console.log(`🔄 Atualizando status da conversa ${conversationId} para ${status}`);
      
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({ 
          status,
          updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .select();

      if (error) {
        console.error('❌ Erro ao atualizar status:', error);
        throw error;
      }

      // Log da mudança de status usando função segura
      const { data: user } = await supabase.auth.getUser();
      if (user?.user?.id) {
        await supabase
          .from('core_audit_logs')
          .insert({
            user_id: user.user.id,
            action: 'CONVERSATION_STATUS_CHANGE',
            module: 'atendimento',
            table_name: 'chat_conversations',
            record_id: conversationId,
            new_values: { status },
            metadata: { reason: reason || 'Status alterado' }
          });
      }

      console.log('✅ Status atualizado com sucesso:', data);
      return data;
    },
    onSuccess: (data, variables) => {
      console.log('🎉 Status da conversa atualizado:', variables);
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['queue-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['crm-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['pos-venda-conversations'] });
      
      toast.success(`Status da conversa alterado para ${variables.conv_status}!`);
    },
    onError: (error) => {
      console.error('❌ Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar status da conversa');
    },
  });

  const closeConversation = useMutation({
    mutationFn: async ({ 
      conversationId, 
      reason = 'Fechada pelo atendente' 
    }: { 
      conversationId: string; 
      reason?: string;
    }) => {
      console.log(`🔒 Fechando conversa ${conversationId}`);
      
      const { data, error } = await supabase.rpc('close_conversation', {
        p_conversation_id: conversationId,
        p_reason: reason
      });

      if (error) {
        console.error('❌ Erro ao fechar conversa:', error);
        throw error;
      }

      console.log('✅ Conversa fechada com sucesso:', data);
      return data;
    },
    onSuccess: (data, variables) => {
      console.log('🎉 Conversa fechada com sucesso:', variables);
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['queue-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['active-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['all-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['crm-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['pos-venda-conversations'] });
      
      toast.success('Conversa fechada com sucesso!');
    },
    onError: (error) => {
      console.error('❌ Erro ao fechar conversa:', error);
      toast.error('Erro ao fechar conversa');
    },
  });

  return {
    updateStatus,
    closeConversation,
  };
};
