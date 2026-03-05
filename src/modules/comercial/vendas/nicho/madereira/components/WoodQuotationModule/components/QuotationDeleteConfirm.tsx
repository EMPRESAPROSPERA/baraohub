/**
 * QuotationDeleteConfirm
 * Delete confirmation dialog with optional hard delete checkbox
 */

import React, { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/core/ui/library/alert-dialog';
import { Checkbox } from '@/core/ui/library/checkbox';
import { Label } from '@/core/ui/library/label';
import type { QuoteWithDetails } from '../types/quotation.types';

interface QuotationDeleteConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: QuoteWithDetails | null;
  onConfirm: (hardDelete: boolean) => void | Promise<void>;
  isLoading?: boolean;
}

export const QuotationDeleteConfirm: React.FC<QuotationDeleteConfirmProps> = ({
  open,
  onOpenChange,
  quotation,
  onConfirm,
  isLoading = false
}) => {
  const [hardDelete, setHardDelete] = useState(false);

  if (!quotation) return null;

  const handleConfirm = async () => {
    await onConfirm(hardDelete);
    setHardDelete(false);
  };

  const handleCancel = () => {
    onOpenChange(false);
    setHardDelete(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Deletar Orçamento</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza que deseja deletar o orçamento de{' '}
            <span className="font-semibold">{quotation.customer_name}</span>?
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex items-center space-x-2 py-4">
          <Checkbox
            id="hard-delete"
            checked={hardDelete}
            onCheckedChange={(checked) => setHardDelete(checked as boolean)}
            disabled={isLoading}
          />
          <Label
            htmlFor="hard-delete"
            className="text-sm text-red-600 font-medium cursor-pointer"
          >
            Deletar permanentemente (não pode ser desfeito)
          </Label>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isLoading}
            className="bg-red-600 hover:bg-red-700"
          >
            {isLoading ? 'Deletando...' : 'Deletar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
