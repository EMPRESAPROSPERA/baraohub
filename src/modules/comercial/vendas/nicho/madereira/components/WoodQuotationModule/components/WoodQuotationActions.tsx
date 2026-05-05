/**
 * WoodQuotationActions
 * Dropdown menu with row actions for quotations
 */

import React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/core/ui/library/dropdown-menu';
import { Button } from '@/core/ui/library/button';
import {
  Copy,
  Edit2,
  Eye,
  FileDown,
  MoreVertical,
  Printer,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  FileMinus
} from 'lucide-react';
import { canApproveQuotation, canDeleteQuotation, canEditQuotation } from '../utils/quotationValidation';
import type { QuoteWithDetails } from '../types/quotation.types';

interface QuotationActionsProps {
  quotation: QuoteWithDetails;
  onView: () => void;
  onEdit?: () => void;
  onExportPDF: (hidePrices?: boolean) => void | Promise<void>;
  onSendToCRM?: () => void | Promise<void>;
  onApprove?: () => void | Promise<void>;
  onReject?: () => void | Promise<void>;
  onDuplicate?: () => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
  onPrint?: () => void | Promise<void>;
  isLoading?: boolean;
}

export const WoodQuotationActions: React.FC<QuotationActionsProps> = ({
  quotation,
  onView,
  onEdit,
  onExportPDF,
  onSendToCRM,
  onApprove,
  onReject,
  onDuplicate,
  onDelete,
  onPrint,
  isLoading = false
}) => {
  const canEdit = canEditQuotation(quotation.status);
  const canDeleteIt = canDeleteQuotation(quotation.status);
  const canApproveIt = canApproveQuotation(quotation.status);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          disabled={isLoading}
        >
          <MoreVertical className="h-4 w-4" />
          <span className="sr-only">Abrir menu</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-48">
        {/* View */}
        <DropdownMenuItem onClick={onView} disabled={isLoading}>
          <Eye className="mr-2 h-4 w-4" />
          Visualizar Dados
        </DropdownMenuItem>

        {/* Edit */}
        {canEdit && onEdit && (
          <DropdownMenuItem onClick={onEdit} disabled={isLoading}>
            <Edit2 className="mr-2 h-4 w-4" />
            Editar
          </DropdownMenuItem>
        )}

        {/* Export PDF */}
        <DropdownMenuItem onClick={() => onExportPDF(false)} disabled={isLoading}>
          <FileDown className="mr-2 h-4 w-4" />
          Baixar PDF
        </DropdownMenuItem>

        {/* Export PDF Production (Furniture only) */}
        {quotation.quote_type === 'furniture' && (
          <DropdownMenuItem onClick={() => onExportPDF(true)} disabled={isLoading}>
            <FileMinus className="mr-2 h-4 w-4" />
            PDF p/ Produção
          </DropdownMenuItem>
        )}

        {/* Print */}
        {onPrint && (
          <DropdownMenuItem onClick={onPrint} disabled={isLoading}>
            <Printer className="mr-2 h-4 w-4" />
            Imprimir
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        {/* Send to CRM - Desativado: CRM externo */}

        {/* Approve */}
        {canApproveIt && onApprove && (
          <DropdownMenuItem
            onClick={onApprove}
            disabled={isLoading}
            className="text-green-600"
          >
            <ThumbsUp className="mr-2 h-4 w-4" />
            Aprovar (Ganho)
          </DropdownMenuItem>
        )}

        {/* Reject */}
        {canApproveIt && onReject && (
          <DropdownMenuItem
            onClick={onReject}
            disabled={isLoading}
            className="text-red-600"
          >
            <ThumbsDown className="mr-2 h-4 w-4" />
            Reprovar (Perdido)
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        {/* Duplicate */}
        {onDuplicate && (
          <DropdownMenuItem onClick={onDuplicate} disabled={isLoading}>
            <Copy className="mr-2 h-4 w-4" />
            Duplicar
          </DropdownMenuItem>
        )}

        {/* Delete */}
        {canDeleteIt && onDelete && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onDelete}
              disabled={isLoading}
              className="text-red-600 focus:bg-red-50 focus:text-red-600"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Deletar
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
