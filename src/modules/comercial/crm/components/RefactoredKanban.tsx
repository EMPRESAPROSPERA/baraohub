
import React, { useEffect, useState } from 'react';
import { DropResult } from '@hello-pangea/dnd';
import { useFunnelStages, useReorderFunnelStages } from '@/modules/comercial/crm/hooks/useFunnelStages';
import { useCRMKanban } from '@/features/crm/hooks/useCRMKanban';
import { KanbanContainer } from '@/features/crm/components/KanbanContainer';
import { CRMModals } from '@/features/crm/components/CRMModals';
import { KanbanHeader } from './kanban/KanbanHeader';
import { CreateComercialClientModal } from '@/modules/comercial/crm/components/comercial/CreateComercialClientModal';
import { UnifiedClientDetailsModal } from '@/shared/components/UnifiedClientDetailsModal';
import { PropostaClienteData } from '@/types/PropostaClienteData';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useCreateConversationFromNegocio } from '@/modules/comercial/crm/hooks/useCRMIntegration';
import { Negocio } from '@/types';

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
  const [isUnifiedModalOpen, setIsUnifiedModalOpen] = useState(false);
  const [unifiedModalData, setUnifiedModalData] = useState<any>(null);
  const [unifiedModalMode, setUnifiedModalMode] = useState<'view' | 'edit'>('view');
  const [isCreateClientModalOpen, setIsCreateClientModalOpen] = useState(false);
  const [isColumnEditMode, setIsColumnEditMode] = useState(false);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const reorderFunnelStages = useReorderFunnelStages();
  const { data: stages } = useFunnelStages(selectedFunnelId);
  const createConversation = useCreateConversationFromNegocio();

  // Usar o hook customizado que centraliza toda a lógica
  const {
    // State
    isCreateNegocioOpen,
    isNegocioDetailsOpen,
    isBulkDeleteOpen,
    selectedNegocio,
    isDragging,
    isSelectionMode,
    totalSelected,

    // Data
    funnels,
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
  } = useCRMKanban(selectedFunnelId);



  // Listener para novas propostas via realtime
  useEffect(() => {
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'dados_proposta_cliente'
        },
        (payload) => {
          toast({
            title: "Nova Proposta Criada",
            description: `Proposta para ${payload.new.nome || payload.new.razao_social} foi criada com sucesso!`,
          });
          // Invalida as queries para atualizar as listas
          queryClient.invalidateQueries({ queryKey: ['propostas-cliente'] });
          queryClient.invalidateQueries({ queryKey: ['negocios'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, toast]);

  // Invalidar cache quando trocar de funil
  useEffect(() => {
    if (selectedFunnelId) {
      queryClient.invalidateQueries({ queryKey: ['funnel-stages', selectedFunnelId] });
    }
  }, [selectedFunnelId, queryClient]);

  const handleDragStart = (start: any) => {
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
          funnelId: selectedFunnelId,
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
      const selectedInColumn = getSelectedInColumn(stage.id);
      allSelectedNegocios.push(...selectedInColumn);
    });

    if (allSelectedNegocios.length > 0) {
      openBulkDelete();
    }
  };

  const confirmBulkDelete = async () => {
    const allSelectedNegocios: string[] = [];
    
    mappedStages.forEach(stage => {
      const selectedInColumn = getSelectedInColumn(stage.id);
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
      
      // Invalidação adicional para garantir atualização imediata
      queryClient.invalidateQueries({ queryKey: ['negocios', selectedFunnelId] });
      queryClient.invalidateQueries({ queryKey: ['funnel-with-negocios-stages', selectedFunnelId] });
    } catch (error) {
      console.error('❌ Erro ao deletar negócio:', error);
    }
  };

  const handleCreateNegocioFromClient = (stageId: string, stageName: string) => {
    setIsCreateClientModalOpen(true);
  };

  const handleCreateProposta = (stageId: string, stageName: string) => {
    setIsCreateClientModalOpen(true);
  };

  const handleClientCreated = (clientData: any) => {
    queryClient.invalidateQueries({ queryKey: ['negocios', selectedFunnelId] });
    toast({
      title: "Sucesso",
      description: "Cliente criado com sucesso!",
    });
  };

  const handleEditNegocio = (negocio: Negocio) => {
    // Abrir modal unificado em modo de edição
    handleOpenUnifiedModal(negocio, 'edit');
  };



  // Handlers unificados para o modal
  const handleOpenUnifiedModal = (data: any, mode: 'view' | 'edit' = 'view') => {
    setUnifiedModalData(data);
    setUnifiedModalMode(mode);
    setIsUnifiedModalOpen(true);
  };

  const handleCloseUnifiedModal = () => {
    setIsUnifiedModalOpen(false);
    setUnifiedModalData(null);
    setUnifiedModalMode('view');
  };

  const handleStartConversation = (data: any) => {
    createConversation.mutate({
      negocioId: data.id,
      negocioTitle: data.nome || data.razao_social || data.title || 'Cliente',
      funnelName: 'VENDAS ADM',
      stageName: 'Lead',
      clientName: data.nome || data.razao_social || data.title || 'Cliente',
      clientPhone: data.cel || data.tel_fixo || data.company?.phone || '(00) 00000-0000',
      clientEmail: data.email || data.email_empresa || data.company?.email
    });
    handleCloseUnifiedModal();
  };

  const handleEditFromModal = (data: any) => {
    handleOpenUnifiedModal(data, 'edit');
  };

  const handleDeleteFromModal = (id: string) => {
    handleDeleteNegocio(id);
    handleCloseUnifiedModal();
  };

  const handleViewClientDetails = async (negocio: Negocio) => {
    // Se for do funil VENDAS ADM, buscar dados completos da tabela dados_proposta_cliente
    if (selectedFunnelId === '4086e01a-3316-414e-8cf7-491695e8fa9f') {
      try {
        const { data, error } = await supabase
          .from('dados_proposta_cliente')
          .select('*')
          .eq('id', negocio.id)
          .single();
        
        if (error) {
          console.error('Erro ao buscar dados da proposta:', error);
          // Fallback para dados básicos do negócio
          handleOpenUnifiedModal(negocio, 'view');
        } else {
          handleOpenUnifiedModal(data as PropostaClienteData, 'view');
        }
      } catch (error) {
        console.error('Erro ao buscar dados completos:', error);
        // Fallback para dados básicos do negócio
        handleOpenUnifiedModal(negocio, 'view');
      }
    } else {
      // Para outros funis, usar dados básicos do negócio
      handleOpenUnifiedModal(negocio, 'view');
    }
  };

  if (!selectedFunnelId || !stages) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Selecione um funil para visualizar o kanban</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col h-full w-full overflow-hidden">
        {/* Header fixo */}
        <div className="flex-shrink-0 mb-4">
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
        <div className="flex-1 min-h-0 w-full overflow-hidden">
          <KanbanContainer
            mappedStages={mappedStages}
            isSelectionMode={isSelectionMode}
            isDragging={isDragging}
            selectedFunnelId={selectedFunnelId}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onSelectAll={selectAllInColumn}
            onDeselectAll={deselectAllInColumn}
            onToggleSelection={toggleDealSelection}
            onViewDetails={handleViewClientDetails}
            onEditNegocio={handleEditNegocio}
            onDeleteNegocio={handleDeleteNegocio}
            onCreateNegocio={handleCreateNegocioFromClient}
            getColumnSelectionCount={getColumnSelectionCount}
            isNegocioSelected={isDealSelected}
            isColumnEditMode={isColumnEditMode}
          />
        </div>
      </div>

      <CRMModals
        selectedFunnelId={selectedFunnelId}
        isCreateNegocioOpen={isCreateNegocioOpen}
        onCloseCreateNegocio={closeCreateNegocio}
        onCreateNegocioSuccess={handleCreateNegocioSuccess}
        isBulkDeleteOpen={isBulkDeleteOpen}
        onCloseBulkDelete={closeBulkDelete}
        onConfirmBulkDelete={confirmBulkDelete}
        selectedCount={totalSelected}
        isBulkDeleteLoading={bulkDeleteNegocios.isPending}
      />
      
      {/* Modal para criar novo cliente - apenas para funil VENDAS ADM */}
      {selectedFunnelId === '4086e01a-3316-414e-8cf7-491695e8fa9f' && (
        <CreateComercialClientModal 
          open={isCreateClientModalOpen}
          onOpenChange={setIsCreateClientModalOpen}
          onClientCreated={(data) => {
            handleClientCreated(data);
            setIsCreateClientModalOpen(false);
          }}
        />
      )}
      
      {/* Modal unificado para todos os tipos de dados */}
      <UnifiedClientDetailsModal 
        open={isUnifiedModalOpen}
        onOpenChange={handleCloseUnifiedModal}
        data={unifiedModalData}
        mode={unifiedModalMode}
        onStartConversation={handleStartConversation}
        onEdit={handleEditFromModal}
        onDelete={handleDeleteFromModal}
      />
    </>
  );
};
