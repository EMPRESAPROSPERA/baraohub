/**
 * useQuotationTableColumns
 * Hook for table column definitions and cell rendering
 */

import { useMemo } from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/core/ui/library/tooltip';
import { Archive, Eye, FileDown, PackageCheck, Pencil } from 'lucide-react';
import { ModuleTableColumn } from '@/core/ui/Layout/module-ui/ModuleDataTable';
import type { QuoteWithDetails } from '../types/quotation.types';
import { formatCurrency, formatQuotationNumber, getStatusBadge } from '../utils/quotationFormatters';

interface UseQuotationTableColumnsProps {
  allWoodProducts: Array<{ id: string; stock_quantity: number }>;
  onView?: (quote: QuoteWithDetails) => void;
  onEdit?: (quote: QuoteWithDetails) => void;
  onPdf?: (quote: QuoteWithDetails) => void;
  onConvert?: (quote: QuoteWithDetails) => void;
  onArchive?: (quote: QuoteWithDetails) => void;
}

export const useQuotationTableColumns = ({
  allWoodProducts,
  onView,
  onEdit,
  onPdf,
  onConvert,
  onArchive,
}: UseQuotationTableColumnsProps) => {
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
      { id: 'actions', label: 'Ações', width: '176px', minWidth: '176px', align: 'center' }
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
        return <span className="font-medium">{quote.customer_name || 'Cliente'}</span>;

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

      case 'total': {
        const amountTotal = (quote as unknown as Record<string, unknown>).amount_total;
        return (
          <span className="font-bold text-primary">
            {formatCurrency(Number(amountTotal ?? quote.total ?? quote.total_price ?? 0))}
          </span>
        );
      }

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

      case 'actions': {
        const canConvert = ['sent', 'approved', 'won'].includes(quote.status);
        const canArchive = ['draft', 'sent', 'rejected', 'lost'].includes(quote.status);
        const actions = [
          { label: 'Visualizar', icon: Eye, onClick: onView },
          { label: 'Editar', icon: Pencil, onClick: onEdit },
          { label: 'Gerar PDF', icon: FileDown, onClick: onPdf },
          ...(canConvert ? [{ label: 'Aprovar / converter', icon: PackageCheck, onClick: onConvert }] : []),
          ...(canArchive ? [{ label: 'Arquivar', icon: Archive, onClick: onArchive, destructive: true }] : []),
        ];

        return (
          <TooltipProvider>
            <div className="flex items-center justify-center gap-1 px-2" onClick={(e) => e.stopPropagation()}>
              {actions.map((action) => (
                <Tooltip key={action.label}>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={action.destructive
                        ? 'h-8 w-8 text-muted-foreground hover:bg-destructive hover:text-destructive-foreground'
                        : 'h-8 w-8 text-muted-foreground hover:bg-primary/10 hover:text-primary'}
                      aria-label={`${action.label} orçamento ${formatQuotationNumber(quote)}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        action.onClick?.(quote);
                      }}
                    >
                      <action.icon className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    {action.label}
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </TooltipProvider>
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
