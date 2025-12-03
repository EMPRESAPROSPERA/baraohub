/**
 * CRM Kanban - Visualização de leads em formato Kanban
 */

import React, { useMemo, useCallback, useEffect, useState } from 'react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useCommercialLeads } from '../../hooks/useCommercialLeads';
import { useUpdateLeadStage } from '../../hooks/useUpdateLeadStage';
import { KanbanBoard } from '@/core/modules/kanban/components/KanbanBoard';
import { KanbanColumn, KanbanItem, KanbanConfig } from '@/core/modules/kanban/types';
import { Skeleton } from '@/core/ui/library/skeleton';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { AlertCircle } from 'lucide-react';
import { EditLeadModal } from '../modals/EditLeadModal';

// Stages padrão do CRM
const DEFAULT_STAGES: KanbanColumn[] = [
  { id: 'lead', name: 'Lead', color: '#3b82f6', position: 1 },
  { id: 'qualified', name: 'Qualificado', color: '#f59e0b', position: 2 },
  { id: 'proposal', name: 'Proposta', color: '#8b5cf6', position: 3 },
  { id: 'negotiation', name: 'Negociação', color: '#f97316', position: 4 },
  { id: 'won', name: 'Ganho', color: '#10b981', position: 5 },
  { id: 'lost', name: 'Perdido', color: '#ef4444', position: 6 }
];

export const CRMKanban = () => {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  
  // Estado do modal de edição
  const [editingLead, setEditingLead] = useState<KanbanItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  // Debug: verificar companyId
  useEffect(() => {
    console.log('[CRMKanban] Company Scope:', {
      companyId,
      companyScope,
      hasCompanyId: !!companyId
    });
  }, [companyId, companyScope]);
  
  const { data: leads, isLoading, error } = useCommercialLeads(companyId);
  const updateLeadStage = useUpdateLeadStage();

  // Converter deals para itens do kanban
  const kanbanItems: KanbanItem[] = useMemo(() => {
    if (!leads) return [];
    
    return leads.map(deal => {
      // Extrair dados do cliente do client_data se disponível
      const clientData = deal.client_data as any;
      const phone = clientData?.phone || clientData?.cel || clientData?.telefone || '';
      const email = clientData?.email || '';
      const name = clientData?.name || clientData?.nome || deal.title;
      
      return {
        id: deal.id,
        title: name || deal.title || 'Deal sem nome',
        description: deal.description || undefined,
        value: Number(deal.value) || 0,
        stage: deal.stage,
        priority: deal.priority as 'low' | 'medium' | 'high' | undefined,
        phone: phone,
        email: email,
        created_at: deal.created_at || new Date().toISOString(),
        updated_at: deal.updated_at || new Date().toISOString(),
        assigned_to: deal.assigned_to
      };
    });
  }, [leads]);

  // Handler para abrir modal de edição
  const handleEditLead = useCallback((item: KanbanItem) => {
    console.log('Editar lead:', item);
    setEditingLead(item);
    setIsEditModalOpen(true);
  }, []);

  // Handler para fechar modal de edição
  const handleCloseEditModal = useCallback(() => {
    setIsEditModalOpen(false);
    setTimeout(() => setEditingLead(null), 300); // Aguardar animação
  }, []);

  // Configuração do kanban
  const kanbanConfig: KanbanConfig = useMemo(() => ({
    height: 'calc(100vh - 200px)',
    showColumnCount: true,
    showItemCount: true,
    allowItemDrag: true,
    allowSelection: true,
    allowColumnEdit: false,
    onItemClick: (item: KanbanItem) => {
      console.log('Lead clicado:', item);
      // TODO: Abrir modal de detalhes do lead
    },
    onItemEdit: handleEditLead,
    onItemDelete: (itemId: string) => {
      console.log('Deletar lead:', itemId);
      // TODO: Implementar deleção
    },
    onItemCreate: (columnId: string, columnName: string) => {
      console.log('Criar lead em:', columnId, columnName);
      // TODO: Abrir modal de criação
    }
  }), [handleEditLead]);

  // Handler para quando um item é movido (drag and drop)
  const handleItemMove = useCallback(async (
    itemId: string, 
    fromStage: string, 
    toStage: string
  ) => {
    if (fromStage === toStage) return;

    try {
      await updateLeadStage.mutateAsync({
        leadId: itemId,
        stage: toStage
      });
    } catch (error) {
      console.error('Erro ao mover lead:', error);
    }
  }, [updateLeadStage]);

  // Actions customizadas para o kanban
  const customActions = useMemo(() => ({
    moveItem: async (itemId: string, fromColumnId: string, toColumnId: string, newIndex: number) => {
      if (fromColumnId !== toColumnId) {
        await handleItemMove(itemId, fromColumnId, toColumnId);
      }
    }
  }), [handleItemMove]);

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-12 w-full" />
        <div className="flex gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-96 w-72" />
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    const errorMessage = error instanceof Error 
      ? error.message 
      : typeof error === 'string' 
        ? error 
        : 'Erro desconhecido';
    
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="space-y-2">
            <div className="font-semibold">Erro ao carregar leads</div>
            <div>{errorMessage}</div>
            {!companyId && (
              <div className="text-sm text-muted-foreground mt-2">
                Company ID não disponível. Verifique se você está logado e tem uma empresa selecionada.
              </div>
            )}
            {companyId && (
              <div className="text-sm text-muted-foreground mt-2">
                Company ID: {companyId}
              </div>
            )}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Empty state
  if (!leads || leads.length === 0) {
    return (
      <div className="p-6">
        <Alert>
          <AlertDescription>
            Nenhum lead encontrado. Crie seu primeiro lead para começar!
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <>
      <div className="h-full w-full p-4">
        <KanbanBoard
          columns={DEFAULT_STAGES}
          items={kanbanItems}
          config={kanbanConfig}
          loading={isLoading}
          error={error ? (error instanceof Error ? error.message : 'Erro desconhecido') : undefined}
          actions={customActions}
        />
      </div>

      {/* Modal de Edição */}
      <EditLeadModal
        lead={editingLead}
        open={isEditModalOpen}
        onOpenChange={handleCloseEditModal}
      />
    </>
  );
};

export default CRMKanban;
