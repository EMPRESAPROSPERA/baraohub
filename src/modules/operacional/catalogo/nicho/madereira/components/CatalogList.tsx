import { useState, useEffect } from "react";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Card, CardContent } from "@/core/ui/library/card";
import { Pencil, Trash2, Plus, HelpCircle, MoreVertical, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, Eye, ShieldAlert, Package } from "lucide-react";
import { cn } from "@/core/ui/utils";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/core/ui/library/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { ModuleDataTable, ModuleTableColumn, ModuleRowActions, type ModuleAction, type ModuleColumnConfig } from "@/core/ui/Layout/module-ui";
import { PRODUCT_PROCESSING_TYPE_LABELS, type ProductProcessingType } from "@/modules/operacional/estoque/nicho/madereira/types/product-processing.types";

interface CatalogItem {
  id: string;
  name: string;
  sku: string;
  category_name?: string;
  description?: string;
  unit_of_measure?: string;
  tags?: string[];
  
  // New Fields
  material?: string; // Was wood_essence
  finish?: string;   // Legacy/Fallback
  processing_type?: string;
  
  // Dimensions
  height?: number;
  width?: number;
  length?: number;
  legacy_dims?: string;
  
  current_quantity: number;
  
  // Prices
  sellPrice?: number;
  costPrice?: number;
  
  // Other
  supplier_code?: string;
  ncm?: string;
  planing_surcharge_percent?: number;
}

interface CatalogListProps {
  products: CatalogItem[];
  viewMode: 'grid' | 'list';
  onEdit: (product: CatalogItem) => void;
  onDelete: (id: string, hard?: boolean) => void;
  onView?: (product: CatalogItem) => void;
  onAddToQuote?: (product: CatalogItem) => void;
  // External control for columns
  columns?: ModuleColumnConfig[];
  onSaveColumns?: (columns: ModuleColumnConfig[]) => void;
  // Sorting
  onSort?: (columnId: string) => void;
  sortColumn?: string | null;
  sortDirection?: 'asc' | 'desc';
  // Pagination
  page?: number;
  totalCount?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  isLoading?: boolean;
  companyId?: string | null;
}

export function CatalogList({
  products,
  viewMode,
  onEdit,
  onDelete,
  onAddToQuote,
  columns,
  onSaveColumns,
  onSort,
  sortColumn,
  sortDirection,
  page = 1,
  totalCount = 0,
  pageSize = 50,
  onPageChange,
  onPageSizeChange,
  isLoading,
  onView,
  companyId,
}: CatalogListProps) {
  // Fetch company ID
  const { isRealSuperAdmin } = useCompanyScope();

  // Selection state
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);

  const handleSaveColumns = async (newColumns: ModuleColumnConfig[]) => {
    if (onSaveColumns) {
      onSaveColumns(newColumns);
    }
  };

  const renderCell = (columnId: string, product: CatalogItem) => {
    switch (columnId) {
      case 'name':
        return (
          <div className="flex flex-col">
            <span className="font-semibold text-foreground">{product.name}</span>
            <span className="text-[10px] text-muted-foreground uppercase font-medium">{product.sku}</span>
          </div>
        );
      case 'material':
        return <span className="font-medium text-foreground/80">{product.material || '-'}</span>;
      case 'category':
        return (
          <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10">
            {product.category_name || '-'}
          </Badge>
        );
      case 'stock':
        const isLow = product.current_quantity <= 5; // Example threshold
        return (
          <div className="flex items-center gap-2">
            <span className={cn(
              "font-bold",
              isLow ? "text-destructive" : "text-foreground"
            )}>
              {product.current_quantity?.toFixed(2)}
            </span>
            <span className="text-[10px] text-muted-foreground uppercase">{product.unit_of_measure}</span>
          </div>
        );
      case 'price':
        return (
          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {product.sellPrice ? `R$ ${product.sellPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '-'}
          </span>
        );
      case 'tags':
        return (
          <div className="flex flex-wrap gap-1">
            {product.tags?.map((tag, i) => (
              <Badge key={i} variant="secondary" className="px-1 py-0 text-[9px] h-4">
                {tag}
              </Badge>
            ))}
          </div>
        );
        case 'actions':
          const actions: ModuleAction[] = [
            { id: 'view', onClick: (e) => { e.stopPropagation(); onView?.(product); } },
            { id: 'edit', onClick: (e) => { e.stopPropagation(); onEdit(product); } },
            ...(onAddToQuote ? [{
              id: 'quote',
              label: 'Orçar', // Standard doesn't have quote yet, keeping manual or I could add to STANDARD
              icon: Plus,
              onClick: (e) => { e.stopPropagation(); onAddToQuote(product); }
            }] : []),
            { id: 'delete', onClick: (e) => { e.stopPropagation(); onDelete(product.id, false); } },
            ...(isRealSuperAdmin ? [{
              id: 'harddelete',
              onClick: (e) => { e.stopPropagation(); onDelete(product.id, true); }
            }] : [])
          ];

          return <ModuleRowActions actions={actions} />;
      default:
        return (product as any)[columnId]?.toString() || '-';
    }
  };

  const tableColumns: ModuleTableColumn[] = [
    ...(columns || []).filter(c => c.visible).map(c => ({
      id: c.id,
      label: c.label,
      width: c.width
    }))
  ];

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 p-4">
        {products.map((product) => (
            <Card 
                key={product.id} 
                className="group relative overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-[1.02] border border-border/40 hover:border-primary/30"
                onClick={() => onView?.(product)}
            >
            <CardContent className="p-0">
              <div className="aspect-square bg-muted/30 flex items-center justify-center relative overflow-hidden">
                <Package className="h-12 w-12 text-muted-foreground/20 group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute top-2 right-2">
                   <ModuleRowActions 
                        actions={[
                            { id: 'view', label: 'Visualizar', icon: Eye, onClick: (e) => { e.stopPropagation(); onView?.(product); } },
                            { id: 'edit', label: 'Editar', icon: Pencil, onClick: (e) => { e.stopPropagation(); onEdit(product); } }
                        ]} 
                   />
                </div>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex flex-col">
                    <span className="text-[10px] text-primary uppercase font-bold tracking-wider mb-1">{product.category_name}</span>
                    <h3 className="font-bold text-sm line-clamp-1">{product.name}</h3>
                </div>
                
                <div className="flex items-center justify-between pt-2">
                    <div className="flex flex-col">
                        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Estatut. Atual</span>
                        <span className="font-bold text-sm">{product.current_quantity?.toFixed(2)} <span className="text-[10px] font-normal">{product.unit_of_measure}</span></span>
                    </div>
                    <div className="flex flex-col items-end">
                        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Valor Venda</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                             {product.sellPrice ? `R$ ${product.sellPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '-'}
                        </span>
                    </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // List View
  return (
    <div className="flex flex-col w-full flex-1 min-h-0 bg-transparent">
        <ModuleDataTable
            className="flex-1 min-h-0"
            data={products}
            columns={tableColumns}
            renderCell={(colId, item) => renderCell(colId, item as CatalogItem)}
            onSort={onSort}
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            isLoading={isLoading}
            selection={{
                selectedIds,
                onSelectionChange: setSelectedIds
            }}
            onRowClick={onView}
        />
    </div>
  );
}
