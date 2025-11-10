import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
// import { ATENDIMENTO_LIVE_PATH } from '@/modules/crm/comercial/atendimento/constants/routes'; // Módulo isolado
import type { ChatConversation } from '../types/conversations';

export const useCreateConversationFromNegocio = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async ({ 
      negocioId, 
      negocioTitle, 
      funnelName, 
      stageName, 
      clientName, 
      clientPhone, 
      clientEmail 
    }: {
      negocioId: string;
      negocioTitle: string;
      funnelName: string;
      stageName: string;
      clientName: string;
      clientPhone: string;
      clientEmail?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Criar nova conversa vinculada ao negócio
      const { data: conversation, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .insert([{
          client_name: clientName,
          client_phone: clientPhone,
          client_email: clientEmail,
          negocio_id: negocioId,
          funnel_name: funnelName,
          stage_name: stageName,
          channel: 'CRM',
          status: 'open',
          user_id: user.id,
          last_message: `Conversa iniciada via CRM - Negócio: ${negocioTitle}`,
          last_contact: new Date().toISOString(),
          last_message_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) throw error;

      // Criar mensagem inicial automática
      await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .insert([{
          conversation_id: conversation.id,
          message: `🔗 Atendimento aberto via CRM\n📋 Negócio: ${negocioTitle}\n🎯 Funil: ${funnelName}\n📍 Etapa: ${stageName}`,
          sender_type: 'agent',
          sender_name: 'Sistema CRM',
          from_agent: true,
          sent_via: 'crm-integration',
          message_type: 'system'
        }]);

      // Log da ação
      await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .insert([{
          conversation_id: conversation.id,
          user_id: user.id,
          action: 'opened',
          details: `Conversa criada via CRM para negócio: ${negocioTitle}`
        }]);

      return conversation;
    },
    onSuccess: (conversation) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Atendimento aberto via CRM!');
      
      // Navegar para o atendimento com a conversa selecionada
      navigate(ATENDIMENTO_LIVE_PATH, { 
        state: { selectedConversationId: conversation.id }
      });
    },
    onError: (error) => {
      console.error('Erro ao criar atendimento via CRM:', error);
      toast.error('Erro ao abrir atendimento');
    },
  });
};

export const useConversationByNegocio = (negocioId: string | null) => {
  return useQuery({
    queryKey: ['conversation-by-negocio', negocioId],
    queryFn: async () => {
      if (!negocioId) return null;
      
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*')
        .eq('negocio_id', negocioId)
        .order('created_at', { ascending: false })
        .maybeSingle();

      if (error) throw error;
      return data as unknown as ChatConversation | null;
    },
    enabled: !!negocioId,
  });
};

export const useNegocioByConversation = (conversationId: string | null) => {
  return useQuery({
    queryKey: ['negocio-by-conversation', conversationId],
    queryFn: async () => {
      if (!conversationId) return null;
      
      const { data: conversation, error: conversationError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('negocio_id, funnel_name, stage_name, client_name, client_phone, client_email')
        .eq('id', conversationId)
        .maybeSingle();

      if (conversationError) throw conversationError;
      if (!conversation?.negocio_id) return conversation; // Retorna dados da conversa mesmo sem negócio

      const { data: negocio, error: negocioError } = await supabase
        .from('mod_comercial_crm_negocios')
        .select(`
          *,
          companies(*),
          profiles(*),
          funnels(id, name, color)
        `)
        .eq('id', conversation.negocio_id)
        .maybeSingle();

      if (negocioError) throw negocioError;
      return negocio ? { 
        ...negocio, 
        funnel_name: conversation.funnel_name, 
        stage_name: conversation.stage_name,
        conversation_data: conversation
      } : conversation;
    },
    enabled: !!conversationId,
  });
};

export const useUpdateNegocioFromConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      negocioId, 
      stageId,
      stageName,
      funnelId,
      notes,
      conversationId 
    }: {
      negocioId: string;
      stageId?: string;
      stageName?: string;
      funnelId?: string;
      notes?: string;
      conversationId?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      console.log('🔄 Iniciando devolução para CRM:', { 
        negocioId, 
        stageId, 
        stageName, 
        funnelId, 
        conversationId 
      });

      // Verificar se o negócio existe
      const { data: existingNegocio, error: negocioCheckError } = await supabase
        .from('mod_comercial_crm_negocios')
        .select('id, title')
        .eq('id', negocioId)
        .single();

      if (negocioCheckError || !existingNegocio) {
        console.error('❌ Negócio não encontrado:', negocioCheckError);
        throw new Error('Negócio não encontrado');
      }

      console.log('✅ Negócio encontrado:', existingNegocio);

      const updateData: any = { updated_at: new Date().toISOString() };
      
      // Atualizar stage com UUID se fornecido
      if (stageId) {
        // Buscar a stage para validar e obter informações
        const { data: stageData, error: stageError } = await supabase
          .from('funnel_stages')
          .select('*')
          .eq('id', stageId)
          .single();

        if (stageError) {
          console.error('❌ Erro ao buscar stage:', stageError);
          throw new Error('Stage não encontrada');
        }

        updateData.stage = stageName || stageData.name;
        console.log('✅ Stage encontrada:', stageData);
      }

      // Atualizar funnel se fornecido
      if (funnelId) {
        updateData.funnel_id = funnelId;
      }

      // 1. Atualizar o negócio
      const { data: updatedNegocio, error: negocioError } = await supabase
        .from('mod_comercial_crm_negocios')
        .update(updateData)
        .eq('id', negocioId)
        .select()
        .single();

      if (negocioError) {
        console.error('❌ Erro ao atualizar negócio:', negocioError);
        throw negocioError;
      }

      console.log('✅ Negócio atualizado:', updatedNegocio);

      // 2. Atualizar a conversa relacionada - fechar e remover das ativas
      if (conversationId) {
        console.log('🔄 Atualizando conversa:', conversationId);
        
        const { data: updatedConversation, error: conversationError } = await supabase
          .from('mod_comercial_atendimento_chat_conversations')
          .update({
            status: 'closed',
            assigned_to: null,
            is_waiting: false,
            updated_at: new Date().toISOString(),
            last_message: `Lead devolvido ao CRM - ${stageName || 'Nova etapa'}`,
            last_message_at: new Date().toISOString()
          })
          .eq('id', conversationId)
          .select()
          .single();

        if (conversationError) {
          console.error('❌ Erro ao atualizar conversa:', conversationError);
          // Não falhar se a conversa não for encontrada, apenas logar
        } else {
          console.log('✅ Conversa atualizada:', updatedConversation);
        }

        // Log da ação na conversa
        await supabase
          .from('mod_comercial_atendimento_conversation_logs')
          .insert([{
            conversation_id: conversationId,
            user_id: user.id,
            action: 'closed',
            details: `Lead devolvido ao CRM - ${existingNegocio.title} movido para ${stageName || 'nova etapa'}`
          }]);
      }

      // 3. Se há notas, adicionar como mensagem de sistema na conversa
      if (notes && conversationId) {
        console.log('📝 Adicionando notas à conversa:', notes);
        
        await supabase
          .from('mod_comercial_atendimento_chat_conversations_messages')
          .insert([{
            conversation_id: conversationId,
            message: `📋 Observações do atendimento:\n${notes}`,
            sender_type: 'agent',
            sender_name: 'Sistema',
            from_agent: true,
            sent_via: 'crm-return',
            message_type: 'system'
          }]);
      }

      return { negocio: updatedNegocio, conversationClosed: !!conversationId };
    },
    onSuccess: (result) => {
      // Invalidar queries relacionadas de forma específica
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['negocio-by-conversation'] });
      queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      
      // Invalidar especificamente conversas ativas para remover da lista
      queryClient.invalidateQueries({ 
        queryKey: ['conversations'],
        predicate: (query) => {
          // Invalidar qualquer query de conversas que possa estar filtrando por status
          return query.queryKey[0] === 'conversations';
        }
      });
      
      console.log('✅ Cache invalidado após devolução');
      
      if (result.conversationClosed) {
        toast.success('Lead devolvido ao CRM e removido das conversas ativas!');
      } else {
        toast.success('Lead devolvido ao CRM com sucesso!');
      }
    },
    onError: (error) => {
      console.error('❌ Erro ao devolver lead:', error);
      toast.error(`Erro ao devolver lead: ${error.message}`);
    },
  });
};

// Novo hook para exclusão de conversas
export const useDeleteConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      console.log('🗑️ Deletando conversa:', conversationId);

      // Primeiro, deletar mensagens da conversa
      const { error: messagesError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations_messages')
        .delete()
        .eq('conversation_id', conversationId);

      if (messagesError) {
        console.error('❌ Erro ao deletar mensagens:', messagesError);
        throw messagesError;
      }

      // Deletar logs da conversa
      const { error: logsError } = await supabase
        .from('mod_comercial_atendimento_conversation_logs')
        .delete()
        .eq('conversation_id', conversationId);

      if (logsError) {
        console.error('❌ Erro ao deletar logs:', logsError);
        throw logsError;
      }

      // Por fim, deletar a conversa
      const { error: conversationError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .delete()
        .eq('id', conversationId);

      if (conversationError) {
        console.error('❌ Erro ao deletar conversa:', conversationError);
        throw conversationError;
      }

      console.log('✅ Conversa deletada com sucesso');
      return conversationId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversation-messages'] });
      toast.success('Atendimento excluído com sucesso!');
    },
    onError: (error) => {
      console.error('❌ Erro ao excluir atendimento:', error);
      toast.error('Erro ao excluir atendimento');
    },
  });
};
