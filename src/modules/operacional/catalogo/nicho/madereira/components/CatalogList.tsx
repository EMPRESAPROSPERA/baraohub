import { useEffect, useState } from "react";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Card, CardContent } from "@/core/ui/library/card";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Eye, HelpCircle, MoreVertical, Package, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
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
import { Separator } from "@/core/ui/library/separator";
import { type ModuleAction, type ModuleColumnConfig, ModuleDataTable, ModuleRowActions, ModuleTableColumn } from "@/core/ui/Layout/module-ui";
import { PRODUCT_PROCESSING_TYPE_LABELS, type ProductProcessingType } from "@/modules/operacional/estoque/nicho/madereira/types/product-processing.types";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/core/ui/library/hover-card";
import { StockLengthDetails } from "@/modules/operacional/estoque/nicho/madereira/components/StockLengthDetails";

import { getDimensionAbbreviation, getDimensionConfig, getDimensionLabelString } from "../utils/dimension-utils";
import { getNominalLabel } from "@/core/utils/unit-conversion";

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
  essence_name?: string; // For display
  finish?: string;   // Legacy/Fallback
  processing_type?: string;
  
  // Dimensions
  height?: number;
  width?: number;
  length?: number;
  thickness?: number; // New standard
  inventory_type?: 'DIMENSIONAL' | 'UNITARY'; // New standard
  uom?: string; // New standard

  legacy_dims?: string;
  dimension_schema?: string;
  
  current_quantity: number;
  
  // Prices
  sellPrice?: number;
  costPrice?: number;
  
  // Other
  supplier_code?: string;
  ncm?: string;
  planing_surcharge_percent?: number;
  is_wood?: boolean;
  is_active?: boolean;
  status?: string;
  species_id?: string | null; // Added to support form editing
  variations?: { width: number; thickness: number }[]; // New Variations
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
  // Selection Props
  selectedIds?: Set<string | number>;
  onToggleSelectId?: (id: string | number) => void;
  onToggleSelectAll?: (ids: (string | number)[]) => void;
  onBulkDelete?: () => void;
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
  selectedIds = new Set(),
  onToggleSelectId,
  onToggleSelectAll,
  onBulkDelete,
}: CatalogListProps) {
  // Fetch company ID
  const { isRealSuperAdmin } = useCompanyScope();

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
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">{product.name}</span>
              {product.status === 'draft' && (
                <Badge variant="outline" className="h-5 px-1.5 text-[9px] font-black border-amber-500/30 bg-amber-500/10 text-amber-600 uppercase">
                  Rascunho
                </Badge>
              )}
            </div>
            <span className="text-[10px] text-muted-foreground uppercase font-medium">{product.sku}</span>
          </div>
        );
      case 'material':
        return (
           <div className="flex flex-col">
              <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter opacity-70">Material</span>
              <span className="font-semibold text-foreground/80 text-xs">{product.material || '-'}</span>
           </div>
        );

      case 'wood_essence':
        const essenceLabel = product.essence_name || product.finish; 
        if (!essenceLabel) return <span className="text-muted-foreground text-xs text-center block">-</span>;

        return (
            <div className="flex flex-col items-start gap-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter opacity-70">Essência</span>
                <Badge variant="outline" className="h-5 px-1.5 text-[10px] font-bold border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 uppercase">
                    {essenceLabel}
                </Badge>
            </div>
        );

      case 'dims':
        // 1. Check for Unitary Items
        if (product.inventory_type === 'UNITARY') {
            return (
                <div className="flex flex-col gap-0.5 items-end">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter opacity-70">Unidade</span>
                    <Badge variant="secondary" className="font-mono text-[11px] font-bold h-5 px-2">
                        {product.uom || 'UN'}
                    </Badge>
                </div>
            );
        }

        // 2. Fallback for Dimensional Items (or legacy undefined types)
        // If really no dimensions, show dash
        const hasDimensions = product.thickness || product.width || product.length || product.height;
        if (!hasDimensions) return <span className="text-muted-foreground text-xs font-mono">-</span>;
        
        const schema = product.dimension_schema || 'general';
        const dimConfig = getDimensionConfig(schema);
        const formatDim = (v: number | string | undefined) => v ? Number(v).toFixed(1).replace('.', ',') : '0';

        // Calculate active dimensions first to generate dynamic label
        const activeDims = dimConfig.order
            .map(key => {
                const val = key === 'height' ? (product.thickness ?? product.height) : (product as unknown)[key];
                return { key, val };
            })
            .filter(d => d.val && d.val > 0);

        if (activeDims.length === 0) {
             // Check for variations fallback
             if (product.variations && product.variations.length > 0) {
                 return (
                    <div className="flex flex-col gap-0.5 min-w-[100px] items-end">
                         <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter opacity-70">Dimensões</span>
                         <HoverCard openDelay={200}>
                            <HoverCardTrigger>
                                <Badge variant="outline" className="cursor-help bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 transition-colors">
                                    {product.variations.length} Bitolas
                                </Badge>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-48 p-3" align="end">
                                <div className="space-y-2">
                                    <h4 className="text-xs font-bold uppercase text-muted-foreground">Variações Disponíveis</h4>
                                    <div className="grid gap-1">
                                        {product.variations.map((v, idx) => (
                                            <div key={idx} className="text-sm font-mono flex justify-between border-b last:border-0 border-border/50 pb-1 last:pb-0">
                                                <span>{v.thickness} x {v.width}</span>
                                                <span className="text-muted-foreground text-xs">cm</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </HoverCardContent>
                         </HoverCard>
                    </div>
                 );
             }
             return <span className="text-muted-foreground text-xs font-mono">-</span>;
        }

        // Dynamic Label: e.g. "E x L" or "C"
        const labelStr = activeDims.map(d => getDimensionAbbreviation(d.key, schema)).join('x');

        return (
          <div className="flex flex-col gap-0.5 min-w-[100px] items-end">
             <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter opacity-70">Dimensões ({labelStr})</span>
             <div className="flex items-center gap-1 font-mono text-[11px] font-bold text-foreground bg-muted/20 px-1.5 py-0.5 rounded-sm w-fit border border-border/20">
                {activeDims.map((d, i) => {
                     const { key, val } = d;
                     let valStr = formatDim(val);
                     
                     if (schema === 'pipes') {
                         if (key === 'width') {
                             const nominal = getNominalLabel(val);
                             valStr = nominal ? nominal.split(' ')[0] : `${Number(val).toFixed(1).replace('.', ',')}mm`;
                         } else if (key === 'length') valStr = `${(Number(val)/100).toFixed(2).replace('.', ',')}m`;
                         else if (key === 'height') valStr = `${Number(val).toFixed(1).replace('.', ',')}mm`;
                     }

                     return (
                        <div key={key} className="flex items-center">
                            <span className={key === 'length' ? "text-emerald-600 dark:text-emerald-400" : "text-primary"}>
                                {valStr}
                            </span>
                            {i < activeDims.length - 1 && (
                                <span className="text-muted-foreground/40 font-normal mx-1">×</span>
                            )}
                        </div>
                     );
                })}
                {schema !== 'pipes' && (
                    <div className="flex items-center gap-1 ml-0.5">
                        <span className="text-[9px] text-muted-foreground font-normal">cm</span>
                        <span className="text-[9px] text-muted-foreground/60">•</span>
                        <span className="text-[9px] text-foreground/70 font-bold">
                            {(() => {
                                const u = product.unit_of_measure;
                                if (u === 'M3') return 'm³';
                                if (u === 'M2') return 'm²';
                                if (u === 'M') return 'm';
                                return product.uom || 'un';
                            })()}
                        </span>
                    </div>
                )}
             </div>
          </div>
        );
      case 'height':
      case 'width':
      case 'length':
        const val = (product as unknown)[columnId];
        return (
          <div className="flex flex-col items-end w-full">
             <span className="font-mono text-xs font-bold">{val ? Number(val).toFixed(2).replace('.', ',') : '0,00'}</span>
             <span className="text-[9px] text-muted-foreground uppercase">cm</span>
          </div>
        );
      case 'stock':
        const isLow = product.current_quantity <= 5; 
        
        // Wrap in HoverCard for details
        return (
          <HoverCard openDelay={200}>
            <HoverCardTrigger asChild>
                <div className="flex items-center gap-2 cursor-help group/stock">
                    <span className={cn(
                    "font-bold transition-colors group-hover/stock:text-primary underline decoration-dotted decoration-primary/30 underline-offset-4",
                    isLow ? "text-destructive" : "text-foreground"
                    )}>
                    {product.current_quantity ? Number(product.current_quantity).toFixed(2) : '0.00'}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-normal lowercase">
                        {(() => {
                            const u = product.unit_of_measure;
                            if (u === 'M3') return 'm³';
                            if (u === 'M2') return 'm²';
                            if (u === 'M') return 'm';
                            return u || 'un';
                        })()}
                    </span>
                </div>
            </HoverCardTrigger>
            <HoverCardContent className="w-auto p-0" align="start">
                {/* Use effectiveCompanyId if available or derive/pass it. 
                    Using 'companyId' from props which comes from useCompanyScope in parent usually.
                    CatalogList receives 'companyId'.
                 */}
                {companyId && <StockLengthDetails productId={product.id} companyId={companyId} />}
            </HoverCardContent>
          </HoverCard>
        );
      case 'category':
        if (!product.category_name) return <span className="text-muted-foreground text-[10px]">-</span>;
        
        const catParts = product.category_name.split(' > ');
        const isRoot = catParts.length === 1;
        const leaf = catParts[catParts.length - 1];
        const parents = !isRoot ? catParts.slice(0, -1).join(' > ') : leaf;
        
        return (
          <div className="flex flex-col gap-0.5 w-full text-right items-end min-w-[120px]">
             {/* Path Header - Always visible to maintain rhythm */}
             <div className="w-full text-[9px] text-muted-foreground/80 uppercase tracking-tight border-b border-border/30 pb-0.5 mb-0.5 truncate bg-muted/15 px-1 rounded-sm leading-tight">
                {parents}
             </div>
             
             {/* Item Badge - Smaller font and height */}
             <div className="flex items-center justify-end gap-1 w-fit">
                <ChevronRight className="h-2.5 w-2.5 text-primary/30" />
                <Badge 
                    variant="secondary" 
                    className="bg-primary/5 text-primary border-primary/10 hover:bg-primary/5 px-1.5 h-4 text-[9px] font-bold leading-none"
                >
                    {leaf}
                </Badge>
             </div>
          </div>
        );
      case 'sellPrice':
      case 'price': // Legacy support
        return (
          <span className="font-bold text-emerald-600 dark:text-emerald-400">
            {product.sellPrice ? `R$ ${product.sellPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '-'}
          </span>
        );
      case 'costPrice':
        return (
          <span className="font-medium text-muted-foreground">
             {product.costPrice ? `R$ ${product.costPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '-'}
          </span>
        );
      case 'planing_surcharge_percent':
        return (
          <span className="text-xs font-medium">
             {product.planing_surcharge_percent ? `${product.planing_surcharge_percent}%` : '-'}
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
      case 'is_wood':
        return (
          <span className={cn(
            "text-xs font-semibold",
            product.is_wood ? "text-primary" : "text-muted-foreground"
          )}>
            {product.is_wood ? "Sim" : "Não"}
          </span>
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
        return (product as unknown)[columnId]?.toString() || '-';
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
                        <span className="font-bold text-sm">{product.current_quantity ? Number(product.current_quantity).toFixed(2) : '0.00'} <span className="text-[10px] font-normal">{product.unit_of_measure}</span></span>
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
    <>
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
                selectedIds: Array.from(selectedIds),
                onSelectionChange: (ids) => {
                    // This is for ModuleDataTable's internal selection handling
                    // We need to bridge it with our set
                    if (onToggleSelectAll) {
                        onToggleSelectAll(ids.map(id => id as string | number));
                    }
                }
            }}
            onRowClick={onView}
        />

        {/* Floating Bulk Actions Bar */}
        {selectedIds.size > 0 && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-background/90 backdrop-blur-2xl border border-primary/20 shadow-2xl rounded-2xl px-6 py-3 flex items-center gap-8 animate-in fade-in slide-in-from-bottom-8 duration-500">
            <div className="flex items-center gap-3 border-r border-border/40 pr-8">
               <div className="bg-primary text-primary-foreground text-[11px] font-black h-6 w-6 rounded-lg flex items-center justify-center shadow-lg shadow-primary/20 rotate-3">
                 {selectedIds.size}
               </div>
               <div className="flex flex-col">
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none">Produtos</span>
                  <span className="text-[10px] font-bold text-primary uppercase tracking-tight leading-none mt-1">Selecionados</span>
               </div>
            </div>
            
            <div className="flex items-center gap-4">
               <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => onToggleSelectAll?.([])} 
                className="h-9 px-4 text-[10px] font-bold uppercase tracking-widest hover:bg-muted/50 rounded-xl"
              >
                Desmarcar Todos
              </Button>
               
               <Separator orientation="vertical" className="h-6 opacity-30" />
               
               <Button 
                 variant="destructive" 
                 size="sm" 
                 className="h-10 px-6 font-black text-[10px] uppercase tracking-widest flex items-center gap-3 rounded-xl shadow-lg shadow-destructive/20 hover:scale-105 transition-all active:scale-95"
                 onClick={onBulkDelete}
               >
                 <Trash2 className="h-4 w-4" /> 
                 <span>Excluir Seleção</span>
               </Button>
            </div>
          </div>
        )}
    </>
  );
}
