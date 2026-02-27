
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { CampaignCreative } from "../types/creative";

export { type CampaignCreative } from "../types/creative";

export const useCampaignCreatives = (campaignId: string) => {
  return useQuery({
    queryKey: ['campaign-creatives', campaignId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('campaign_creatives')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as CampaignCreative[];
    },
    enabled: !!campaignId,
  });
};

export const useCreateCampaignCreative = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (creative: Omit<CampaignCreative, 'id' | 'created_at' | 'updated_at'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Calcular próximo número do anúncio
      const { data: existingCreatives } = await supabase
        .from('campaign_creatives')
        .select('ad_number')
        .eq('campaign_id', creative.campaign_id)
        .order('ad_number', { ascending: false })
        .limit(1);

      const nextAdNumber = existingCreatives?.length ? existingCreatives[0].ad_number + 1 : 1;

      const { data, error } = await supabase
        .from('campaign_creatives')
        .insert([{
          ...creative,
          user_id: user.id,
          ad_number: nextAdNumber,
          workflow_status: 'planejamento',
          copy_status: 'rascunho',
          midia_status: 'rascunho',
          is_active: false,
          performance_data: {},
          meta_campaign_id: null,
          meta_adset_id: null,
          meta_creative_id: null,
          publication_status: 'nao_publicado',
          published_to_meta_at: null
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['campaign-creatives', data.campaign_id] });
      toast.success('Criativo criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar criativo:', error);
      toast.error('Erro ao criar criativo');
    },
  });
};

export const useUpdateCampaignCreative = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (update: Partial<CampaignCreative> & { id: string }) => {
      console.log('🔄 [HOOK MUTATION] Iniciando useUpdateCampaignCreative');
      console.log('🔄 [HOOK MUTATION] Update data received:', update);
      
      const { id, ...updateData } = update;
      
      console.log('🔄 [HOOK MUTATION] Creative ID:', id);
      console.log('🔄 [HOOK MUTATION] Update data to send:', updateData);
      
      // Verificar se o criativo existe antes de tentar atualizar
      const { data: existingCreative, error: fetchError } = await supabase
        .from('campaign_creatives')
        .select('id, workflow_status, campaign_id')
        .eq('id', id)
        .single();
      
      if (fetchError) {
        console.error('❌ [HOOK MUTATION] Erro ao buscar criativo:', fetchError);
        throw new Error(`Criativo não encontrado: ${fetchError.message}`);
      }
      
      console.log('🔄 [HOOK MUTATION] Criativo encontrado:', existingCreative);
      
      const { data, error } = await supabase
        .from('campaign_creatives')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      console.log('🔄 [HOOK MUTATION] Supabase response data:', data);
      console.log('🔄 [HOOK MUTATION] Supabase response error:', error);

      if (error) {
        console.error('❌ [HOOK MUTATION] Erro do Supabase:', error);
        console.error('❌ [HOOK MUTATION] Error code:', error.code);
        console.error('❌ [HOOK MUTATION] Error message:', error.message);
        console.error('❌ [HOOK MUTATION] Error details:', error.details);
        console.error('❌ [HOOK MUTATION] Error hint:', error.hint);
        
        // Verificar se é erro de constraint
        if (error.code === '23514') {
          console.error('❌ [HOOK MUTATION] Erro de constraint - valor não aceito');
          throw new Error(`Valor de status não aceito: ${updateData.workflow_status}`);
        }
        
        throw error;
      }
      
      console.log('✅ [HOOK MUTATION] Update bem-sucedido!');
      return data;
    },
    onSuccess: (data) => {
      console.log('✅ [HOOK MUTATION] onSuccess callback executado');
      console.log('✅ [HOOK MUTATION] Data returned:', data);
      
      queryClient.invalidateQueries({ queryKey: ['campaign-creatives', data.campaign_id] });
      queryClient.invalidateQueries({ queryKey: ['creative-logs', data.id] });
      
      console.log('✅ [HOOK MUTATION] Queries invalidated');
    },
    onError: (error) => {
      console.error('❌ [HOOK MUTATION] onError callback executado:', error);
      console.error('❌ [HOOK MUTATION] Error object:', error);
      
      toast.error(`Erro ao atualizar criativo: ${error.message}`);
    },
  });
};

export const useDeleteCampaignCreative = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (creativeId: string) => {
      const { error } = await supabase
        .from('campaign_creatives')
        .delete()
        .eq('id', creativeId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaign-creatives'] });
      toast.success('Criativo deletado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao deletar criativo:', error);
      toast.error('Erro ao deletar criativo');
    },
  });
};

export const useCreativeLogs = (creativeId: string) => {
  return useQuery({
    queryKey: ['creative-logs', creativeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('creative_logs')
        .select('*')
        .eq('creative_id', creativeId)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!creativeId,
  });
};

export const useLogCreativeAction = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      creativeId,
      action,
      fieldChanged,
      oldValue,
      newValue
    }: {
      creativeId: string;
      action: string;
      fieldChanged?: string;
      oldValue?: string;
      newValue?: string;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const { data, error } = await supabase
        .from('creative_logs')
        .insert([{
          creative_id: creativeId,
          user_id: user.id,
          action,
          field_changed: fieldChanged,
          old_value: oldValue,
          new_value: newValue
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['creative-logs', data.creative_id] });
    },
    onError: (error) => {
      console.error('Erro ao registrar log:', error);
    },
  });
};

export const useCreativeInsights = (creativeId: string, dateRange: { start: string; end: string }) => {
  return useQuery({
    queryKey: ['creative-insights', creativeId, dateRange],
    queryFn: async () => {
      // Mock data para insights - em produção viria da API do Meta
      const mockInsights = [
        {
          date: dateRange.start,
          impressions: 12543,
          clicks: 876,
          cost: 762.54,
          leads: 23
        },
        {
          date: dateRange.end,
          impressions: 15432,
          clicks: 1234,
          cost: 1075.32,
          leads: 34
        }
      ];
      
      return mockInsights;
    },
    enabled: !!creativeId,
  });
};

export const useCreativeSyncLogs = (creativeId: string) => {
  return useQuery({
    queryKey: ['creative-sync-logs', creativeId],
    queryFn: async () => {
      // Mock data para logs de sincronização
      const mockSyncLogs = [
        {
          id: '1',
          status: 'success',
          sync_type: 'meta_performance',
          metrics_synced: 5,
          sync_duration_ms: 1234,
          created_at: new Date().toISOString(),
          error_message: null
        }
      ];
      
      return mockSyncLogs;
    },
    enabled: !!creativeId,
  });
};

export const useSyncCreativeFromMeta = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (creativeId: string) => {
      // Mock sync do Meta - em produção faria chamada real
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creative-insights'] });
      queryClient.invalidateQueries({ queryKey: ['creative-sync-logs'] });
      toast.success('Sincronização com Meta concluída!');
    },
    onError: (error) => {
      console.error('Erro ao sincronizar com Meta:', error);
      toast.error('Erro ao sincronizar com Meta');
    },
  });
};
