/**
 * Delete Confirmation Dialog
 *
 * Reusable confirmation dialog for destructive actions.
 * Handles async deletion with loading and error states.
 */

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { AlertCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export interface DeleteConfirmationDialogProps {
  /** Whether dialog is open */
  open: boolean;

  /** Callback to change open state */
  onOpenChange: (open: boolean) => void;

  /** Title of the dialog */
  title: string;

  /** Optional description/warning message */
  description?: string;

  /** Item name to show in message (optional) */
  itemName?: string;

  /** Whether currently deleting */
  isLoading?: boolean;

  /** Confirmation handler (async) */
  onConfirm: () => Promise<void> | void;

  /** Optional cancel handler */
  onCancel?: () => void;

  /** Optional destructive button label */
  destructiveLabel?: string;

  /** Optional cancel button label */
  cancelLabel?: string;
}

export const DeleteConfirmationDialog = React.forwardRef<
  HTMLDivElement,
  DeleteConfirmationDialogProps
>(({
  open,
  onOpenChange,
  title,
  description,
  itemName,
  isLoading = false,
  onConfirm,
  onCancel,
  destructiveLabel = 'Deletar',
  cancelLabel = 'Cancelar',
}, ref) => {
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro desconhecido';
      setError(errorMessage);
      console.error('Delete confirmation error:', err);
    }
  };

  const handleCancel = () => {
    setError(null);
    onCancel?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={ref}
        className="max-w-sm sm:max-w-md"
        role="alertdialog"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogHeader>
          <DialogTitle
            id="delete-dialog-title"
            className="text-destructive flex items-center gap-2"
          >
            <AlertCircle className="h-5 w-5" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div id="delete-dialog-description" className="space-y-3">
          {itemName && (
            <p className="text-sm font-medium text-foreground">
              Tem certeza que deseja deletar <strong>"{itemName}"</strong>?
            </p>
          )}

          {description && (
            <p className="text-sm text-muted-foreground">
              {description}
            </p>
          )}

          {!itemName && !description && (
            <p className="text-sm text-muted-foreground">
              Esta ação não pode ser desfeita.
            </p>
          )}

          {error && (
            <div
              className="p-3 bg-destructive/10 text-destructive rounded-md text-sm flex gap-2"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
            className="h-10 px-4 sm:h-9 sm:px-3"
          >
            {cancelLabel}
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            disabled={isLoading}
            loading={isLoading}
            className="h-10 px-4 sm:h-9 sm:px-3"
          >
            <Trash2 className="h-4 w-4" />
            {isLoading ? 'Deletando...' : destructiveLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

DeleteConfirmationDialog.displayName = 'DeleteConfirmationDialog';

export default DeleteConfirmationDialog;
