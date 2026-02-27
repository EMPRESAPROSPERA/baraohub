/**
 * Hook para gerenciar seleção de negócios em colunas do Kanban
 * Replicado do mp-consorcio
 */

import { useCallback, useState } from 'react';

export const useDealSelection = () => {
  const [selectedDeals, setSelectedDeals] = useState<Set<string>>(new Set());

  const toggleDealSelection = useCallback((dealId: string) => {
    setSelectedDeals(prev => {
      const newSet = new Set(prev);
      if (newSet.has(dealId)) {
        newSet.delete(dealId);
      } else {
        newSet.add(dealId);
      }
      return newSet;
    });
  }, []);

  const selectAllInColumn = useCallback((dealIds: string[]) => {
    setSelectedDeals(prev => {
      const newSet = new Set(prev);
      dealIds.forEach(id => newSet.add(id));
      return newSet;
    });
  }, []);

  const deselectAllInColumn = useCallback((dealIds: string[]) => {
    setSelectedDeals(prev => {
      const newSet = new Set(prev);
      dealIds.forEach(id => newSet.delete(id));
      return newSet;
    });
  }, []);

  const getSelectedInColumn = useCallback((columnId: string, deals: unknown[]) => {
    return deals.filter(deal => selectedDeals.has(deal.id)).map(deal => deal.id);
  }, [selectedDeals]);

  const getColumnSelectionCount = useCallback((columnId: string) => {
    // Contar quantos negócios estão selecionados nesta coluna
    // Por simplicidade, retornamos o total de selecionados (pode ser melhorado)
    return selectedDeals.size;
  }, [selectedDeals]);

  const clearAllSelections = useCallback(() => {
    setSelectedDeals(new Set());
  }, []);

  const isDealSelected = useCallback((dealId: string) => {
    return selectedDeals.has(dealId);
  }, [selectedDeals]);

  return {
    selectedDeals,
    toggleDealSelection,
    selectAllInColumn,
    deselectAllInColumn,
    getSelectedInColumn,
    getColumnSelectionCount,
    clearAllSelections,
    isDealSelected,
  };
};

