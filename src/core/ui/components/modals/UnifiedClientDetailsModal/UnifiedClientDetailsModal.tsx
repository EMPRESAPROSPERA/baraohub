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

import React, { ReactNode, useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { AlertCircle, Building2, Edit2, MessageSquare, Save, Trash2, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { DeleteConfirmationDialog } from '@/core/ui/components/dialogs/DeleteConfirmationDialog';

/**
 * Generic data type for unified client details
 * Supports both Negocio (Business Deal) and PropostaClienteData (Client Proposal)
 */
export interface UnifiedClientData {
  [key: string]: unknown;
  title?: string;
  name?: string;
  _originalType?: 'negocio' | 'proposta' | 'client' | 'other';
  tipo_pessoa?: string;
  id?: string;
}

export interface UnifiedClientDetailsModalProps<T = UnifiedClientData> {
  // === REQUIRED STATE ===
  /** Modal open state */
  open: boolean;

  /** Callback when modal open state changes */
  onOpenChange: (open: boolean) => void;

  /** Data to display (Negocio, PropostaClienteData, or custom object) */
  data: T | null;

  // === OPTIONAL DISPLAY ===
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

  // === CALLBACKS (NOW ASYNC) ===
  /** Callback when edit button is clicked */
  onEdit?: (data: T) => void;

  /** Callback when save button is clicked - NOW ASYNC */
  onSave?: (updatedData: T) => Promise<void>;

  /** Callback when delete button is clicked - NOW ASYNC */
  onDelete?: (id: string) => Promise<void>;

  /** Callback to start conversation */
  onStartConversation?: (data: T) => void;

  /** Error handler for save/delete operations */
  onError?: (error: Error, action: 'save' | 'delete') => void;

  /** Success handler for save/delete operations */
  onSuccess?: (action: 'save' | 'delete') => void;

  // === RENDERING ===
  /** Custom render function for modal content */
  renderContent?: (data: T, isEditMode: boolean, onFieldChange?: (field: string, value: unknown) => void) => ReactNode;

  /** Custom render function for action buttons */
  renderActions?: (data: T, isEditMode: boolean, handlers: ActionHandlers) => ReactNode;

  // === UI STATE ===
  /** Loading state for save operation */
  isSaving?: boolean;

  /** General loading state */
  isLoading?: boolean;

  /** Error message if any */
  error?: string | null;

  // === FLAGS ===
  /** Show delete action */
  showDelete?: boolean;

  /** Show conversation action */
  showConversation?: boolean;

  /** Show edit action */
  showEdit?: boolean;

  // === STYLING ===
  /** Custom class for modal content */
  contentClassName?: string;

  /** Custom class for modal header */
  headerClassName?: string;

  /** Custom class for modal footer */
  footerClassName?: string;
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
  onError,
  onSuccess,
  renderContent,
  renderActions,
  isSaving = false,
  isLoading = false,
  error,
  showDelete = true,
  showConversation = true,
  showEdit = true,
  contentClassName = 'max-w-xs sm:max-w-sm md:max-w-2xl lg:max-w-3xl max-h-[85dvh] sm:max-h-[90dvh] overflow-y-auto p-4 sm:p-6',
  headerClassName,
  footerClassName,
}, ref) => {
  const [isEditMode, setIsEditMode] = useState(mode === 'edit');
  const [editedData, setEditedData] = useState<UnifiedClientData | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  /**
   * Sync mode from props
   */
  useEffect(() => {
    setIsEditMode(mode === 'edit');
  }, [mode]);

  /**
   * Focus management when entering edit mode
   */
  useEffect(() => {
    if (isEditMode && renderContent) {
      // Focus will be handled by renderContent component via ref
      // This effect just marks the mode change for accessibility
    }
  }, [isEditMode, renderContent]);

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
  const displayTitle = title || (data as unknown).title || (data as unknown).name || 'Detalhes';

  /**
   * Determine if person/company
   */
  const tipo = (data as unknown).tipo_pessoa || '';
  const actualIsPerson = isPerson || tipo === 'fisica' || tipo === 'PF';
  const actualIsCompany = isCompany || tipo === 'juridica' || tipo === 'PJ';

  /**
   * Handle field changes during edit
   */
  const handleFieldChange = (field: string, value: unknown) => {
    setEditedData((prev) => {
      if (!prev) return null;
      return { ...prev, [field]: value };
    });
    setHasChanges(true);
  };

  /**
   * Handle save - NOW AWAITS ASYNC CALLBACK
   */
  const handleSave = async () => {
    if (!editedData || !hasChanges) {
      toast.info('Nenhuma alteração para salvar');
      return;
    }

    try {
      await onSave?.(editedData);
      setHasChanges(false);
      setIsEditMode(false);
      onSuccess?.('save');
      toast.success('Salvo com sucesso');
    } catch (error) {
      const errorObj = error instanceof Error ? error : new Error('Erro desconhecido');
      onError?.(errorObj, 'save');
      toast.error(`Erro ao salvar: ${errorObj.message}`);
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
   * Handle delete - NOW USES CONFIRMATION DIALOG
   */
  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  /**
   * Handle confirm delete - ASYNC WITH ERROR HANDLING
   */
  const handleConfirmDelete = async () => {
    try {
      await onDelete?.((data as unknown).id);
      setShowDeleteConfirm(false);
      onOpenChange(false);
      onSuccess?.('delete');
      toast.success('Item deletado com sucesso');
    } catch (error) {
      const errorObj = error instanceof Error ? error : new Error('Erro ao deletar');
      onError?.(errorObj, 'delete');
      toast.error(`Erro ao deletar: ${errorObj.message}`);
      console.error('Error deleting:', error);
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
    <div className="flex flex-col sm:flex-row flex-wrap gap-2 justify-between items-center border-t pt-4 mt-4">
      {/* Left side: Delete button */}
      <div className="flex gap-2 w-full sm:w-auto">
        {showDelete && !isEditMode && (
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            title="Deletar este item permanentemente"
            className="h-10 px-4 sm:h-9 sm:px-3 flex items-center gap-2"
          >
            <Trash2 className="h-5 w-5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Deletar</span>
          </Button>
        )}
      </div>

      {/* Right side: Main actions */}
      <div className="flex gap-2 w-full sm:w-auto justify-end">
        {!isEditMode && showConversation && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleStartConversation}
            title="Iniciar conversa"
            className="h-10 px-4 sm:h-9 sm:px-3 flex items-center gap-2"
          >
            <MessageSquare className="h-5 w-5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Conversa</span>
          </Button>
        )}

        {!isEditMode && showEdit && (
          <Button
            size="sm"
            onClick={handleEdit}
            title="Editar este item"
            className="h-10 px-4 sm:h-9 sm:px-3 flex items-center gap-2"
          >
            <Edit2 className="h-5 w-5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Editar</span>
          </Button>
        )}

        {isEditMode && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={isSaving}
              title="Cancelar edição"
              className="h-10 px-4 sm:h-9 sm:px-3 flex items-center gap-2"
            >
              <X className="h-5 w-5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Cancelar</span>
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!hasChanges || isSaving}
              title="Salvar alterações"
              className="h-10 px-4 sm:h-9 sm:px-3 flex items-center gap-2"
            >
              <Save className="h-5 w-5 sm:h-4 sm:w-4" />
              {isSaving ? 'Salvando...' : 'Salvar'}
            </Button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={contentClassName} ref={ref}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 flex-wrap">
            {/* Icon based on type */}
            {actualIsPerson ? (
              <User
                className="h-5 w-5"
                style={{ color: 'var(--color-primary, hsl(217 91% 60%))' }}
                aria-hidden="true"
              />
            ) : actualIsCompany ? (
              <Building2
                className="h-5 w-5"
                style={{ color: 'var(--color-secondary, hsl(271 91% 60%))' }}
                aria-hidden="true"
              />
            ) : null}

            {/* Title */}
            <span className="flex-1" style={{ color: 'var(--color-text-primary, hsl(0 0% 10%))' }}>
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
            <p
              className="text-sm mt-2"
              style={{ color: 'var(--color-text-muted, hsl(0 0% 60%))' }}
            >
              {subtitle}
            </p>
          )}
        </DialogHeader>

        {/* Error message */}
        {error && (
          <div
            className="flex items-center gap-2 p-3 rounded-md text-sm border-l-4 flex items-center gap-2"
            style={{
              backgroundColor: 'var(--color-error-light, hsl(0 84% 75%))',
              borderColor: 'var(--color-error, hsl(0 84% 60%))',
              color: 'var(--color-error, hsl(0 84% 60%))',
            }}
            role="alert"
            aria-live="assertive"
          >
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Edit mode indicator */}
        {isEditMode && (
          <div
            className="flex items-center gap-2 p-3 rounded-md text-sm border-l-4"
            style={{
              backgroundColor: 'var(--color-warning-light, hsl(45 93% 62%))',
              borderColor: 'var(--color-warning, hsl(45 93% 47%))',
              color: 'var(--color-warning-dark, hsl(45 93% 32%))',
            }}
            role="status"
            aria-live="polite"
          >
            ✏️ <span>Modo de edição ativo</span>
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
                  <div
                    key={key}
                    className="flex justify-between py-2"
                    style={{ borderColor: 'var(--color-neutral-200, hsl(0 0% 89%))' }}
                  >
                    <span
                      className="font-medium capitalize"
                      style={{ color: 'var(--color-text-primary, hsl(0 0% 10%))' }}
                    >
                      {key.replace(/_/g, ' ')}
                    </span>
                    <span style={{ color: 'var(--color-text-muted, hsl(0 0% 60%))' }}>
                      {String(value)}
                    </span>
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

      <DeleteConfirmationDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        title="Deletar Item?"
        description="Esta ação não pode ser desfeita."
        itemName={displayTitle}
        isLoading={isSaving}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
});

UnifiedClientDetailsModal.displayName = 'UnifiedClientDetailsModal';

export default UnifiedClientDetailsModal;
