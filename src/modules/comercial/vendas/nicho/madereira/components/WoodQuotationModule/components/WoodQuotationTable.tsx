/**
 * WoodQuotationTable
 * Table component for displaying quotations with selection and actions
 */

import React, { useCallback } from 'react';
import { ModuleDataTable } from '@/core/ui/Layout/module-ui/ModuleDataTable';
import { ModuleTableProvider } from '@/core/ui/Layout/module-ui/ModuleTableContext';
import { ModuleListContent } from '@/core/ui/Layout/ModuleListContent';
import { ModuleListEmptyState } from '@/core/ui/Layout/ModuleListEmptyState';
import { useQuotationTableColumns } from '../hooks/useQuotationTableColumns';
import type { QuoteWithDetails } from '../types/quotation.types';

interface WoodQuotationTableProps {
  quotes: QuoteWithDetails[];
  isLoading?: boolean;
  allWoodProducts: Array<{ id: string; stock_quantity: number }>;
  selectedIds: Set<string>;
  onSelectionChange: (ids: string[]) => void;
  onRowClick?: (quote: QuoteWithDetails) => void;
  onView?: (quote: QuoteWithDetails) => void;
  onEdit?: (quote: QuoteWithDetails) => void;
  onPdf?: (quote: QuoteWithDetails) => void;
  onConvert?: (quote: QuoteWithDetails) => void;
  onArchive?: (quote: QuoteWithDetails) => void;
  onAddNew?: () => void;
}

export const WoodQuotationTable: React.FC<WoodQuotationTableProps> = ({
  quotes,
  isLoading = false,
  allWoodProducts,
  selectedIds,
  onSelectionChange,
  onRowClick,
  onView,
  onEdit,
  onPdf,
  onConvert,
  onArchive,
  onAddNew
}) => {
  const { columns, renderCell } = useQuotationTableColumns({
    allWoodProducts,
    onView,
    onEdit,
    onPdf,
    onConvert,
    onArchive
  });

  const renderCellWithSelection = useCallback(
    (colId: string, item: unknown) => {
      return renderCell(colId, item as QuoteWithDetails);
    },
    [renderCell]
  );

  if (isLoading) {
    return (
      <ModuleListContent>
        <div className="flex flex-col items-center justify-center h-[400px] gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
          <p className="text-muted-foreground animate-pulse font-medium">
            Carregando orçamentos...
          </p>
        </div>
      </ModuleListContent>
    );
  }

  if (quotes.length === 0) {
    return (
      <ModuleListContent>
        <ModuleListEmptyState
          title="Nenhum orçamento encontrado"
          description="Comece criando um novo orçamento de madeira para seus clientes."
          actionLabel="Novo Orçamento"
          onAction={onAddNew}
        />
      </ModuleListContent>
    );
  }

  return (
    <ModuleListContent>
      <ModuleTableProvider storageKey="wood_quotations">
        <ModuleDataTable
          columns={columns}
          data={quotes}
          renderCell={renderCellWithSelection}
          onRowClick={(item) => onRowClick?.(item as QuoteWithDetails)}
          totalCount={quotes.length}
          selection={{
            selectedIds: Array.from(selectedIds),
            onSelectionChange: (ids) => onSelectionChange(ids as string[])
          }}
        />
      </ModuleTableProvider>
    </ModuleListContent>
  );
};
