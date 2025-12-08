/**
 * Hook para criativos de campanha - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { CampaignCreative } from '../types/creative';

export { type CampaignCreative } from '../types/creative';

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
      return (data || []) as CampaignCreative[];
    },
    enabled: !!campaignId,
  });
};

export const useCreateCampaignCreative = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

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
      toast({
        title: "Sucesso",
        description: "Criativo criado com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao criar criativo:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar criativo",
        variant: "destructive",
      });
    },
  });
};

export const useUpdateCampaignCreative = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (update: Partial<CampaignCreative> & { id: string }) => {
      const { id, ...updateData } = update;
      
      const { data, error } = await supabase
        .from('campaign_creatives')
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['campaign-creatives', data.campaign_id] });
      toast({
        title: "Sucesso",
        description: "Criativo atualizado com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao atualizar criativo:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar criativo",
        variant: "destructive",
      });
    },
  });
};

export const useDeleteCampaignCreative = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, campaignId }: { id: string; campaignId: string }) => {
      const { error } = await supabase
        .from('campaign_creatives')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { id, campaignId };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['campaign-creatives', variables.campaignId] });
      toast({
        title: "Sucesso",
        description: "Criativo excluído com sucesso!",
      });
    },
    onError: (error) => {
      console.error('Erro ao excluir criativo:', error);
      toast({
        title: "Erro",
        description: "Erro ao excluir criativo",
        variant: "destructive",
      });
    },
  });
};

