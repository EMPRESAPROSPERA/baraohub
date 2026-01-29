import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { Badge } from "@/core/ui/library/badge";
import { useDebounce } from "@/core/hooks/useDebounce";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowUp, ArrowDown, RotateCw, MoreVertical, Eye, ShieldAlert, Pencil, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/core/ui/library/dropdown-menu";
import { Button } from "@/core/ui/library/button";
import { ModuleDataTable, ModuleRowActions, type ModuleAction } from "@/core/ui/Layout/module-ui";
import { STOCK_MOVEMENTS_COLUMNS } from "./StockMovementsColumns";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

interface StockMovementsTableProps {
  companyId: string;
  defaultTypeFilter?: string;
  // Props para controle externo
  pageSize?: number;
  onPageSizeChange?: (size: number) => void;
  isFiltersOpen?: boolean;
  onFiltersOpenChange?: (open: boolean) => void;
  // Props para filtros externos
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
  // Opcional: isLoading passado de fora se a query for elevada (por enquanto mantemos a query aqui)
  // Mas para consistência total, a query deveria estar no pai. Vamos manter aqui por enquanto
  // mas usar o layout correto.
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

  const { data: movementsResult = { items: [], count: 0 }, isLoading } = useQuery({
    queryKey: ['stock-movements', companyId, page, pageSize, debouncedProductFilter, typeFilter, dateFrom, dateTo, debouncedReferenceFilter, sortColumn, sortDirection],
    queryFn: async () => {
      if (!companyId) return { items: [], count: 0 };

        let query = supabase
          .from(TABLES.STOCK_MOVEMENTS)
          .select('*', { count: 'exact' })
          .eq('hub_company_id', companyId);

      // Apply Sorting
      if (sortColumn) {
           query = query.order(sortColumn, { ascending: sortDirection === 'asc' });
      } else {
           query = query.order('created_at', { ascending: false });
      }

      if (debouncedProductFilter && debouncedProductFilter !== 'all') {
        query = query.eq('product_id', debouncedProductFilter);
      }

      if (typeFilter !== 'all') {
        if (typeFilter === 'saida') {
          query = query.in('movement_type', ['saida', 'qr_code_deduction']);
        } else {
          query = query.eq('movement_type', typeFilter);
        }
      }

      if (dateFrom) {
        query = query.gte('created_at', new Date(dateFrom).toISOString());
      }

      if (dateTo) {
        const endDate = new Date(dateTo);
        endDate.setHours(23, 59, 59, 999);
        query = query.lte('created_at', endDate.toISOString());
      }

      if (debouncedReferenceFilter) {
        query = query.ilike('order_reference', `%${debouncedReferenceFilter}%`);
      }

      if (pageSize > 0) {
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        query = query.range(from, to);
      }

      const { data, error, count } = await query;

      if (error) throw error;

      const mappedData = (data || []).map((m: any) => ({
        ...m,
        product: m.product || (m.product_name ? {
          id: m.product_id,
          name: m.product_name,
          sku: m.product_sku,
          unit_of_measure: m.product_unit
        } : null)
      }));

      return { items: mappedData, count: count || 0 };
    },
    enabled: !!companyId,
  });

  const movements = movementsResult.items;

  const getMovementType = (movement: any): string => {
    return movement.movement_type || movement.type || 'unknown';
  };

  const getMovementTypeLabel = (movement: any): string => {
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

  const getMovementTypeBadge = (movement: any) => {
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

  const renderCell = (colId: string, item: any) => {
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
         return <span className="text-xs">{item.order_reference || '-'}</span>;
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
        totalCount={movementsResult.count}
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
