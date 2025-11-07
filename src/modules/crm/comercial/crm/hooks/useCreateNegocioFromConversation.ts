
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { NegociosService } from '../services/negociosService';

interface CreateNegocioData {
  title: string;
  description?: string;
  value?: number;
  company_id?: string;
  funnel_id: string;
  stage?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  estimated_close_date?: string;
}

export const useCreateNegocioFromConversation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      negocioData, 
      conversationId 
    }: { 
      negocioData: CreateNegocioData; 
      conversationId: string;
    }) => {
      // 1. Obter dados do usuário atual
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        throw new Error('Usuário não autenticado');
      }

      // 2. Criar negócio usando o NegociosService
      let negocio: any | null = null;
      try {
        const created = await NegociosService.create({
          title: negocioData.title,
          description: negocioData.description,
          value: negocioData.value || 0,
          company_id: negocioData.company_id,
          funnel_id: negocioData.funnel_id,
          stage: negocioData.stage || 'lead',
          priority: negocioData.priority || 'medium',
          estimated_close_date: negocioData.estimated_close_date,
          assigned_to: user.id,
          created_by: user.id,
        });
        negocio = created;
      } catch (serviceError) {
        console.warn('⚠️ Falha ao usar NegociosService.create, fazendo fallback para tabela negocios:', serviceError);
        const { data, error } = await supabase
          .from('mod_comercial_crm_negocios')
          .insert({
            title: negocioData.title,
            description: negocioData.description,
            value: negocioData.value || 0,
            company_id: negocioData.company_id,
            // Nova regra: ou company_id ou conversation_id (mutuamente exclusivos)
            conversation_id: negocioData.company_id ? null : (conversationId as any),
            funnel_id: negocioData.funnel_id,
            stage: negocioData.stage || 'lead',
            priority: negocioData.priority || 'medium',
            estimated_close_date: negocioData.estimated_close_date,
            created_by: user.id,
            assigned_to: user.id,
          })
          .select(`
            *,
            created_by_profile:profiles!negocios_created_by_profiles_fkey(id, first_name, last_name, email),
            assigned_to_profile:profiles!negocios_assigned_to_profiles_fkey(id, first_name, last_name, email),
            company:companies(id, name, email, phone),
            funnel:funnels!negocios_funnel_fkey(id, name, type)
          `)
          .single();
        if (error) throw error;
        negocio = data;
      }

      // 3. Atualizar a conversa para vincular ao negócio e mover para CRM
      const { error: conversationError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .update({
          negocio_id: negocio.id,
          funnel_name: negocio.funnel?.name || 'Sem funil',
          stage_name: negocio.stage,
          conversation_category: 'crm'
        })
        .eq('id', conversationId);

      if (conversationError) {
        console.error('Erro ao vincular conversa ao negócio:', conversationError);
        // Não falhar completamente, apenas log do erro
        toast.warning('Negócio criado, mas houve problema ao vincular à conversa');
      }

      // 4. Criar log de atividade
      try {
        await supabase
          .from('activity_log')
          .insert({
            deal_id: negocio.id,
            activity_type: 'negocio_created',
            title: 'Negócio criado a partir do atendimento',
            description: `Negócio "${negocio.title}" foi criado a partir da conversa de atendimento`,
            created_by: user.id,
            metadata: {
              conversation_id: conversationId,
              source: 'atendimento'
            }
          });
      } catch (logError) {
        console.error('Erro ao criar log de atividade:', logError);
        // Não falhar, apenas log
      }

      return negocio;
    },
    onSuccess: (negocio) => {
      toast.success('Negócio criado com sucesso! Continue o atendimento na aba CRM.');
      
      // Invalidar queries relevantes
      queryClient.invalidateQueries({ queryKey: ['negocios'] });
      queryClient.invalidateQueries({ queryKey: ['chat-conversations'] });
      queryClient.invalidateQueries({ queryKey: ['activity-log'] });
    },
    onError: (error: Error) => {
      console.error('Erro na criação do negócio:', error);
      
      // Tratamento específico de erros conhecidos
      if (error.message.includes('PGRST201')) {
        toast.error('Erro de configuração do sistema. Contate o administrador.');
      } else if (error.message.includes('foreign key')) {
        toast.error('Erro de dados relacionados. Verifique os dados informados.');
      } else if (error.message.includes('não autenticado')) {
        toast.error('Sessão expirada. Faça login novamente.');
      } else {
        toast.error(`Erro ao criar negócio: ${error.message}`);
      }
    },
  });
};
