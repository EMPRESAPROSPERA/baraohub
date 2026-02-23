/**
 * Unified Client Details Modal - Master Component
 *
 * Central, reusable modal for displaying client/proposal details across the application.
 * Supports both view and edit modes with flexible data type handling.
 *
 * Consolidated from 12 duplicate implementations:
 * - modules/comercial/indicacoes
 * - modules/comercial/marketing/nicho/madereira
 * - modules/comercial/pos-venda/nicho/madereira
 * - modules/comercial/vendas/nicho/madereira
 * - modules/financeiro/financeiro
 * - modules/gestao/gestao
 * - modules/gestao/gestao/planejamento
 * - modules/gestao/indicadores
 * - modules/gestao/parceiros
 * - modules/plataforma/atendimento
 * - modules/plataforma/home
 * - modules/plataforma/integracoes
 */

import React, { useState, useEffect, ReactNode } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { User, Building2, Save, X, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Generic data type for unified client details
 * Supports both Negocio (Business Deal) and PropostaClienteData (Client Proposal)
 */
export interface UnifiedClientData {
  [key: string]: any;
  title?: string;
  name?: string;
  _originalType?: 'negocio' | 'proposta' | 'client' | 'other';
  tipo_pessoa?: string;
  id?: string;
}

export interface UnifiedClientDetailsModalProps<T = UnifiedClientData> {
  /** Modal open state */
  open: boolean;

  /** Callback when modal open state changes */
  onOpenChange: (open: boolean) => void;

  /** Data to display (Negocio, PropostaClienteData, or custom object) */
  data: T | null;

  /** Current mode: 'view' or 'edit' */
  mode?: 'view' | 'edit';

  /** Custom title for the modal */
  title?: string;

  /** Custom subtitle or type label */
  subtitle?: string;

  /** Whether data is person type (PF/PJ) */
  isPerson?: boolean;

  /** Whether data is company type */
  isCompany?: boolean;

  /** Callback when edit button is clicked */
  onEdit?: (data: T) => void;

  /** Callback when save button is clicked */
  onSave?: (updatedData: T) => void;

  /** Callback when delete button is clicked */
  onDelete?: (id: string) => void;

  /** Callback to start conversation */
  onStartConversation?: (data: T) => void;

  /** Custom render function for modal content */
  renderContent?: (data: T, isEditMode: boolean, onFieldChange?: (field: string, value: any) => void) => ReactNode;

  /** Custom render function for action buttons */
  renderActions?: (data: T, isEditMode: boolean, handlers: ActionHandlers) => ReactNode;

  /** Loading state for save operation */
  isSaving?: boolean;

  /** Error message if any */
  error?: string | null;

  /** Show delete action */
  showDelete?: boolean;

  /** Show conversation action */
  showConversation?: boolean;

  /** Custom class for modal content */
  contentClassName?: string;
}

export interface ActionHandlers {
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onStartConversation: () => void;
}

/**
 * Master Unified Client Details Modal Component
 *
 * Usage:
 * ```tsx
 * <UnifiedClientDetailsModal
 *   open={open}
 *   onOpenChange={setOpen}
 *   data={clientData}
 *   mode="view"
 *   onEdit={handleEdit}
 *   onSave={handleSave}
 *   renderContent={(data, isEdit, onChange) => (
 *     <div>Custom content here</div>
 *   )}
 * />
 * ```
 */
export const UnifiedClientDetailsModal = React.forwardRef<
  HTMLDivElement,
  UnifiedClientDetailsModalProps
>(({
  open,
  onOpenChange,
  data,
  mode = 'view',
  title,
  subtitle,
  isPerson = false,
  isCompany = false,
  onEdit,
  onSave,
  onDelete,
  onStartConversation,
  renderContent,
  renderActions,
  isSaving = false,
  error,
  showDelete = true,
  showConversation = true,
  contentClassName = 'max-w-3xl max-h-[90vh] overflow-y-auto',
}, ref) => {
  const [isEditMode, setIsEditMode] = useState(mode === 'edit');
  const [editedData, setEditedData] = useState<UnifiedClientData | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  /**
   * Sync mode from props
   */
  useEffect(() => {
    setIsEditMode(mode === 'edit');
  }, [mode]);

  /**
   * Initialize data when modal opens
   */
  useEffect(() => {
    if (data) {
      setEditedData({ ...data });
    }
  }, [data, open]);

  if (!data) return null;

  /**
   * Determine display title
   */
  const displayTitle = title || (data as any).title || (data as any).name || 'Detalhes';

  /**
   * Determine if person/company
   */
  const tipo = (data as any).tipo_pessoa || '';
  const actualIsPerson = isPerson || tipo === 'fisica' || tipo === 'PF';
  const actualIsCompany = isCompany || tipo === 'juridica' || tipo === 'PJ';

  /**
   * Handle field changes during edit
   */
  const handleFieldChange = (field: string, value: any) => {
    setEditedData((prev) => {
      if (!prev) return null;
      return { ...prev, [field]: value };
    });
    setHasChanges(true);
  };

  /**
   * Handle save
   */
  const handleSave = async () => {
    if (!editedData || !hasChanges) {
      toast.info('Nenhuma alteração para salvar');
      return;
    }

    try {
      onSave?.(editedData);
      setHasChanges(false);
      setIsEditMode(false);
    } catch (error) {
      toast.error('Erro ao salvar alterações');
      console.error('Error saving:', error);
    }
  };

  /**
   * Handle cancel
   */
  const handleCancel = () => {
    if (data) {
      setEditedData({ ...data });
    }
    setHasChanges(false);
    setIsEditMode(false);
  };

  /**
   * Handle edit mode
   */
  const handleEdit = () => {
    setIsEditMode(true);
    onEdit?.(data);
  };

  /**
   * Handle delete
   */
  const handleDelete = () => {
    if (confirm('Tem certeza que deseja deletar este item?')) {
      onDelete?.((data as any).id);
      onOpenChange(false);
    }
  };

  /**
   * Handle start conversation
   */
  const handleStartConversation = () => {
    onStartConversation?.(data);
  };

  /**
   * Action handlers
   */
  const actionHandlers: ActionHandlers = {
    onEdit: handleEdit,
    onSave: handleSave,
    onCancel: handleCancel,
    onDelete: handleDelete,
    onStartConversation: handleStartConversation,
  };

  /**
   * Default action buttons
   */
  const DefaultActions = () => (
    <div className="flex flex-wrap gap-2 justify-between items-center border-t pt-4 mt-4">
      {/* Left side: Info and delete */}
      <div className="flex gap-2">
        {showDelete && !isEditMode && (
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            className="flex items-center gap-2"
          >
            🗑️ Deletar
          </Button>
        )}
      </div>

      {/* Right side: Main actions */}
      <div className="flex gap-2">
        {!isEditMode && showConversation && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleStartConversation}
            className="flex items-center gap-2"
          >
            💬 Conversa
          </Button>
        )}

        {!isEditMode && (
          <Button
            size="sm"
            onClick={handleEdit}
            className="flex items-center gap-2"
          >
            ✏️ Editar
          </Button>
        )}

        {isEditMode && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={isSaving}
              className="flex items-center gap-2"
            >
              <X className="h-4 w-4" />
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!hasChanges || isSaving}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Salvando...' : 'Salvar'}
            </Button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={contentClassName} ref={ref}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 flex-wrap">
            {/* Icon based on type */}
            {actualIsPerson ? (
              <User className="h-5 w-5 text-primary" />
            ) : actualIsCompany ? (
              <Building2 className="h-5 w-5 text-secondary" />
            ) : null}

            {/* Title */}
            <span className="flex-1">
              {isEditMode ? 'Editar' : 'Detalhes'} - {displayTitle}
            </span>

            {/* Badge for person type */}
            {(actualIsPerson || actualIsCompany) && (
              <Badge
                variant={actualIsPerson ? 'secondary' : 'default'}
                className="ml-auto"
              >
                {actualIsPerson ? 'Pessoa Física' : 'Pessoa Jurídica'}
              </Badge>
            )}
          </DialogTitle>

          {/* Subtitle */}
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-2">{subtitle}</p>
          )}
        </DialogHeader>

        {/* Error message */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-md text-sm">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        {/* Edit mode indicator */}
        {isEditMode && (
          <div className="flex items-center gap-2 p-2 bg-warning/10 text-warning rounded-md text-sm">
            ✏️ Modo de edição ativo
          </div>
        )}

        {/* Content */}
        <div className="my-4">
          {renderContent ? (
            renderContent(editedData || data, isEditMode, handleFieldChange)
          ) : (
            <div className="space-y-4 text-sm">
              {/* Default content: display data as list */}
              {editedData && Object.entries(editedData).map(([key, value]) => {
                if (key.startsWith('_') || typeof value === 'object') return null;
                return (
                  <div key={key} className="flex justify-between py-2 border-b">
                    <span className="font-medium capitalize">
                      {key.replace(/_/g, ' ')}
                    </span>
                    <span className="text-muted-foreground">{String(value)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        {renderActions ? (
          renderActions(editedData || data, isEditMode, actionHandlers)
        ) : (
          <DefaultActions />
        )}
      </DialogContent>
    </Dialog>
  );
});

UnifiedClientDetailsModal.displayName = 'UnifiedClientDetailsModal';

export default UnifiedClientDetailsModal;
