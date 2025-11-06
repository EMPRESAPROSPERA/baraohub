import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { toast } from 'sonner';

interface AssignLeadParams {
  leadId: string;
  userId?: string;
  userName?: string;
}

interface AssignLeadToUserResponse {
  success: boolean;
  details?: {
    conversation_updated?: boolean;
    conversation_id?: string;
  };
}

export const useLeadAssignment = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const assignLead = useMutation({
    mutationFn: async ({ leadId, userId, userName }: AssignLeadParams) => {
      const targetUserId = userId || user?.id;
      const targetUserName = userName || user?.user_metadata?.full_name || 'Vendedor';

      if (!targetUserId) {
        throw new Error('Usuário não identificado');
      }

      const { data, error } = await supabase.rpc('assign_lead_to_user', {
        p_lead_id: leadId,
        p_user_id: targetUserId,
        p_user_name: targetUserName
      });

      if (error) {
        throw new Error(error.message);
      }

      return data as unknown as AssignLeadToUserResponse;
    },
    onSuccess: (data, variables) => {
      toast.success('Lead assumido com sucesso!');
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['imported-leads'] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      
      if (data.details?.conversation_id) {
        queryClient.invalidateQueries({ 
          queryKey: ['conversation-messages', data.details.conversation_id] 
        });
      }
    },
    onError: (error: Error) => {
      toast.error(`Erro ao assumir lead: ${error.message}`);
    }
  });

  const assignLeadToSelf = async (leadId: string) => {
    return assignLead.mutateAsync({ leadId });
  };

  const assignLeadToUser = async (leadId: string, userId: string, userName?: string) => {
    return assignLead.mutateAsync({ leadId, userId, userName });
  };

  return {
    assignLeadToSelf,
    assignLeadToUser,
    isAssigning: assignLead.isPending,
    assignError: assignLead.error
  };
};

// Hook para verificar leads disponíveis para atribuição
export const useAvailableLeads = () => {
  const queryClient = useQueryClient();

  const getAvailableLeadsCount = async (): Promise<number> => {
    const { count, error } = await supabase
      .from('mod_comercial_vendas_imported_leads')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'aberto')
      .is('assigned_to', null);

    if (error) {
      console.error('Erro ao buscar leads disponíveis:', error);
      return 0;
    }

    return count || 0;
  };

  return {
    getAvailableLeadsCount,
    refreshLeads: () => queryClient.invalidateQueries({ queryKey: ['imported-leads'] })
  };
};