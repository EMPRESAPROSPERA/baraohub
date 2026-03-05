/**
 * QuotationApprovalDialog
 * Modal for confirming quotation approval with details
 */

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/ui/library/dialog';
import { Button } from '@/core/ui/library/button';
import { Checkbox } from '@/core/ui/library/checkbox';
import { Label } from '@/core/ui/library/label';
import { Alert, AlertDescription, AlertTitle } from '@/core/ui/library/alert';
import { AlertTriangle, DollarSign, User } from 'lucide-react';
import { formatCurrency, getStatusBadge } from '../utils/quotationFormatters';
import type { QuoteWithDetails } from '../types/quotation.types';

interface QuotationApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: QuoteWithDetails | null;
  hasInsufficientStock?: boolean;
  onConfirm: (createProductionOrder: boolean) => void | Promise<void>;
  isLoading?: boolean;
}

export const QuotationApprovalDialog: React.FC<QuotationApprovalDialogProps> = ({
  open,
  onOpenChange,
  quotation,
  hasInsufficientStock = false,
  onConfirm,
  isLoading = false
}) => {
  const [createProdOrder, setCreateProdOrder] = useState(true);

  if (!quotation) return null;

  const statusConfig = getStatusBadge(quotation.status);
  const itemsCount = quotation.quote_items?.length || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar Aprovação do Orçamento</DialogTitle>
          <DialogDescription>
            Revise os detalhes antes de confirmar
          </DialogDescription>
        </DialogHeader>

        {/* Quotation Details */}
        <div className="space-y-3 py-4">
          {/* Customer */}
          <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
            <User className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground">Cliente</p>
              <p className="font-medium truncate">{quotation.customer_name}</p>
            </div>
          </div>

          {/* Total Value */}
          <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
            <DollarSign className="h-4 w-4 mt-0.5 text-green-600 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Valor Total</p>
              <p className="font-bold text-lg text-green-600">
                {formatCurrency(quotation.total || 0)}
              </p>
            </div>
          </div>

          {/* Items Count */}
          <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Itens</p>
            <p className="font-medium">{itemsCount} item{itemsCount !== 1 ? 'ns' : ''}</p>
          </div>

          {/* Insufficient Stock Warning */}
          {hasInsufficientStock && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Aviso: Estoque Insuficiente</AlertTitle>
              <AlertDescription>
                Alguns itens não possuem estoque suficiente.
                Uma ordem de compra será criada automaticamente.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Create Production Order Checkbox */}
        <div className="flex items-center space-x-2 p-3 bg-muted rounded-lg">
          <Checkbox
            id="create-prod-order"
            checked={createProdOrder}
            onCheckedChange={(checked) => setCreateProdOrder(checked as boolean)}
            disabled={isLoading}
          />
          <Label
            htmlFor="create-prod-order"
            className="text-sm cursor-pointer flex-1"
          >
            Criar ordem de produção automaticamente
          </Label>
        </div>

        {/* Footer */}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={() => onConfirm(createProdOrder)}
            disabled={isLoading}
            className="gap-2 bg-green-600 hover:bg-green-700"
          >
            {isLoading ? 'Aprovando...' : 'Aprovar Orçamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
