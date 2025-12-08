import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
// import { ATENDIMENTO_LIVE_PATH } from '@/modules/plataforma/atendimento/_base/constants/routes'; // Módulo isolado

interface IniciarAtendimentoData {
  clienteId: string;
  clienteNome: string;
  clienteTelefone?: string;
  motivo?: string;
}

interface RetornarPosVendaData {
  conversationId: string;
  observacoes?: string;
}

export const useIniciarAtendimento = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async (data: IniciarAtendimentoData) => {
      if (!user) throw new Error('Usuário não autenticado');

      // 1. Buscar ou criar conversa
      let conversation = null;
      
      if (data.clienteTelefone) {
        // Tentar encontrar conversa existente
        const { data: existingConversations } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .select('*')
          .eq('client_phone', data.clienteTelefone)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (existingConversations && existingConversations.length > 0) {
          conversation = existingConversations[0];
          
          // Atualizar status da conversa existente
          await supabase
            .from('mod_comercial_atendimento_chat_conversations')
            .update({
              status: 'assigned',
              assigned_to: user.id,
              moved_to_crm: false,
              updated_at: new Date().toISOString()
            })
            .eq('id', conversation.id);
        }
      }

      // Se não encontrou conversa existente, criar nova
      if (!conversation) {
        const { data: newConversation, error } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .insert({
            user_id: user.id,
            assigned_to: user.id,
            client_name: data.clienteNome,
            client_phone: data.clienteTelefone || 'N/A',
            channel: 'posVenda',
            status: 'assigned',
            conversation_type: 'direct',
            wa_is_group: false,
            tags: ['pos-venda', 'atendimento'],
            moved_to_crm: false
          })
          .select()
          .single();

        if (error) throw error;
        conversation = newConversation;

        // Criar mensagem inicial explicativa
        await supabase
          .from('mod_comercial_atendimento_chat_conversations_messages')
          .insert({
            conversation_id: conversation.id,
            message: `Cliente transferido do pós-venda para atendimento. Motivo: ${data.motivo || 'Não especificado'}`,
            sender_type: 'system',
            message_type: 'text',
            from_agent: false,
            sent_via: 'system'
          });
      }

      // Log da transferência
      await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert({
          conversation_id: conversation.id,
          user_id: user.id,
          action: 'transferred_from_postsale',
          details: `Cliente transferido do pós-venda: ${data.motivo || 'Sem motivo especificado'}`
        });

      return conversation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Cliente direcionado para atendimento!');
      // Redirecionar para a página de atendimento
      // const ATENDIMENTO_LIVE_PATH = '/comercial/atendimento-live'; // Módulo isolado
      // setTimeout(() => {
      //   navigate(ATENDIMENTO_LIVE_PATH);
      // }, 1000);
    },
    onError: (error) => {
      console.error('Erro ao iniciar atendimento:', error);
      toast.error('Erro ao direcionar cliente para atendimento');
    },
  });
};

export const useRetornarPosVenda = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: RetornarPosVendaData) => {
      if (!user) throw new Error('Usuário não autenticado');

      // Atualizar categoria da conversa para pós-venda (mantém no atendimento)
      const { error: conversationError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({
          conversation_category: 'pos_venda',
          updated_at: new Date().toISOString()
        })
        .eq('id', data.conversationId);

      if (conversationError) throw conversationError;

      // Registrar retorno ao pós-venda
      await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert({
          conversation_id: data.conversationId,
          user_id: user.id,
          action: 'returned_to_postsale',
          details: `Conversa retornada ao pós-venda: ${data.observacoes || 'Sem observações'}`
        });

      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['post-sale-clients'] });
      toast.success('Cliente retornado ao pós-venda! Continue o atendimento na aba Pós-venda.');
    },
    onError: (error) => {
      console.error('Erro ao retornar cliente ao pós-venda:', error);
      toast.error('Erro ao retornar cliente ao pós-venda');
    },
  });
};
