
export {
  useMarketingCampaigns as useCampaigns,
  useCreateMarketingCampaign as useCreateCampaign,
  useCampaignInsights as useAdInsights,
  useCampaignAnalytics,
  useSyncCampaignData,
  type MarketingCampaign,
  type CampaignInsight as AdInsight,
  type CampaignFilters
} from './useMarketingCampaignsOptimized';

// Add the missing hooks that CampaignManager expects
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/core/ui/hooks/useToast";
import { MarketingCampaign } from './useMarketingCampaignsOptimized';

export const useUpdateCampaign = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (campaignUpdate: Partial<MarketingCampaign> & { id: string }) => {
      const { data, error } = await supabase
        .schema('mod_marketing')
        .from('campaigns')
        .update(campaignUpdate)
        .eq('id', campaignUpdate.id)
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
        .schema('mod_marketing')
        .from('campaigns')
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
