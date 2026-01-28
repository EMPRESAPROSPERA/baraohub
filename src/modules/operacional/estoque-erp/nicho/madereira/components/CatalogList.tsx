import { useState, useEffect } from "react";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { Card, CardContent } from "@/core/ui/library/card";
import { Pencil, Trash2, Plus, HelpCircle, MoreVertical, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from "lucide-react";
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
import { CatalogSettings, ColumnConfig, DEFAULT_COLUMNS } from "./CatalogSettings";
import { ModuleDataTable, ModuleTableColumn } from "@/core/ui/Layout/module-ui/ModuleDataTable";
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
  onDelete: (id: string) => void;
  onAddToQuote?: (product: CatalogItem) => void;
  // External control for columns
  columns?: ColumnConfig[];
  onSaveColumns?: (columns: ColumnConfig[]) => void;
  // Sorting
  onSort?: (columnId: string) => void;
  sortColumn?: string | null;
  sortDirection?: 'asc' | 'desc';
  // Pagination
  page?: number;
  totalCount?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  isLoading?: boolean;
}

export function CatalogList({
  products,
  viewMode,
  onEdit,
  onDelete,
  onAddToQuote,
  columns: propColumns,
  onSaveColumns,
  onSort,
  sortColumn,
  sortDirection,
  page = 1,
  totalCount = 0,
  pageSize = 50,
  onPageChange,
  isLoading,
}: CatalogListProps) {
  // Fetch company ID
  const { data: companyData, isRealSuperAdmin } = useCompanyScope();

  // Internal state for columns, initialized with default
  const [internalColumns, setInternalColumns] = useState<ColumnConfig[]>(DEFAULT_COLUMNS);

  // Computed columns to use
  const columns = propColumns || internalColumns;

  // Load settings from DB on mount
  useEffect(() => {
    async function loadSettings() {
      if (!companyData.companyId) return;

      try {
        const { data, error } = await supabase
          .from('mod_stock_field_settings')
          .select('settings')
          .eq('hub_company_id', companyData.companyId)
          .single();

        if (data?.settings?.columns) {
           // Merge saved visibility with default columns
           const savedCols = data.settings.columns as ColumnConfig[];
           const mergedColumns = DEFAULT_COLUMNS.map(defCol => {
               const saved = savedCols.find(s => s.id === defCol.id);
               if (saved) {
                   return { ...defCol, visible: saved.visible, width: saved.width || defCol.width };
               }
               return defCol;
           });
           setInternalColumns(mergedColumns);
        }
      } catch (err) {
        console.error("Error loading column settings:", err);
      }
    }

    loadSettings();

    // Listen for updates from Settings Tab
    const handleUpdate = () => loadSettings();
    window.addEventListener('stock-settings-updated', handleUpdate);
    return () => window.removeEventListener('stock-settings-updated', handleUpdate);
  }, [companyData.companyId]);

  const handleSaveColumns = async (newCols: ColumnConfig[]) => {
      // If external handler provided, use it (though we are moving away from this)
      if (onSaveColumns) {
         onSaveColumns(newCols);
         return;
      }

      // Optimistic update
      setInternalColumns(newCols);

      if (!companyData.companyId) return;

      // Save to DB
      try {
        const payload = {
            columns: newCols.map(c => ({ id: c.id, visible: c.visible, width: c.width }))
        };

        await supabase
            .from('mod_stock_field_settings')
            .upsert({ 
                hub_company_id: companyData.companyId,
                settings: payload 
            }, { onConflict: 'hub_company_id' });
            
      } catch (err) {
          console.error("Error saving columns:", err);
      }
  };

  const formatCurrency = (value?: number) => {
    if (value === undefined || value === null) return '-';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDimensions = (item: CatalogItem) => {
    if (item.height || item.width || item.length) {
      const parts = [];
      if (item.height) parts.push(`A:${item.height}`);
      if (item.width) parts.push(`L:${item.width}`);
      if (item.length) parts.push(`C:${item.length}`);
      return parts.join(' x ');
    }
    return item.legacy_dims || '-';
  };

  const getStockStatus = (quantity: number) => {
    if (quantity === 0) return { label: 'Sem Estoque', variant: 'destructive' as const };
    if (quantity <= 5) return { label: 'Baixo', variant: 'secondary' as const }; 
    return { label: 'OK', variant: 'default' as const };
  };

  const getColumnWidth = (col: ColumnConfig) => {
    if (col.id === 'actions') return { width: '40px' };
    // If user manually set a width, respect it
    if (col.width) return { width: col.width, minWidth: col.width };
    
    // Main column gets flexibility
    if (col.id === 'name') return { minWidth: '200px', maxWidth: '400px' };
    
    // Others: Let content define width, but ensure minimum for header + arrow
    // 'auto' works best with table-auto and whitespace-nowrap headers
    return { minWidth: 'max-content' }; 
  };

  const renderHeader = (col: ColumnConfig) => {
      let helpText = "";
      let displayLabel = col.label;

      // Abbreviation Map
      switch (col.id) {
          case 'sku':
              helpText = "Stock Keeping Unit - Identificador único";
              break;
          case 'supplier_code':
              displayLabel = "Ref. Forn.";
              helpText = "Código referência do fornecedor";
              break;
          case 'ncm':
              helpText = "Nomenclatura Comum do Mercosul";
              break;
          case 'unit_of_measure':
              displayLabel = "Unid.";
              break;
          case 'costPrice':
              displayLabel = "Custo";
              break;
          case 'sellPrice':
              displayLabel = "Venda";
              break;
          case 'current_quantity':
              displayLabel = "Estoque";
              break;
          case 'width':
             displayLabel = "Larg.";
             break;
          case 'height':
             displayLabel = "Alt.";
             break;
          case 'length':
             displayLabel = "Comp.";
             break;
          case 'processing_type':
             displayLabel = "Processamento";
             break;
          case 'planing_surcharge_percent':
             displayLabel = "Emparelhado";
             helpText = "Acréscimo para emparelhamento (%)";
             break;
      }

      return (
        <Tooltip delayDuration={300}>
            <TooltipTrigger asChild>
                <div className="flex items-center justify-center gap-1 w-full h-full relative cursor-help group pr-4">
                    <span className="whitespace-nowrap z-10">{displayLabel}</span>
                    {sortColumn === col.id && (
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center justify-center w-4">
                            {sortDirection === 'asc' 
                                ? <ArrowUp className="h-3 w-3 text-primary" /> 
                                : <ArrowDown className="h-3 w-3 text-primary" />
                            }
                        </div>
                    )}
                </div>
            </TooltipTrigger>
            <TooltipContent className="z-[1000]" side="top">
                <p className="font-semibold">{col.label}</p>
                {helpText && <p className="text-xs text-muted-foreground">{helpText}</p>}
            </TooltipContent>
        </Tooltip>
      );
  };

  const renderCell = (colId: string, product: CatalogItem) => {
    switch (colId) {
        case 'sku':
            return <div className="text-xs font-medium">{product.sku}</div>;
        case 'id':
            return <div className="text-xs text-muted-foreground truncate" title={product.id}>{product.id.substring(0, 8)}...</div>;
        case 'tags':
            return (
                <div className="flex gap-1 flex-wrap justify-center">
                    {product.tags && product.tags.map(t => (
                        <Badge key={t} variant="secondary" className="text-[10px] h-4 px-1">{t}</Badge>
                    ))}
                    {!product.tags?.length && <div className="text-center w-full">-</div>}
                </div>
            );
        case 'name':
            const stockStatus = getStockStatus(product.current_quantity);
            return (
                <div className="text-left">
                  <div className="font-medium text-sm">{product.name}</div>
                  <div className="flex gap-1 flex-wrap mt-1">
                      <Badge variant="outline" className="text-[10px] h-4">{stockStatus.label}</Badge>
                  </div>
                </div>
            );
        case 'description':
            return <div className="text-xs text-muted-foreground truncate max-w-[250px]" title={product.description}>{product.description || '-'}</div>;
        case 'category':
            return <div className="text-xs text-muted-foreground">{product.category_name || <div className="text-center">-</div>}</div>;
        case 'material':
            return <div className="text-xs text-muted-foreground">{product.material || <div className="text-center">-</div>}</div>;
        case 'dims':
            const dims = formatDimensions(product);
             // Tooltip logic for dimensions
             // If long, truncate. 
             const isLong = dims.length > 20;
             return (
                 <div className="text-xs text-muted-foreground text-center">
                     {dims !== '-' ? (
                         <TooltipProvider>
                             <Tooltip>
                                 <TooltipTrigger asChild>
                                     <span className={cn("inline-block", isLong && "truncate max-w-[120px] cursor-help decoration-dotted underline decoration-muted-foreground/30 underline-offset-2")}>
                                         {dims}
                                     </span>
                                 </TooltipTrigger>
                                 {isLong && (
                                     <TooltipContent>
                                         <p className="font-semibold text-xs">Dimensões Completas:</p>
                                         <p>{dims}</p>
                                     </TooltipContent>
                                 )}
                             </Tooltip>
                         </TooltipProvider>
                     ) : '-'}
                 </div>
             );
        case 'length':
            return <div className="text-xs text-muted-foreground text-center">{product.length || '-'}</div>;
        case 'width':
            return <div className="text-xs text-muted-foreground text-center">{product.width || '-'}</div>;
        case 'height':
            return <div className="text-xs text-muted-foreground text-center">{product.height || '-'}</div>;
        case 'processing_type':
            // Fallback to 'finish' (legacy) if processing_type is empty
            const displayValue = product.processing_type 
              ? (PRODUCT_PROCESSING_TYPE_LABELS[product.processing_type as ProductProcessingType] || product.processing_type)
              : product.finish;
            
            return <div className="text-xs text-muted-foreground">{displayValue || <div className="text-center">-</div>}</div>;
        case 'supplier_code':
             return <div className="text-xs text-muted-foreground">{product.supplier_code || <div className="text-center">-</div>}</div>;
        case 'ncm':
             return <div className="text-xs text-muted-foreground">{product.ncm || <div className="text-center">-</div>}</div>;
        case 'unit_of_measure':
             return <div className="text-xs text-muted-foreground text-center">{product.unit_of_measure || '-'}</div>;
        case 'costPrice':
             return <div className="text-xs font-medium">{formatCurrency(product.costPrice)}</div>;
        case 'sellPrice':
             return <div className="text-xs font-medium text-green-600">{formatCurrency(product.sellPrice)}</div>;
        case 'current_quantity':
             return (
              <div className={cn("font-medium tabular-nums text-center", product.current_quantity === 0 && "text-destructive")}>
                  {product.current_quantity} <span className="text-xs font-normal text-muted-foreground">{product.unit_of_measure}</span>
              </div>
             );
        case 'planing_surcharge_percent':
             return (
               <div className="text-xs text-center text-muted-foreground">
                 {product.planing_surcharge_percent ? `${product.planing_surcharge_percent}%` : '-'}
               </div>
             );
        case 'actions':
             return (
                <div className="flex items-center justify-center relative group/actions">
                  {/* Expanded Actions - Positioned Absolute to the left */}
                   <div className="absolute right-full top-1/2 -translate-y-1/2 flex items-center gap-1 pr-2 opacity-0 pointer-events-none translate-x-4 scale-75 group-hover/actions:opacity-100 group-hover/actions:pointer-events-auto group-hover/actions:translate-x-0 group-hover/actions:scale-100 transition-all duration-300 origin-right">
                      <div className="flex items-center gap-1 bg-background/95 backdrop-blur-sm border border-border/40 shadow-lg rounded-full p-1 pl-2">
                        {/* Edit */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-7 w-7 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground"
                                    onClick={(e) => { e.stopPropagation(); onEdit(product); }}
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Editar</TooltipContent>
                        </Tooltip>

                        {/* Add to Quote */}
                        {onAddToQuote && (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-7 w-7 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground"
                                        onClick={(e) => { e.stopPropagation(); onAddToQuote(product); }}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>Orçar</TooltipContent>
                            </Tooltip>
                        )}

                        {/* Delete */}
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-7 w-7 rounded-full text-destructive hover:bg-red-600 dark:hover:bg-red-500 hover:text-white transition-colors"
                                    onClick={(e) => { e.stopPropagation(); onDelete(product.id); }}
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Excluir</TooltipContent>
                        </Tooltip>
                      </div>
                   </div>

                    {/* Trigger Icon */}
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full p-0 text-muted-foreground group-hover/actions:text-primary hover:bg-primary/10 transition-all duration-300">
                      <span className="sr-only">Ações</span>
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                </div>
             );
        default:
            return null;
    }
  };

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {products.map((product) => {
          const stockStatus = getStockStatus(product.current_quantity);
          const dimensions = formatDimensions(product);
          
          return (
            <Card key={product.id} className="relative group mp-glass-card-hover-safe border-none shadow-md overflow-hidden transition-all duration-500">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <h3 className="font-medium text-sm truncate pr-2">{product.name}</h3>
                    <Badge variant={stockStatus.variant}>{stockStatus.label}</Badge>
                  </div>
                  
                  <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                  
                  {product.category_name && (
                    <p className="text-xs text-muted-foreground">{product.category_name}</p>
                  )}

                  {product.tags && product.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                        {product.tags.map(t => (
                            <Badge key={t} variant="secondary" className="text-[10px] px-1 h-4">{t}</Badge>
                        ))}
                    </div>
                  )}
                  
                  <div className="grid grid-cols-2 gap-1 mt-2">
                      {product.material && (
                        <p className="text-xs text-muted-foreground">
                            <span className="font-semibold">Mat:</span> {product.material}
                        </p>
                      )}
                      
                      {dimensions !== '-' && (
                        <p className="text-xs text-muted-foreground">
                             <span className="font-semibold">Dim:</span> {dimensions}
                        </p>
                      )}

                      {(product.processing_type || product.finish) && (
                        <p className="text-xs text-muted-foreground col-span-2">
                             <span className="font-semibold">Proc:</span> {product.processing_type ? (PRODUCT_PROCESSING_TYPE_LABELS[product.processing_type as ProductProcessingType] || product.processing_type) : product.finish}
                        </p>
                      )}
                  </div>
                  
                  <div className="flex items-center justify-between pt-4 border-t mt-2">
                    <div>
                      <p className="text-sm font-medium">
                        {product.current_quantity} {product.unit_of_measure || 'un'}
                      </p>
                    </div>
                    
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(product)}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      {onAddToQuote && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onAddToQuote(product)}
                          title="Orçamento"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(product.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  // Transform columns for ModuleDataTable
  const tableColumns: ModuleTableColumn[] = columns.map(col => {
      let displayLabel: React.ReactNode = col.label;
      let helpText = "";
      
      // Abbreviation/Help Text Logic
      switch (col.id) {
          case 'sku': helpText = "Stock Keeping Unit - Identificador único"; break;
          case 'supplier_code': displayLabel = "Ref. Forn."; helpText = "Código referência do fornecedor"; break;
          case 'ncm': helpText = "Nomenclatura Comum do Mercosul"; break;
          case 'unit_of_measure': displayLabel = "Unid."; break;
          case 'costPrice': displayLabel = "Custo"; break;
          case 'sellPrice': displayLabel = "Venda"; break;
          case 'current_quantity': displayLabel = "Estoque"; break;
          case 'width': displayLabel = "Larg."; break;
          case 'height': displayLabel = "Alt."; break;
          case 'length': displayLabel = "Comp."; break;
          case 'processing_type': displayLabel = "Processamento"; break;
          case 'planing_surcharge_percent': displayLabel = "Emparelhado"; helpText = "Acréscimo para emparelhamento (%)"; break;
      }

      // Wrap in Tooltip if needed
      if (helpText) {
          displayLabel = (
            <Tooltip delayDuration={300}>
                <TooltipTrigger asChild>
                    <span className="cursor-help decoration-dotted underline decoration-muted-foreground/30 underline-offset-2">{displayLabel}</span>
                </TooltipTrigger>
                <TooltipContent side="top">
                    {helpText}
                </TooltipContent>
            </Tooltip>
          );
      }

      const isActions = col.id === 'actions';

      return {
          id: col.id,
          label: displayLabel,
          visible: col.visible,
          width: col.width,
          align: ['costPrice', 'sellPrice', 'name'].includes(col.id) ? 'left' : (isActions ? 'center' : 'center'),
          headerClassName: isActions ? "sticky right-0 w-[40px] p-0 bg-muted/80 backdrop-blur-md z-30 shadow-[-4px_0_12px_-4px_rgba(0,0,0,0.1)] border-l border-border/50" : undefined,
          cellClassName: isActions ? "sticky right-0 w-[40px] p-0 border-l border-border/50 bg-gradient-to-l from-background/95 via-background/95 to-transparent z-20" : undefined,
      };
  });

  // List View
  return (
    <div className="flex flex-col w-full flex-1 min-h-0 bg-transparent">
        {isRealSuperAdmin && !onSaveColumns && (
             <div className="flex justify-end mb-2 px-2">
                 <CatalogSettings columns={columns} onSave={handleSaveColumns} defaultColumns={DEFAULT_COLUMNS} />
             </div>
        )}
        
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
            isLoading={isLoading}
        />
    </div>
  );
}
