/**
 * WoodQuotationTable
 * Table component for displaying quotations with selection and actions
 */

import React, { useCallback } from 'react';
import { Checkbox } from '@/core/ui/library/checkbox';
import { ModuleDataTable, ModuleTableColumn } from '@/core/ui/Layout/module-ui/ModuleDataTable';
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
  onAddNew?: () => void;
}

export const WoodQuotationTable: React.FC<WoodQuotationTableProps> = ({
  quotes,
  isLoading = false,
  allWoodProducts,
  selectedIds,
  onSelectionChange,
  onRowClick,
  onAddNew
}) => {
  const { columns, renderCell } = useQuotationTableColumns({
    allWoodProducts
  });

  // Add selection column
  const tableColumns: ModuleTableColumn[] = [
    {
      id: 'select',
      label: (
        <Checkbox
          checked={selectedIds.size === quotes.length && quotes.length > 0}
          indeterminate={selectedIds.size > 0 && selectedIds.size < quotes.length}
          onCheckedChange={(checked) => {
            if (checked) {
              onSelectionChange(quotes.map(q => q.id));
            } else {
              onSelectionChange([]);
            }
          }}
          aria-label="Select all quotations"
        />
      ),
      width: '44px',
      align: 'center'
    },
    ...columns
  ];

  const renderCellWithSelection = useCallback(
    (item: unknown, colId: string) => {
      const quote = item as QuoteWithDetails;

      if (colId === 'select') {
        return (
          <Checkbox
            checked={selectedIds.has(quote.id)}
            onCheckedChange={(checked) => {
              const newSelected = new Set(selectedIds);
              if (checked) {
                newSelected.add(quote.id);
              } else {
                newSelected.delete(quote.id);
              }
              onSelectionChange(Array.from(newSelected));
            }}
            aria-label={`Select quotation ${quote.id}`}
          />
        );
      }

      return renderCell(colId, quote);
    },
    [renderCell, selectedIds, onSelectionChange]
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
          columns={tableColumns}
          data={quotes}
          renderCell={renderCellWithSelection}
          onRowClick={onRowClick ? (item) => onRowClick(item as QuoteWithDetails) : undefined}
          selection={{
            selectedIds: Array.from(selectedIds),
            onSelectionChange: (ids) => onSelectionChange(ids as string[])
          }}
        />
      </ModuleTableProvider>
    </ModuleListContent>
  );
};
