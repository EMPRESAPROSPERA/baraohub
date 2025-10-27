
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { logWithTimestamp } from '../utils/objectUtils';

export interface CampaignDispatchHistory {
  id: string;
  campaign_id: string;
  user_id: string;
  dispatched_at: string;
  leads_count: number;
  webhook_url: string;
  payload: any;
  status: 'sent' | 'delivered' | 'failed' | 'pending';
  error_message?: string;
  created_at: string;
}

export const useCampaignHistory = (campaignId?: string) => {
  return useQuery({
    queryKey: ['campaign-history', campaignId],
    queryFn: async () => {
      logWithTimestamp('useCampaignHistory', 'Buscando histórico de disparos');
      
      let query = supabase
        .from('mod_comercial_disparo_campaign_dispatches_history')
        .select('*')
        .order('dispatched_at', { ascending: false });

      if (campaignId) {
        query = query.eq('campaign_id', campaignId);
      }

      const { data, error } = await query;

      if (error) {
        logWithTimestamp('useCampaignHistory', 'Erro ao buscar histórico', error);
        throw error;
      }
      
      logWithTimestamp('useCampaignHistory', `Histórico encontrado: ${data?.length || 0}`);
      return data as CampaignDispatchHistory[];
    },
    retry: 2,
    retryDelay: 1000,
  });
};

export const useCreateDispatchHistory = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (dispatch: Omit<CampaignDispatchHistory, 'id' | 'user_id' | 'created_at'>) => {
      logWithTimestamp('useCreateDispatchHistory', 'Criando registro de disparo');
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const dispatchWithUser = { ...dispatch, user_id: user.id };

      const { data, error } = await supabase
        .from('mod_comercial_disparo_campaign_dispatches_history')
        .insert([dispatchWithUser])
        .select()
        .single();

      if (error) {
        logWithTimestamp('useCreateDispatchHistory', 'Erro ao inserir histórico', error);
        throw error;
      }

      logWithTimestamp('useCreateDispatchHistory', 'Histórico criado com sucesso');
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign-history'] });
      toast({
        title: "Disparo registrado",
        description: "Histórico de disparo salvo com sucesso.",
      });
    },
    onError: (error: any) => {
      logWithTimestamp('useCreateDispatchHistory', 'Erro na criação do histórico', error);
      toast({
        title: "Erro ao salvar histórico",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });
};
