/**
 * Hook principal para gerenciar o Kanban do CRM
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useState } from 'react';
import { useNegociosList } from './useNegociosList';
import { useNegocioMutations } from './useNegocioMutations';
import { useAvailableFunnels } from './useAvailableFunnels';
import { useFunnelStages } from './useFunnelStages';
import { mapNegociosToStages } from './useNegocioStageMapping';
import { useDealSelection } from './useDealSelection';
import { Negocio } from '../services/negociosService';

export const useCRMKanban = (selectedFunnelId: string) => {
  const [isCreateNegocioOpen, setIsCreateNegocioOpen] = useState(false);
  const [isNegocioDetailsOpen, setIsNegocioDetailsOpen] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [selectedNegocio, setSelectedNegocio] = useState<Negocio | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedNegocioId, setDraggedNegocioId] = useState<string | null>(null);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // Data hooks
  const { data: funnels } = useAvailableFunnels();
  const { data: stages } = useFunnelStages(selectedFunnelId);
  const { negocios, isLoading: negociosLoading, error: negociosError } = useNegociosList(selectedFunnelId);

  // Debug logs
  console.log('🔍 useCRMKanban: Dados recebidos:', {
    selectedFunnelId,
    negociosCount: negocios?.length || 0,
    negociosLoading,
    negociosError: negociosError?.message,
    stagesCount: stages?.length || 0
  });

  // Mutation hooks
  const {
    updateNegocio,
    deleteNegocio,
    bulkDeleteNegocios
  } = useNegocioMutations();

  // Selection hooks
  const {
    toggleDealSelection,
    selectAllInColumn,
    deselectAllInColumn,
    getSelectedInColumn,
    getColumnSelectionCount,
    clearAllSelections,
    isDealSelected
  } = useDealSelection();

  // Computed values
  const mappedStages = mapNegociosToStages(negocios || [], stages || [], selectedFunnelId);
  const totalSelected = mappedStages.reduce((sum, stage) => 
    sum + getColumnSelectionCount(stage.id), 0
  );

  // Debug logs para mapeamento
  console.log('🔍 useCRMKanban: Mapeamento de estágios:', {
    negociosInput: negocios?.length || 0,
    stagesInput: stages?.length || 0,
    mappedStagesCount: mappedStages.length,
    mappedStages: mappedStages.map(s => ({
      id: s.id,
      name: s.name,
      negociosCount: s.negocios?.length || 0
    }))
  });

  // Modal handlers
  const openCreateNegocio = () => setIsCreateNegocioOpen(true);
  const closeCreateNegocio = () => setIsCreateNegocioOpen(false);

  const openNegocioDetails = (negocio: Negocio) => {
    setSelectedNegocio(negocio);
    setIsNegocioDetailsOpen(true);
  };

  const closeNegocioDetails = () => {
    setIsNegocioDetailsOpen(false);
    setSelectedNegocio(null);
  };

  const openBulkDelete = () => setIsBulkDeleteOpen(true);
  const closeBulkDelete = () => setIsBulkDeleteOpen(false);

  // Selection handlers
  const enterSelectionMode = () => setIsSelectionMode(true);
  const exitSelectionMode = () => {
    clearAllSelections();
    setIsSelectionMode(false);
  };

  // Drag handlers
  const startDrag = (draggedId: string) => {
    setIsDragging(true);
    setDraggedNegocioId(draggedId);
  };

  const endDrag = () => {
    setIsDragging(false);
    setDraggedNegocioId(null);
  };

  return {
    // State
    isCreateNegocioOpen,
    isNegocioDetailsOpen,
    isBulkDeleteOpen,
    selectedNegocio,
    isDragging,
    draggedNegocioId,
    isSelectionMode,
    totalSelected,

    // Data
    funnels: funnels || [],
    stages: stages || [],
    negocios,
    mappedStages,

    // Mutations
    updateNegocio,
    deleteNegocio,
    bulkDeleteNegocios,

    // Selection
    toggleDealSelection,
    selectAllInColumn,
    deselectAllInColumn,
    getSelectedInColumn,
    getColumnSelectionCount,
    isDealSelected,

    // Handlers
    openCreateNegocio,
    closeCreateNegocio,
    openNegocioDetails,
    closeNegocioDetails,
    openBulkDelete,
    closeBulkDelete,
    enterSelectionMode,
    exitSelectionMode,
    startDrag,
    endDrag,
  };
};

