import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface CreateNegocioFromConversationParams {
  conversationId: string;
  title: string;
  description?: string;
  value?: number;
  company_id?: string;
  funnel_id?: string;
  stage?: string;
  priority?: 'low' | 'medium' | 'high';
  estimated_close_date?: string;
}

export const useCreateNegocioFromConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: CreateNegocioFromConversationParams) => {
      const { conversationId, ...negocioData } = params;

      // 1. Buscar dados da conversa
      const { data: conversation, error: convError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('*')
        .eq('id', conversationId)
        .single();

      if (convError) {
        throw new Error(`Erro ao buscar conversa: ${convError.message}`);
      }

      // 2. Criar o negócio
      const negocioPayload = {
        title: negocioData.title,
        description: negocioData.description || conversation.last_message || '',
        value: negocioData.value || null,
        company_id: negocioData.company_id || conversation.client_id || null,
        hub_company_id: conversation.hub_company_id, // Adicionar hub_company_id
        funnel_id: negocioData.funnel_id || null,
        stage: negocioData.stage || null,
        priority: negocioData.priority || 'medium',
        estimated_close_date: negocioData.estimated_close_date || null,
        conversation_id: conversationId,
        client_name: conversation.client_name,
        client_phone: conversation.client_phone,
        client_email: conversation.client_email,
      };

      const { data: negocio, error: negocioError } = await supabase
        .from('mod_comercial_crm_negocios')
        .insert(negocioPayload)
        .select()
        .single();

      if (negocioError) {
        throw new Error(`Erro ao criar negócio: ${negocioError.message}`);
      }

      // 3. Atualizar a conversa para vincular ao negócio
      await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({
          negocio_id: negocio.id,
          moved_to_crm: true,
          moved_to_crm_at: new Date().toISOString(),
          status: 'direcionada_crm',
        })
        .eq('id', conversationId);

      return negocio;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      toast.success('Negócio criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar negócio:', error);
      toast.error(error instanceof Error ? error.message : 'Erro ao criar negócio');
    },
  });
};

