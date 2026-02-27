/**
 * Hook para campanhas de marketing - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface MarketingCampaign {
  id: string;
  name: string;
  description?: string;
  status: 'active' | 'paused' | 'archived';
  budget?: number;
  start_date?: string;
  end_date?: string;
  platform: 'meta' | 'google' | 'both';
  hub_company_id?: string;
  created_at?: string;
  updated_at?: string;
}

export const useCampaigns = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useQuery({
    queryKey: ['marketing-campaigns', companyId],
    queryFn: async () => {
      if (!companyId) throw new Error('Empresa não identificada');

      const query = supabase
        .from('marketing_campaigns')
        .select('*')
        .eq('hub_company_id', companyId)
        .order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as MarketingCampaign[];
    },
    enabled: !!companyId,
  });
};

export const useCreateCampaign = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;

  return useMutation({
    mutationFn: async (campaign: Omit<MarketingCampaign, 'id' | 'created_at' | 'updated_at'>) => {
      if (!companyId) throw new Error('Empresa não identificada');

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      const campaignData = {
        ...campaign,
        hub_company_id: companyId,
        status: campaign.status || 'active'
      };

      const { data, error } = await supabase
        .from('marketing_campaigns')
        .insert(campaignData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      toast({
        title: "Campanha criada com sucesso!",
        description: "A campanha foi criada e está pronta para uso.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao criar campanha",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useUpdateCampaign = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (campaignUpdate: Partial<MarketingCampaign> & { id: string }) => {
      const { id, ...updates } = campaignUpdate;
      const { data, error } = await supabase
        .from('marketing_campaigns')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      toast({
        title: "Campanha atualizada com sucesso!",
        description: "As alterações foram salvas.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao atualizar campanha",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useDeleteCampaign = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (campaignId: string) => {
      const { error } = await supabase
        .from('marketing_campaigns')
        .delete()
        .eq('id', campaignId);

      if (error) throw error;
      return campaignId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketing-campaigns'] });
      toast({
        title: "Campanha excluída com sucesso!",
        description: "A campanha foi removida do sistema.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erro ao excluir campanha",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

