
import { useCallback, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CampaignService } from '@/integrations/evolution/services/campaignService';
import { CampaignData } from "@/core/types";
import { useToast } from "@/core/ui/hooks/useToast";

export const useCampaignCreation = () => {
  const [createdCampaignId, setCreatedCampaignId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createCampaign = useMutation({
    mutationFn: async (campaignData: CampaignData) => {
      // Validar dados antes de criar
      const errors = await CampaignService.validateCampaignData(campaignData);
      if (errors.length > 0) {
        throw new Error(errors.join(', '));
      }

      const result = await CampaignService.createCampaign(campaignData);
      if (!result.success) {
        throw new Error(result.error || 'Erro ao criar campanha');
      }

      return result.data;
    },
    onSuccess: (data) => {
      setCreatedCampaignId(data.id);
      queryClient.invalidateQueries({ queryKey: ['mass-campaigns'] });
      toast({
        title: "✅ Campanha criada!",
        description: "Campanha criada com sucesso.",
      });
    },
    onError: (error: unknown) => {
      console.error('Erro ao criar campanha:', error);
      toast({
        title: "Erro ao criar campanha",
        description: error.message || "Erro desconhecido",
        variant: "destructive",
      });
    },
  });

  const resetCampaign = useCallback(() => {
    setCreatedCampaignId(null);
  }, []);

  return {
    createCampaign: createCampaign.mutateAsync,
    isCreating: createCampaign.isPending,
    createdCampaignId,
    resetCampaign
  };
};
