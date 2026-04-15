import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { Badge } from "@/core/ui/library/badge";
import { useDebounce } from "@/core/hooks/useDebounce";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowDown, ArrowUp, Eye, FileText, MoreVertical, Pencil, RotateCw, Shield, ShieldAlert, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/core/ui/library/dropdown-menu";
import { Button } from "@/core/ui/library/button";
import { type ModuleAction, ModuleDataTable, ModuleRowActions } from "@/core/ui/Layout/module-ui";
import { STOCK_MOVEMENTS_COLUMNS } from "./StockMovementsColumns";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useStock } from "../hooks/useStock";

interface StockMovementsTableProps {
  companyId: string;
  defaultTypeFilter?: string;
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  isFiltersOpen?: boolean;
  onFiltersOpenChange?: (open: boolean) => void;
  productFilter?: string;
  onProductFilterChange?: (value: string) => void;
  typeFilter?: string;
  onTypeFilterChange?: (value: string) => void;
  dateFrom?: string;
  onDateFromChange?: (value: string) => void;
  dateTo?: string;
  onDateToChange?: (value: string) => void;
  referenceFilter?: string;
  onReferenceFilterChange?: (value: string) => void;
}

export const StockMovementsTable = ({ 
  companyId, 
  defaultTypeFilter,
  pageSize: externalPageSize,
  onPageSizeChange,
  productFilter: externalProductFilter,
  typeFilter: externalTypeFilter,
  dateFrom: externalDateFrom,
  dateTo: externalDateTo,
  referenceFilter: externalReferenceFilter,
}: StockMovementsTableProps) => {
  const [page, setPage] = useState(1);
  const [internalPageSize, setInternalPageSize] = useState(50);
  const [internalProductFilter, setInternalProductFilter] = useState('all');
  const [internalTypeFilter, setInternalTypeFilter] = useState(defaultTypeFilter || 'all');
  const [internalDateFrom, setInternalDateFrom] = useState('');
  const [internalDateTo, setInternalDateTo] = useState('');
  const [internalReferenceFilter, setInternalReferenceFilter] = useState('');
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const { isRealSuperAdmin } = useCompanyScope();

  const pageSize = externalPageSize ?? internalPageSize;
  const setPageSize = onPageSizeChange 
    ? (size: number) => { setInternalPageSize(size); onPageSizeChange(size); }
    : setInternalPageSize;
  
  const productFilter = externalProductFilter ?? internalProductFilter;
  const typeFilter = externalTypeFilter ?? internalTypeFilter;
  const dateFrom = externalDateFrom ?? internalDateFrom;
  const dateTo = externalDateTo ?? internalDateTo;
  const referenceFilter = externalReferenceFilter ?? internalReferenceFilter;

  const debouncedProductFilter = useDebounce(productFilter, 300);
  const debouncedReferenceFilter = useDebounce(referenceFilter, 300);

  const { useMovements } = useStock(companyId);

  const { data: movementsResult = { items: [], total: 0 }, isLoading } = useMovements({
    page,
    pageSize,
    search: debouncedReferenceFilter,
    type: typeFilter !== 'all' ? typeFilter : undefined,
    productId: debouncedProductFilter !== 'all' ? debouncedProductFilter : undefined,
    dateFrom,
    dateTo,
    sortColumn,
    sortDirection
  });

  const movements = (movementsResult.items || []).map((m: unknown) => ({
    ...m,
    product: m.catalog_items || (m.product_name ? {
      id: m.product_id,
      name: m.product_name,
      sku: m.product_sku,
      unit_of_measure: m.product_unit
    } : null)
  }));

  const getMovementType = (movement: unknown): string => {
    return movement.movement_type || movement.type || 'unknown';
  };

  const getMovementTypeLabel = (movement: unknown): string => {
    const type = getMovementType(movement);
    const labels: Record<string, string> = {
      'entrada': 'Entrada',
      'saida': 'Saída',
      'ajuste': 'Ajuste',
      'qr_code_deduction': 'Baixa QR Code',
      'in': 'Entrada',
      'out': 'Saída',
      'adjustment': 'Ajuste',
    };
    return labels[type] || type;
  };

  const getMovementTypeBadge = (movement: unknown) => {
    const type = getMovementType(movement);
    const isEntry = type === 'entrada' || type === 'in';
    const isExit = type === 'saida' || type === 'out' || type === 'qr_code_deduction';
    const isAdjustment = type === 'ajuste' || type === 'adjustment';

    if (isEntry) {
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400"><ArrowUp className="h-3 w-3 mr-1" />{getMovementTypeLabel(movement)}</Badge>;
    } else if (isExit) {
      return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400"><ArrowDown className="h-3 w-3 mr-1" />{getMovementTypeLabel(movement)}</Badge>;
    } else if (isAdjustment) {
      return <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 dark:bg-primary/20 dark:text-primary"><RotateCw className="h-3 w-3 mr-1" />{getMovementTypeLabel(movement)}</Badge>;
    }
    return <Badge variant="outline">{getMovementTypeLabel(movement)}</Badge>;
  };

  const renderCell = (colId: string, item: unknown) => {
    switch (colId) {
      case "created_at":
        return <span className="text-xs">{format(new Date(item.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</span>;
      case "movement_type":
        return getMovementTypeBadge(item);
      case "product":
        return (
          <div>
            <div className="font-medium text-sm">{item.product?.name || 'Produto não encontrado'}</div>
            {item.product?.sku && <div className="text-xs text-muted-foreground">SKU: {item.product.sku}</div>}
          </div>
        );
      case "quantity":
        return <span className="font-medium">{item.quantity > 0 ? '+' : ''}{item.quantity} {item.product?.unit_of_measure || 'un'}</span>;
      case "unit_price":
        return item.unit_price ? `R$ ${item.unit_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-';
      case "total_amount":
        return <span className="font-medium">{item.total_amount ? `R$ ${item.total_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-'}</span>;
      case "reason":
         return <span className="text-xs text-muted-foreground line-clamp-1">{item.reason || '-'}</span>;
      case "order_reference":
         const hasDof = !!item.dof_carga_id;
         return (
           <div className="flex items-center gap-1.5">
             {hasDof ? (
               <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 text-[10px] px-1.5 py-0 gap-0.5">
                 <Shield className="h-2.5 w-2.5" /> DOF
               </Badge>
             ) : item.order_reference?.startsWith('NF') ? (
               <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 dark:bg-primary/10 dark:text-primary/80 text-[10px] px-1.5 py-0 gap-0.5">
                 <FileText className="h-2.5 w-2.5" /> NF
               </Badge>
             ) : null}
             <span className="text-xs">{item.order_reference || '-'}</span>
           </div>
         );
      case "user_id":
         return <span className="text-xs text-muted-foreground">{item.user_id ? item.user_id.substring(0, 8) + '...' : '-'}</span>;
      case "actions":
        const actions: ModuleAction[] = [
          { id: 'view', onClick: (e) => { e.stopPropagation(); console.log('Visualizar', item.id); } },
          { id: 'edit', onClick: (e) => { e.stopPropagation(); console.log('Editar', item.id); } },
          { id: 'delete', onClick: (e) => { e.stopPropagation(); console.log('Excluir', item.id); } },
          ...(isRealSuperAdmin ? [{
            id: 'harddelete',
            onClick: (e) => { e.stopPropagation(); console.log('Exclusão Total', item.id); }
          }] : [])
        ];
        return <ModuleRowActions actions={actions} />;
      default:
        return null;
    }
  };

  const handleSort = (colId: string) => {
      if (sortColumn === colId) {
          setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
      } else {
          setSortColumn(colId);
          setSortDirection('asc');
      }
  };

  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

  return (
    <ModuleDataTable
        data={movements}
        columns={STOCK_MOVEMENTS_COLUMNS}
        renderCell={renderCell}
        isLoading={isLoading}
        page={page}
        pageSize={pageSize}
        totalCount={movementsResult.total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onSort={handleSort}
        sortColumn={sortColumn}
        sortDirection={sortDirection}
        selection={{
            selectedIds,
            onSelectionChange: setSelectedIds
        }}
        className="h-full border-0 rounded-none shadow-none"
    />
  );
};
