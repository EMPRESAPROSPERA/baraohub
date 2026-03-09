/**
 * useQuotationTableColumns
 * Hook for table column definitions and cell rendering
 */

import { useMemo } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/core/ui/library/badge';
import { ModuleTableColumn } from '@/core/ui/Layout/module-ui/ModuleDataTable';
import type { QuoteWithDetails } from '../types/quotation.types';
import { formatCurrency, formatQuotationNumber, getStatusBadge } from '../utils/quotationFormatters';

interface UseQuotationTableColumnsProps {
  allWoodProducts: Array<{ id: string; stock_quantity: number }>;
}

export const useQuotationTableColumns = ({ allWoodProducts }: UseQuotationTableColumnsProps) => {
  // Define columns structure
  const columns: ModuleTableColumn[] = useMemo(
    () => [
      { id: 'number', label: 'Número', width: '100px' },
      { id: 'customer', label: 'Cliente', minWidth: '200px' },
      { id: 'phone', label: 'Telefone', width: '120px', align: 'center' },
      { id: 'created_at', label: 'Data', width: '100px', align: 'center' },
      { id: 'forecast', label: 'Previsão', width: '100px', align: 'center' },
      { id: 'items', label: 'Itens', width: '80px', align: 'center' },
      { id: 'total', label: 'Total', width: '120px', align: 'right' },
      { id: 'status', label: 'Status', width: '120px', align: 'center' },
      { id: 'actions', label: '', width: '48px', align: 'center' }
    ],
    []
  );

  // Render cell content based on column ID
  const renderCell = (columnId: string, quote: QuoteWithDetails): React.ReactNode => {
    switch (columnId) {
      case 'number':
        return (
          <span className="font-mono text-xs font-medium uppercase">
            {formatQuotationNumber(quote)}
          </span>
        );

      case 'customer':
        return <span className="font-medium">{quote.customer_name}</span>;

      case 'phone':
        return <span className="text-muted-foreground">{quote.customer_phone || '-'}</span>;

      case 'created_at':
        return format(new Date(quote.created_at), 'dd/MM/yyyy', { locale: ptBR });

      case 'forecast':
        return quote.delivery_forecast
          ? format(new Date(quote.delivery_forecast), 'dd/MM/yyyy', { locale: ptBR })
          : '-';

      case 'items':
        return quote.quote_items?.length || quote.mod_comercial_orcamentos_itens?.length || 0;

      case 'total':
        return (
          <span className="font-bold text-primary">
            {formatCurrency(quote.total || 0)}
          </span>
        );

      case 'status': {
        const statusConfig = getStatusBadge(quote.status);
        const isInsufficient = checkInsufficientStock(quote);

        return (
          <div className="flex flex-col items-center gap-1">
            <Badge variant={statusConfig.variant} className="scale-90">
              {statusConfig.label}
            </Badge>
            {isInsufficient && (
              <span className="text-[10px] text-red-600 font-bold uppercase tracking-tighter">
                Sem Estoque
              </span>
            )}
          </div>
        );
      }

      default:
        return null;
    }
  };

  // Check if quotation has insufficient stock
  const checkInsufficientStock = (quote: QuoteWithDetails): boolean => {
    const items = quote.quote_items || quote.mod_comercial_orcamentos_itens || [];
    return items.some((item: unknown) => {
      const product = allWoodProducts.find(p => p.id === (item.product_id || item.productId));
      return product && (product.stock_quantity || 0) < (item.quantity || 0);
    });
  };

  return {
    columns,
    renderCell,
    checkInsufficientStock
  };
};
