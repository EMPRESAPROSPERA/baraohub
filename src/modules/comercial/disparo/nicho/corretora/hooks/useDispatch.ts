/**
 * Hook para disparo de campanhas - Adaptado para hub_company_id
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useCallback, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/core/ui/hooks/useToast';
import { WhatsAppService } from '@/modules/comercial/atendimento/nicho/corretora/services/whatsappService';

export interface ProcessedLead {
  NOME?: string;
  TELEFONE?: string;
  PRODUTO?: string;
  STATUS?: string;
  RESPONSAVEL?: string;
  MOTIVO?: string;
  ESTADO?: string;
  CIDADE?: string;
  OBS?: string;
}

export const useDispatch = () => {
  const [dispatchChannel, setDispatchChannel] = useState<'whatsapp' | 'email' | 'both'>('whatsapp');
  const { toast } = useToast();

  const dispatchMutation = useMutation({
    mutationFn: async (params: {
      campaignId: string;
      webhookUrl: string;
      leads: ProcessedLead[];
      instanceName: string;
      apiUrl: string;
      apiKey: string;
    }) => {
      const results = [];
      
      for (const lead of params.leads) {
        if (lead.TELEFONE) {
          const message = `Olá ${lead.NOME || 'Cliente'}!`; // TODO: Usar template da campanha
          const success = await WhatsAppService.sendWhatsAppMessage(
            lead.TELEFONE,
            message,
            params.instanceName,
            params.apiUrl,
            params.apiKey
          );
          
          results.push({
            lead,
            success,
            error: success ? null : 'Erro ao enviar mensagem'
          });
        }
      }

      return {
        campaignId: params.campaignId,
        results,
        totalSent: results.filter(r => r.success).length,
        totalFailed: results.filter(r => !r.success).length
      };
    },
    onSuccess: (data, variables) => {
      toast({
        title: "Sucesso",
        description: `Mensagem enviada via ${dispatchChannel === 'both' ? 'WhatsApp e E-mail' : dispatchChannel} para ${data.totalSent} leads.`,
      });
    },
    onError: (error: unknown) => {
      toast({
        title: "Erro",
        description: `Falha ao enviar mensagens: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const dispatchCampaign = useCallback(async (params: {
    campaignId: string;
    webhookUrl: string;
    leads: ProcessedLead[];
    instanceName: string;
    apiUrl: string;
    apiKey: string;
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

