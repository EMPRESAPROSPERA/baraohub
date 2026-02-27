/**
 * CRM Kanban - Visualização de leads em formato Kanban
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { type Contact, type ContactStatus, useContacts, useDeleteContact, useUpdateContactStatus } from '@/modules/comercial/_base/hooks';
import { KanbanBoard } from '@/core/modules/kanban/components/KanbanBoard';
import { KanbanColumn, KanbanConfig, KanbanItem } from '@/core/modules/kanban/types';
import { Skeleton } from '@/core/ui/library/skeleton';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { AlertCircle } from 'lucide-react';
import { EditLeadModal } from '../modals/EditLeadModal';
import { CreateContactModal } from '../modals/CreateContactModal';
import { getStageColorToken } from '@/modules/comercial/crm/utils/colorMappings';

// Stages padrão do CRM (mapeados para status unificados com design tokens)
const DEFAULT_STAGES: KanbanColumn[] = [
  { id: 'prospect', name: 'Prospect', color: getStageColorToken('prospect'), position: 1 },
  { id: 'lead', name: 'Lead', color: getStageColorToken('lead'), position: 2 },
  { id: 'qualified', name: 'Qualificado', color: getStageColorToken('qualified'), position: 3 },
  { id: 'opportunity', name: 'Oportunidade', color: getStageColorToken('opportunity'), position: 4 },
  { id: 'proposal', name: 'Proposta', color: getStageColorToken('proposal'), position: 5 },
  { id: 'negotiation', name: 'Negociação', color: getStageColorToken('negotiation'), position: 6 },
  { id: 'customer', name: 'Cliente', color: getStageColorToken('customer'), position: 7 },
  { id: 'lost', name: 'Perdido', color: getStageColorToken('lost'), position: 8 }
];

export const CRMKanban = () => {
  const { data: companyScope, isLoading: isScopeLoading } = useCompanyScope();
  const companyId = companyScope?.companyId;

  console.log('[CRMKanban] 🔍 Renderizando Kanban:', { 
    companyId, 
    isScopeLoading,
    availableKeys: companyScope ? Object.keys(companyScope) : 'none'
  });
  
  // Estado do modal de edição
  const [editingLead, setEditingLead] = useState<KanbanItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  // Estado do modal de criação
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createColumnId, setCreateColumnId] = useState<string>('');
  const [createColumnName, setCreateColumnName] = useState<string>('');
  
  // Debug: verificar companyId
  useEffect(() => {
    console.log('[CRMKanban] Company Scope:', {
      companyId,
      companyScope,
      hasCompanyId: !!companyId
    });
  }, [companyId, companyScope]);
  
  // Usar hook unificado de contatos
  const { data: contacts, isLoading, error } = useContacts({
    status: ['prospect', 'lead', 'qualified', 'opportunity', 'proposal', 'negotiation', 'customer', 'lost'],
  });
  const updateContactStatus = useUpdateContactStatus();
  const deleteContact = useDeleteContact();

  // Converter contatos para itens do kanban
  const kanbanItems: KanbanItem[] = useMemo(() => {
    if (!contacts) return [];
    
    return contacts.map(contact => {
      return {
        id: contact.id,
        title: contact.name || 'Contato sem nome',
        description: contact.notes || undefined,
        value: Number(contact.estimated_value) || 0,
        stage: contact.status, // Usar status unificado diretamente
        priority: contact.priority as 'low' | 'medium' | 'high' | undefined,
        phone: contact.phone || undefined,
        email: contact.email || undefined,
        created_at: contact.created_at || new Date().toISOString(),
        updated_at: contact.updated_at || new Date().toISOString(),
        assigned_to: contact.assigned_to || undefined
      };
    });
  }, [contacts]);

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
    onItemDelete: async (itemId: string) => {
      try {
        await deleteContact.mutateAsync(itemId);
      } catch (error) {
        console.error('Erro ao deletar contato:', error);
      }
    },
    onItemCreate: (columnId: string, columnName: string) => {
      setCreateColumnId(columnId);
      setCreateColumnName(columnName);
      setIsCreateModalOpen(true);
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
      await updateContactStatus.mutateAsync({
        contactId: itemId,
        status: toStage as ContactStatus
      });
    } catch (error) {
      console.error('Erro ao mover contato:', error);
    }
  }, [updateContactStatus]);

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
  if (!contacts || contacts.length === 0) {
    return (
      <div className="p-6">
        <Alert>
          <AlertDescription>
            Nenhum contato encontrado. Crie seu primeiro contato para começar!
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

      {/* Modal de Criação */}
      <CreateContactModal
        columnId={createColumnId}
        columnName={createColumnName}
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
      />
    </>
  );
};

export default CRMKanban;
