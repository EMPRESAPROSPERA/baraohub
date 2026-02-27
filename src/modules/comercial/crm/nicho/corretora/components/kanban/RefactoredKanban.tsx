/**
 * Kanban refatorado principal do CRM
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useEffect, useState } from 'react';
import { DropResult } from '@hello-pangea/dnd';
import { useFunnelStages, useReorderFunnelStages } from '../../hooks/useFunnelStages';
import { useCRMKanban } from '../../hooks/useCRMKanban';
import { KanbanContainer } from './KanbanContainer';
import { KanbanHeader } from './KanbanHeader';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from "@/core/ui/hooks/useToast";
import { Negocio } from '../../services/negociosService';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';

interface RefactoredKanbanProps {
  selectedFunnelId: string;
  onNegocioClick: (negocio: Negocio) => void;
  onCreateNegocio: (stageId: string) => void;
  onFunnelChange: (funnelId: string) => void;
}

export const RefactoredKanban = ({
  selectedFunnelId,
  onNegocioClick,
  onCreateNegocio,
  onFunnelChange
}: RefactoredKanbanProps) => {
  const [isColumnEditMode, setIsColumnEditMode] = useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const reorderFunnelStages = useReorderFunnelStages();
  const { data: stages } = useFunnelStages(selectedFunnelId);

  // Usar o hook customizado que centraliza toda a lógica
  const {
    isCreateNegocioOpen,
    isNegocioDetailsOpen,
    isBulkDeleteOpen: isBulkDeleteOpenFromHook,
    selectedNegocio,
    isDragging,
    isSelectionMode,
    totalSelected,
    funnels,
    mappedStages,
    updateNegocio,
    deleteNegocio,
    bulkDeleteNegocios,
    toggleDealSelection,
    selectAllInColumn,
    deselectAllInColumn,
    getSelectedInColumn,
    getColumnSelectionCount,
    isDealSelected,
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
  } = useCRMKanban(selectedFunnelId);

  // Invalidar cache quando trocar de funil
  useEffect(() => {
    if (selectedFunnelId) {
      queryClient.invalidateQueries({ queryKey: ['funnel-stages', selectedFunnelId] });
    }
  }, [selectedFunnelId, queryClient]);

  const handleDragStart = (start: unknown) => {
    startDrag(start.draggableId);
  };

  const handleDragEnd = async (result: DropResult) => {
    endDrag();
    
    if (!result.destination) return;

    const { source, destination, draggableId, type } = result;

    if (type === 'STAGE') {
      if (!stages) return;
      
      const newStages = Array.from(stages);
      const [reorderedStage] = newStages.splice(source.index, 1);
      newStages.splice(destination.index, 0, reorderedStage);

      const stageOrders: Record<string, number> = {};
      newStages.forEach((stage, index) => {
        stageOrders[stage.id] = index;
      });

      try {
        await reorderFunnelStages.mutateAsync({
          funnel_id: selectedFunnelId,
          stageOrders
        });
      } catch (error) {
        console.error('Erro ao reordenar etapas:', error);
      }
    } else {
      const destinationStage = stages?.find(stage => stage.id === destination.droppableId);
      if (!destinationStage) return;

      const newStage = destinationStage.name;

      try {
        await updateNegocio.mutateAsync({
          id: draggableId,
          stage: newStage
        });
      } catch (error) {
        console.error('Erro ao mover negócio:', error);
      }
    }
  };

  const handleBulkDelete = () => {
    const allSelectedNegocios: string[] = [];
    
    mappedStages.forEach(stage => {
      const selectedInColumn = getSelectedInColumn(stage.id, stage.negocios || []);
      allSelectedNegocios.push(...selectedInColumn);
    });

    if (allSelectedNegocios.length > 0) {
      openBulkDelete();
    }
  };

  const confirmBulkDelete = async () => {
    const allSelectedNegocios: string[] = [];
    
    mappedStages.forEach(stage => {
      const selectedInColumn = getSelectedInColumn(stage.id, stage.negocios || []);
      allSelectedNegocios.push(...selectedInColumn);
    });

    if (allSelectedNegocios.length > 0) {
      await bulkDeleteNegocios.mutateAsync(allSelectedNegocios);
      exitSelectionMode();
    }
    closeBulkDelete();
  };

  const handleImportComplete = () => {
    queryClient.invalidateQueries({ queryKey: ['negocios'] });
    queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages'] });
  };

  const handleCreateNegocioSuccess = () => {
    closeCreateNegocio();
    queryClient.invalidateQueries({ queryKey: ['negocios', selectedFunnelId] });
    queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages', selectedFunnelId] });
  };

  const handleDeleteNegocio = async (negocioId: string) => {
    try {
      await deleteNegocio.mutateAsync(negocioId);
      queryClient.invalidateQueries({ queryKey: ['negocios', selectedFunnelId] });
      queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages', selectedFunnelId] });
    } catch (error) {
      console.error('❌ Erro ao deletar negócio:', error);
    }
  };

  const handleViewClientDetails = (negocio: Negocio) => {
    onNegocioClick(negocio);
    openNegocioDetails(negocio);
  };

  const handleEditNegocio = (negocio: Negocio) => {
    onNegocioClick(negocio);
  };

  const handleSelectAll = (stageId: string, negocios: Negocio[]) => {
    const dealIds = negocios.map(n => n.id);
    selectAllInColumn(dealIds);
  };

  const handleDeselectAll = (stageId: string) => {
    const stage = mappedStages.find(s => s.id === stageId);
    if (stage?.negocios) {
      const dealIds = stage.negocios.map(n => n.id);
      deselectAllInColumn(dealIds);
    }
  };

  if (!selectedFunnelId || !stages) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-[--color-muted-foreground]">Selecione um funil para visualizar o kanban</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="flex flex-col h-full w-full overflow-hidden">
        {/* Header fixo */}
        <div className="flex-shrink-0 mb-2">
          <KanbanHeader
            selectedFunnelId={selectedFunnelId}
            funnels={funnels || []}
            isSelectionMode={isSelectionMode}
            totalSelected={totalSelected}
            onFunnelChange={onFunnelChange}
            onToggleSelectionMode={enterSelectionMode}
            onBulkDelete={handleBulkDelete}
            onCancelSelection={exitSelectionMode}
            onCreateNegocio={openCreateNegocio}
            onImportComplete={handleImportComplete}
            onToggleColumnEditMode={() => setIsColumnEditMode(!isColumnEditMode)}
            isColumnEditMode={isColumnEditMode}
          />
        </div>

        {/* Container do Kanban com scroll */}
        <div className="flex-1 min-h-0 w-full">
          <KanbanContainer
            mappedStages={mappedStages}
            isSelectionMode={isSelectionMode}
            isDragging={isDragging}
            selectedFunnelId={selectedFunnelId}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onSelectAll={handleSelectAll}
            onDeselectAll={handleDeselectAll}
            onToggleSelection={toggleDealSelection}
            onViewDetails={handleViewClientDetails}
            onEditNegocio={handleEditNegocio}
            onDeleteNegocio={handleDeleteNegocio}
            onCreateNegocio={onCreateNegocio}
            getColumnSelectionCount={getColumnSelectionCount}
            isNegocioSelected={isDealSelected}
            isColumnEditMode={isColumnEditMode}
          />
        </div>
      </div>

      {/* Modal de criação de negócio */}
      <Dialog open={isCreateNegocioOpen} onOpenChange={closeCreateNegocio}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Negócio</DialogTitle>
          </DialogHeader>
          <div className="p-4">
            <p className="text-[--color-muted-foreground]">Formulário de criação de negócio será implementado aqui</p>
            <Button onClick={handleCreateNegocioSuccess} className="mt-4">
              Criar (Placeholder)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de exclusão em lote */}
      <Dialog open={isBulkDeleteOpenFromHook} onOpenChange={closeBulkDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
          </DialogHeader>
          <div className="p-4">
            <p className="text-[--color-foreground]">
              Tem certeza que deseja excluir {totalSelected} negócio{totalSelected > 1 ? 's' : ''}?
            </p>
            <div className="flex gap-2 mt-4">
              <Button variant="destructive" onClick={confirmBulkDelete} disabled={bulkDeleteNegocios.isPending}>
                {bulkDeleteNegocios.isPending ? 'Excluindo...' : 'Excluir'}
              </Button>
              <Button variant="outline" onClick={closeBulkDelete}>
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

