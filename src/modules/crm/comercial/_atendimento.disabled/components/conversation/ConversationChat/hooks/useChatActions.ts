/**
 * Hook privado para ações do chat (delete, refresh, save summary)
 */
import { useCallback } from 'react';
import { useEvolutionMessages } from '@/integrations/evolution';
import { useUpdateConversationSummary } from '@/modules/crm/comercial/atendimento/hooks/useUpdateConversationSummary';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { ChatConversation } from '@/modules/crm/comercial/atendimento/types';

export const useChatActions = (conversation: ChatConversation | null) => {
  const { fetchMessages: fetchEvolutionMessages, isFetching: isFetchingEvolution } = useEvolutionMessages();
  const updateSummaryMutation = useUpdateConversationSummary();

  const handleSaveSummary = useCallback(async (summary: string) => {
    if (!conversation?.id) return;
    
    try {
      await updateSummaryMutation.mutateAsync({
        conversationId: conversation.id,
        summary
      });
    } catch (error) {
      console.error('Erro ao salvar contexto:', error);
    }
  }, [conversation?.id, updateSummaryMutation]);

  const handleRefreshMessages = useCallback(async () => {
    console.log('🔄 BOTÃO DE REFRESH CLICADO!');
    console.log('📱 Dados da conversa:', {
      id: conversation?.id,
      client_phone: conversation?.client_phone,
      wa_instance_name: conversation?.wa_instance_name
    });

    if (!conversation || !conversation.client_phone || !conversation.wa_instance_name) {
      console.log('❌ Validação falhou - informações insuficientes');
      toast.error('Informações insuficientes para buscar mensagens');
      return;
    }

    try {
      console.log('🚀 INICIANDO BUSCA DE MENSAGENS...');
      
      await fetchEvolutionMessages({
        conversationId: conversation.id,
        phoneNumber: conversation.client_phone,
        instanceName: conversation.wa_instance_name,
        limit: 50
      });
      
      console.log('✅ BUSCA DE MENSAGENS CONCLUÍDA!');
    } catch (error) {
      console.error('❌ ERRO AO BUSCAR MENSAGENS:', error);
      toast.error(`Erro ao buscar mensagens: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    }
  }, [conversation, fetchEvolutionMessages]);

  const handleDeleteConversation = useCallback(async (
    setIsDeleting: (value: boolean) => void,
    onConversationDeleted?: () => void
  ) => {
    if (!conversation || !window.confirm('Tem certeza que deseja deletar esta conversa?')) return;
    
    setIsDeleting(true);
    try {
      await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .delete()
        .eq('conversation_id', conversation.id);

      const { error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .delete()
        .eq('id', conversation.id);

      if (error) throw error;

      toast.success('Conversa deletada com sucesso');
      onConversationDeleted?.();
    } catch (error) {
      console.error('Erro ao deletar conversa:', error);
      toast.error('Erro ao deletar conversa');
    } finally {
      setIsDeleting(false);
    }
  }, [conversation]);

  return {
    handleSaveSummary,
    handleRefreshMessages,
    handleDeleteConversation,
    updateSummaryMutation,
    isFetchingEvolution,
  };
};


