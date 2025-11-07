
import { useState, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { DispatchService } from '@/integrations/evolution';
import { ProcessedLead } from '../types';
import { useToast } from "@/core/ui/hooks/useToast";

export const useDispatch = () => {
  const [dispatchChannel, setDispatchChannel] = useState<'whatsapp' | 'email' | 'both'>('whatsapp');
  const { toast } = useToast();

  const dispatchMutation = useMutation({
    mutationFn: async (params: {
      campaignId: string;
      webhookUrl: string;
      leads: ProcessedLead[];
    }) => {
      const result = await DispatchService.dispatchCampaign({
        ...params,
        channel: dispatchChannel
      });

      if (!result.success) {
        throw new Error(result.error || 'Erro no disparo');
      }

      return result.data;
    },
    onSuccess: (data, variables) => {
      // Salvar histórico
      DispatchService.saveDispatchHistory({
        campaign_id: variables.campaignId,
        leads_count: variables.leads.length,
        webhook_url: variables.webhookUrl,
        payload: {
          channel: dispatchChannel,
          dispatch_results: data
        },
        status: 'sent'
      });

      toast({
        title: "🚀 Disparo realizado!",
        description: `Mensagem enviada via ${dispatchChannel === 'both' ? 'WhatsApp e E-mail' : dispatchChannel} para ${variables.leads.length} leads.`,
      });
    },
    onError: (error: any, variables) => {
      // Salvar histórico de erro
      DispatchService.saveDispatchHistory({
        campaign_id: variables.campaignId,
        leads_count: variables.leads.length,
        webhook_url: variables.webhookUrl,
        payload: { error: error.message, channel: dispatchChannel },
        status: 'failed',
        error_message: error.message
      });

      toast({
        title: "❌ Erro no disparo",
        description: `Falha ao enviar mensagens: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const dispatchCampaign = useCallback(async (params: {
    campaignId: string;
    webhookUrl: string;
    leads: ProcessedLead[];
  }) => {
    return dispatchMutation.mutateAsync(params);
  }, [dispatchMutation]);

  return {
    dispatchCampaign,
    isDispatching: dispatchMutation.isPending,
    dispatchChannel,
    setDispatchChannel
  };
};
