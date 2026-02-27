import React, { useMemo, useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { LucideIcon, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ModuleDataTable, ModuleTableColumn } from "@/core/ui/Layout/module-ui/ModuleDataTable";
import { BaseModal } from "./BaseModal";
import { StepConfig, StepperModal } from "./StepperModal";
import { DeleteConfirmationDialog } from "../modals/DeleteConfirmationDialog";
import { MODAL_SIZES } from "@/core/ui/design-tokens";

export interface CRUDManagerProps<T extends { id: string }> {
  // Data
  items: T[];
  isLoading: boolean;
  columns: ModuleTableColumn[];

  /** Optional custom cell renderer. Receives colId and item, should return what to render in that cell.
   * The actions column ('_actions') is always rendered by CRUDManager regardless of this prop. */
  renderCell?: (colId: string, item: T) => React.ReactNode;

  // Header
  title: string;
  description?: string;

  // Search
  searchConfig?: {
    key: keyof T;
    placeholder?: string;
  };

  // Extra Toolbar
  toolbar?: React.ReactNode;

  // Modals
  createModal: {
    title: string;
    size?: keyof typeof MODAL_SIZES;
    description?: React.ReactNode;
    icon?: LucideIcon;
    content?: React.ReactNode;
    stepperConfig?: { steps: StepConfig[]; height?: string; defaultStep?: number };
    onOpen?: () => void;
    onSubmit: () => void;
    isLoading: boolean;
    submitLabel?: string;
  };

  editModal?: {
    getTitle: (item: T) => string;
    size?: keyof typeof MODAL_SIZES;
    description?: React.ReactNode;
    getContent?: (item: T) => React.ReactNode;
    stepperConfig?: (item: T) => { steps: StepConfig[]; height?: string; defaultStep?: number };
    onOpen?: (item: T) => void;
    onSubmit: (item: T) => void;
    isLoading: boolean;
    submitLabel?: string;
  };

  deleteConfig: {
    entityType: string;
    getName: (item: T) => string;
    onDelete: (item: T, migrationTargetId?: string) => void;
    onDeleteRequest?: (item: T) => Promise<void>; // Optional bypass for direct deletes
    isLoading: boolean;
    warningMessage?: string | ((item: T) => string);
    migrationOptions?: Array<{ id: string; name: string }> | ((item: T) => Array<{ id: string; name: string }>);
  };
}

export function CRUDManager<T extends { id: string }>({
  items,
  isLoading,
  columns,
  renderCell: customRenderCell,
  title,
  description,
  searchConfig,
  toolbar,
  createModal,
  editModal,
  deleteConfig
}: CRUDManagerProps<T>) {
  // Internal State
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<T | null>(null);
  const [deletingItem, setDeletingItem] = useState<T | null>(null);

  // Derived State
  const filteredItems = useMemo(() => {
    if (!searchConfig || !searchTerm.trim()) return items;
    const lowerTerm = searchTerm.toLowerCase();
    return items.filter(item => {
      const val = item[searchConfig.key];
      return String(val ?? "").toLowerCase().includes(lowerTerm);
    });
  }, [items, searchConfig, searchTerm]);

  // Handle Actions Injection efficiently
  const displayColumns = useMemo(() => {
    const hasActions = columns.some(c => c.id === '_actions' || c.id === 'actions');
    if (hasActions) return columns;

    const actionColumn: ModuleTableColumn = {
      id: '_actions',
      label: 'Ações',
      align: 'right',
      width: '80px',
    };
    return [...columns, actionColumn];
  }, [columns]);

  // Action Cell Renderer
  const handleRenderCell = (colId: string, item: T) => {
    if (colId === '_actions' || colId === 'actions') {
      return (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {editModal && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              onClick={() => handleEditClick(item)}
              title="Editar"
            >
              <Pencil className="h-4 w-4" />
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={async () => {
              if (deleteConfig.onDeleteRequest) {
                // Preemptive remote validation flow (Story 1.20 support)
                try {
                  await deleteConfig.onDeleteRequest(item);
                  setDeletingItem(item);
                } catch (error) {
                  // Keep closed if it failed validation preemptively
                }
              } else {
                setDeletingItem(item);
              }
            }}
            title="Excluir"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      );
    }
    
    // Use custom renderer if provided, otherwise fall back to simple string display.
    if (customRenderCell) return customRenderCell(colId, item);
    const value = item[colId as keyof T];
    return <span className="text-sm font-medium">{String(value ?? "")}</span>;
  };

  // Resolve Delete Helpers
  const resolvedWarning = deletingItem && deleteConfig.warningMessage
    ? (typeof deleteConfig.warningMessage === 'function' ? deleteConfig.warningMessage(deletingItem) : deleteConfig.warningMessage)
    : undefined;

  const resolvedMigrationOptions = deletingItem && deleteConfig.migrationOptions
    ? (typeof deleteConfig.migrationOptions === 'function' ? deleteConfig.migrationOptions(deletingItem) : deleteConfig.migrationOptions)
    : undefined;

  // Handle row click (open edit if available)
  const handleEditClick = (item: T) => {
    if (editModal?.onOpen) editModal.onOpen(item);
    setEditingItem(item);
  };

  // Handle row click (open edit if available)
  const handleRowClick = (item: T) => {
    if (editModal) handleEditClick(item);
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {searchConfig && (
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder={searchConfig.placeholder || "Buscar..."}
                className="w-full pl-9 h-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          )}
          
          {toolbar}

          <Button 
            className="h-9 gap-1.5 whitespace-nowrap" 
            onClick={() => {
              if (createModal.onOpen) createModal.onOpen();
              setIsCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Novo {deleteConfig.entityType}
          </Button>
        </div>
      </div>

      {/* Table Area */}
      <div className="border rounded-md bg-card shadow-sm flex-1 flex flex-col min-h-0 relative">
        <ModuleDataTable
          data={filteredItems}
          columns={displayColumns}
          isLoading={isLoading}
          renderCell={handleRenderCell}
          onRowClick={handleRowClick}
          className="h-full border-0 absolute inset-0"
        />
      </div>

      {/* Create Modal */}
      {createModal.stepperConfig ? (
        <StepperModal
          open={isCreateOpen}
          onOpenChange={(v) => setIsCreateOpen(v)}
          mode="create"
          title={createModal.title}
          description={createModal.description}
          icon={createModal.icon}
          size={createModal.size || 'md'}
          steps={createModal.stepperConfig.steps}
          defaultStep={createModal.stepperConfig.defaultStep}
          height={createModal.stepperConfig.height}
          onCancel={() => setIsCreateOpen(false)}
          onComplete={() => createModal.onSubmit()}
          isLoading={createModal.isLoading}
          submitLabel={createModal.submitLabel || 'Salvar'}
        />
      ) : (
        <BaseModal
          open={isCreateOpen}
          onOpenChange={(v) => setIsCreateOpen(v)}
          mode="create"
          title={createModal.title}
          description={createModal.description}
          icon={createModal.icon}
          size={createModal.size || 'md'}
          onCancel={() => setIsCreateOpen(false)}
          onSubmit={() => createModal.onSubmit()}
          isLoading={createModal.isLoading}
          submitLabel={createModal.submitLabel || 'Salvar'}
        >
          {createModal.content}
        </BaseModal>
      )}

      {/* Edit Modal */}
      {editModal && editingItem && (
        editModal.stepperConfig ? (
          <StepperModal
            open={!!editingItem}
            onOpenChange={(v) => { if (!v) setEditingItem(null); }}
            mode="edit"
            title={editModal.getTitle(editingItem)}
            description={editModal.description}
            size={editModal.size || 'md'}
            steps={editModal.stepperConfig(editingItem).steps}
            defaultStep={editModal.stepperConfig(editingItem).defaultStep}
            height={editModal.stepperConfig(editingItem).height}
            onCancel={() => setEditingItem(null)}
            onComplete={() => editModal.onSubmit(editingItem)}
            isLoading={editModal.isLoading}
            submitLabel={editModal.submitLabel || 'Salvar Alterações'}
          />
        ) : (
          <BaseModal
            open={!!editingItem}
            onOpenChange={(v) => { if (!v) setEditingItem(null); }}
            mode="edit"
            title={editModal.getTitle(editingItem)}
            description={editModal.description}
            size={editModal.size || 'md'}
            onCancel={() => setEditingItem(null)}
            onSubmit={() => editModal.onSubmit(editingItem)}
            isLoading={editModal.isLoading}
            submitLabel={editModal.submitLabel || 'Salvar Alterações'}
          >
            {editModal.getContent && editModal.getContent(editingItem)}
          </BaseModal>
        )
      )}

      {/* Delete Dialog */}
      {deletingItem && (
        <DeleteConfirmationDialog
          open={!!deletingItem}
          onOpenChange={(v) => { if (!v) setDeletingItem(null); }}
          entityName={deleteConfig.getName(deletingItem)}
          entityType={deleteConfig.entityType}
          warningMessage={resolvedWarning}
          migrationOptions={resolvedMigrationOptions}
          isLoading={deleteConfig.isLoading}
          onConfirm={(targetId) => {
            deleteConfig.onDelete(deletingItem, targetId);
          }}
        />
      )}
    </div>
  );
}
