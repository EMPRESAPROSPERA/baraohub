import { useCallback } from 'react';
import { useConvertLeadsToNegocios } from './useImportedLeadsToNegocios';

/**
 * Hook para conversão de leads em negócios no Kanban
 * Wrapper sobre useConvertLeadsToNegocios para uso no KanbanHeader
 */
export function useLeadConversion(funnelId: string | null) {
  const convertLeadsMutation = useConvertLeadsToNegocios();

  const handleBulkConvertLeads = useCallback(
    async (leadIds: string[]) => {
      if (!funnelId) {
        throw new Error('Nenhum funil selecionado');
      }

      if (!leadIds || leadIds.length === 0) {
        throw new Error('Nenhum lead selecionado para conversão');
      }

      return await convertLeadsMutation.mutateAsync({
        leadIds,
        funnelId,
        targetStage: 'lead', // Stage padrão para novos negócios
      });
    },
    [funnelId, convertLeadsMutation]
  );

  return {
    handleBulkConvertLeads,
    isConverting: convertLeadsMutation.isPending,
  };
}
