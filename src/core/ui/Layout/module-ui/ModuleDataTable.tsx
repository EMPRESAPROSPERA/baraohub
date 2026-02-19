import React, { useState, useEffect, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useModuleTable } from "./ModuleTableContext";
import { Button } from "@/core/ui/library/button";
import { ChevronLeft, ChevronRight, ArrowUp, ArrowDown, Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { cn } from "@/core/ui/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/core/ui/library/tooltip";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { ModuleListContent } from "@/core/ui/Layout/ModuleListContent";
import { ModuleListEmptyState } from "@/core/ui/Layout/ModuleListEmptyState";

// Interface for configuring column styles
export interface ModuleTableColumnStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  uppercase?: boolean;
  fontSize?: 'xs' | 'sm' | 'base' | 'lg' | 'xl';
  align?: "left" | "center" | "right" | "justify";
  color?: string; // Optional: support custom colors later
}

// Interface para configuração de colunas
export interface ModuleTableColumn {
  id: string;
  label: React.ReactNode;
  visible?: boolean;
  width?: string;
  minWidth?: string;
  maxWidth?: string;
  // Legacy/Simple align (keeps compatibility)
  align?: "left" | "center" | "right";
  
  headerClassName?: string;
  cellClassName?: string;
  
  // New Advanced Styles
  headerStyle?: ModuleTableColumnStyle;
  cellStyle?: ModuleTableColumnStyle;
}

type ModuleColumnConfig = ModuleTableColumn;

interface ModuleDataTableProps<T> {
  data: T[];
  columns: ModuleTableColumn[];
  
  // Renderização Customizada
  renderCell: (itemId: string, item: T) => React.ReactNode;
  
  // Ordenação
  onSort?: (columnId: string) => void;
  sortColumn?: string | null;
  sortDirection?: "asc" | "desc";
  
  // Paginação
  page?: number;
  pageSize?: number;
  totalCount?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  
  // Seleção
  selection?: {
    selectedIds: (string | number)[];
    onSelectionChange: (ids: (string | number)[]) => void;
  };
  
  // Estados
  isLoading?: boolean;
  emptyState?: React.ReactNode;
  
  // Eventos
  onRowClick?: (item: T) => void;
  
  // Estilo
  density?: 'compact' | 'standard' | 'relaxed';
  headerHeight?: string;
  rowHeight?: string;
  
  className?: string;
}

export function ModuleDataTable<T extends { id: string | number }>({
  // ... (props remain the same)
  data,
  columns,
  renderCell,
  onSort,
  sortColumn,
  sortDirection,
  page = 1,
  pageSize = 50,
  totalCount = 0,
  onPageChange,
  onPageSizeChange,
  selection,
  isLoading,
  emptyState,
  onRowClick,
  density = 'standard',
  headerHeight,
  rowHeight,
  className,
}: ModuleDataTableProps<T>) {
  const tableContext = useModuleTable();

  // Auto-registrar colunas no contexto se disponível
  useEffect(() => {
    if (tableContext?.registerTable) {
       const configs = columns.map(c => ({
         id: c.id,
         label: typeof c.label === 'string' ? c.label : c.id,
         visible: c.visible !== false,
         width: c.width,
         required: c.id === 'actions' || c.id === 'selection'
       }));
       tableContext.registerTable({
         columns: configs,
         defaultColumns: configs
       });
    }
  }, [columns, tableContext?.registerTable]);

  // Usar colunas do contexto se disponíveis
  const displayColumns = useMemo(() => {
    let baseColumns = columns;
    if (tableContext?.columns?.length) {
       baseColumns = tableContext.columns.filter(c => c.visible).map(c => {
         const original = columns.find(oc => oc.id === c.id);
         return {
           ...original,
           ...c
         } as ModuleTableColumn;
       });
    } else {
       baseColumns = columns.filter(c => c.visible !== false);
    }
    
    return baseColumns;
  }, [columns, tableContext?.columns]);

  const visibleColumns = displayColumns;

  // Helper to resolve Tailwind classes from style object
  const getStyleClasses = (styleObj?: ModuleTableColumnStyle, defaultAlign?: string) => {
      const classes = [];
      const align = styleObj?.align || defaultAlign;
      
      if (align === 'center') classes.push('text-center justify-center');
      else if (align === 'right') classes.push('text-right justify-end');
      else if (align === 'justify') classes.push('text-justify');
      else classes.push('text-left justify-start');

      if (styleObj?.bold) classes.push('font-bold');
      if (styleObj?.italic) classes.push('italic');
      if (styleObj?.underline) classes.push('underline underline-offset-4');
      if (styleObj?.uppercase) classes.push('uppercase tracking-wider');

      if (styleObj?.fontSize === 'xs') classes.push('text-xs');
      else if (styleObj?.fontSize === 'sm') classes.push('text-sm');
      else if (styleObj?.fontSize === 'base') classes.push('text-base');
      else if (styleObj?.fontSize === 'lg') classes.push('text-lg');
      else if (styleObj?.fontSize === 'xl') classes.push('text-xl');
      
      return classes.join(' ');
  };

  const getColumnStyle = (col: ModuleTableColumn, isHeader: boolean = false) => {
    const style: React.CSSProperties = {};
    if (col.width) style.width = col.width;
    if (col.minWidth) style.minWidth = col.minWidth;
    if (col.maxWidth) style.maxWidth = col.maxWidth;
    
    const effectiveSettings = tableContext?.tableSettings;
    const isHeaderHeightFixed = effectiveSettings?.headerHeightMode === 'fixed';
    const isRowHeightFixed = effectiveSettings?.rowHeightMode === 'fixed';

    if (isHeader) {
      if (headerHeight || effectiveSettings?.headerHeight) style.height = headerHeight || effectiveSettings?.headerHeight;
      else if (density === 'compact') style.height = '32px';
      else if (density === 'relaxed') style.height = '48px';
    } else {
      if (rowHeight || effectiveSettings?.rowHeight) style.height = rowHeight || effectiveSettings?.rowHeight;
      else if (density === 'compact') style.height = '40px';
      else if (density === 'relaxed') style.height = '64px';
      
      if (effectiveSettings?.rowMinHeight) style.minHeight = effectiveSettings.rowMinHeight;
      if (effectiveSettings?.rowMaxHeight) style.maxHeight = effectiveSettings.rowMaxHeight;
      
      if (isRowHeightFixed) {
        style.overflow = 'hidden';
      }
    }

    // Suporte nativo para coluna de ações e seleção "Padrão Ouro"
    if (col.id === 'actions' || col.id === 'selection') {
      style.width = '48px';
      style.minWidth = '48px';
    }
    
    return style;
  };

  // Cálculo de Pinos (Freeze Columns)
  const pinnedInfo = useMemo(() => {
    const pinnedId = tableContext?.tableSettings?.pinnedUntilId;
    if (!pinnedId) return { ids: [], offsets: {} };

    const ids: string[] = [];
    const offsets: Record<string, string> = {};
    let currentOffset = selection ? 48 : 0;

    for (const col of visibleColumns) {
      ids.push(col.id);
      offsets[col.id] = `${currentOffset}px`;
      
      // Tenta parsear largura fixa para o próximo offset
      const w = col.width || '150px';
      const numericWidth = parseInt(w);
      currentOffset += isNaN(numericWidth) ? 150 : numericWidth;

       if (col.id === pinnedId) break;
    }

    return { ids, offsets };
  }, [visibleColumns, tableContext?.tableSettings?.pinnedUntilId, selection]);

  const isAllSelected = data.length > 0 && selection?.selectedIds.length === data.length;
  const isSomeSelected = selection?.selectedIds.length ? (selection.selectedIds.length < data.length) : false;

  const handleSelectAll = () => {
    if (!selection) return;
    if (isAllSelected) {
      selection.onSelectionChange([]);
    } else {
      selection.onSelectionChange(data.map(item => item.id));
    }
  };

  const handleSelectRow = (id: string | number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selection) return;
    const isSelected = selection.selectedIds.includes(id);
    if (isSelected) {
      selection.onSelectionChange(selection.selectedIds.filter(rowId => rowId !== id));
    } else {
      selection.onSelectionChange([...selection.selectedIds, id]);
    }
  };

  if (!isLoading && data.length === 0 && emptyState) {
    return (
      <ModuleListContent className={className}>
        {emptyState}
      </ModuleListContent>
    );
  }

  if (!isLoading && data.length === 0) {
    return (
      <ModuleListContent className={className}>
        <ModuleListEmptyState
          title="Nenhum registro encontrado"
          description="Não há dados para exibir com os filtros atuais."
          showAction={false}
        />
      </ModuleListContent>
    );
  }

  return (
    <ModuleListContent className={cn(className, "relative")}>
      <ScrollArea className="flex-1 w-full min-h-0">
        <TooltipProvider>
          <div className="relative w-full min-w-full pb-14">
              <table className="min-w-full caption-bottom text-sm border-collapse table-auto border-spacing-0">
              <TableHeader className="sticky top-0 z-40 bg-muted/95 backdrop-blur-md shadow-sm border-b border-border/40">
                  <TableRow className={cn(
                    "hover:bg-transparent border-b border-border/50",
                    density === 'compact' && "h-8",
                    density === 'standard' && "h-10",
                    density === 'relaxed' && "h-12"
                  )}>
                  {/* Seletor de Massa */}
                  {selection && (
                    <TableHead className="w-[48px] min-w-[48px] px-0 border-r border-border/40 text-center sticky left-0 z-50 p-0 bg-muted/95 backdrop-blur-md shadow-[4px_0_12px_-4px_rgba(0,0,0,0.1)]">
                      <div 
                        className="flex items-center justify-center w-full h-full cursor-pointer hover:bg-muted/80 transition-colors"
                        onClick={handleSelectAll}
                      >
                         <div className={cn(
                            "w-4 h-4 rounded-full border-2 transition-all duration-300 flex items-center justify-center",
                            isAllSelected 
                                ? "bg-primary border-primary scale-110 shadow-sm" 
                                : isSomeSelected
                                    ? "bg-primary/50 border-primary/50"
                                    : "border-muted-foreground/30 bg-transparent group-hover:border-primary/50"
                         )}>
                            {isAllSelected && <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full" />}
                            {isSomeSelected && !isAllSelected && <div className="w-1.5 h-1.5 bg-primary-foreground/80 rounded-full" />}
                         </div>
                      </div>
                    </TableHead>
                  )}

                  {visibleColumns.map((col, index) => {
                      const isActions = col.id === 'actions';
                      const isPinned = pinnedInfo.ids.includes(col.id);
                      const pinOffset = pinnedInfo.offsets[col.id] || "0px";

                      return (
                        <TableHead
                        key={col.id}
                        className={cn(
                            "border-r border-border/40 h-10 font-bold text-[10px] uppercase tracking-wider text-muted-foreground transition-all select-none",
                            index === visibleColumns.length - 1 && "border-r-0",
                            onSort && !isActions ? "cursor-pointer hover:text-foreground hover:bg-muted/50" : "",
                            col.align === "center" && "text-center",
                            col.align === "right" && "text-right",
                             isActions && "sticky right-0 p-0 bg-muted/95 backdrop-blur-md z-50 shadow-[-4px_0_12px_-4px_rgba(0,0,0,0.1)] border-l border-border/50",
                             isPinned && "sticky left-0 z-50 bg-muted/95 backdrop-blur-md border-r border-border/50 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.1)]",
                            col.headerClassName
                        )}
                        style={{
                            ...getColumnStyle(col, true),
                            left: isPinned ? pinOffset : undefined
                        }}
                        onClick={() => {
                            if (onSort && !isActions) {
                              onSort(col.id);
                            }
                        }}
                        >
                        <div className={cn("flex items-center gap-1 w-full h-full", 
                            col.align === "center" && "justify-center",
                            col.align === "right" && "justify-end",
                            isActions && "px-2"
                        )}>
                            <span>{isActions ? "" : col.label}</span>
                            {!isActions && sortColumn === col.id && (
                            <div className="flex items-center justify-center w-4">
                                {sortDirection === "asc" ? (
                                <ArrowUp className="h-3 w-3 text-primary" />
                                ) : (
                                <ArrowDown className="h-3 w-3 text-primary" />
                                )}{" "}
                            </div>
                            )}
                        </div>
                        </TableHead>
                      );
                  })}
                  </TableRow>
              </TableHeader>
              <TableBody>
                  {isLoading ? (
                  <TableRow>
                      <TableCell colSpan={visibleColumns.length + (selection ? 1 : 0)} className="h-24 text-center">
                      <div className="flex items-center justify-center gap-2 text-muted-foreground">
                          <Loader2 className="animate-spin h-5 w-5" /> <span>Carregando dados...</span>
                      </div>
                      </TableCell>
                  </TableRow>
                  ) : (
                  data.map((item, index) => (
                      <TableRow
                      key={item.id}
                      className={cn(
                          "group transition-all duration-200 border-b border-border/40 last:border-0 even:bg-muted/[0.03]",
                           onRowClick && "cursor-pointer",
                           "hover:bg-primary/[0.04]",
                           selection?.selectedIds.includes(item.id) && "bg-primary/[0.08] hover:bg-primary/[0.12]",
                           density === 'compact' && "h-10",
                           density === 'standard' && "h-14",
                           density === 'relaxed' && "h-20",
                           // Add extra padding to the last row to ensure it's fully visible above footer if needed
                           index === data.length - 1 && "border-b-0"
                       )}
                      onClick={() => onRowClick?.(item)}
                      >
                      {/* Checkbox de Seleção */}
                      {selection && (
                        <TableCell className="w-[48px] min-w-[48px] px-0 border-r border-border/40 text-center sticky left-0 z-20 p-0 bg-background/95 backdrop-blur-md transition-colors group-hover:bg-muted/50">
                          <div 
                            className="flex items-center justify-center w-full h-full cursor-pointer py-3"
                            onClick={(e) => handleSelectRow(item.id, e)}
                          >
                             <div className={cn(
                                "w-4 h-4 rounded-full border-2 transition-all duration-300 flex items-center justify-center",
                                selection.selectedIds.includes(item.id)
                                    ? "bg-primary border-primary scale-110 shadow-sm"
                                    : "border-muted-foreground/30 bg-transparent hover:border-primary/50"
                             )}>
                                {selection.selectedIds.includes(item.id) && (
                                    <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full" />
                                )}
                             </div>
                          </div>
                        </TableCell>
                      )}

                      {visibleColumns.map((col, index) => {
                          const isActions = col.id === 'actions';
                          const isPinned = pinnedInfo.ids.includes(col.id);
                          const pinOffset = pinnedInfo.offsets[col.id] || "0px";

                          const cellStyleClasses = getStyleClasses(col.cellStyle, col.align);
                          
                          return (
                            <TableCell
                            key={col.id}
                            className={cn(
                                "border-r border-border/40 py-2 px-3 align-middle transition-colors",
                                index === visibleColumns.length - 1 && "border-r-0",
                                // Legacy align (remove conflicts if overridden)
                                // col.align === "center" && "text-center", 
                                // col.align === "right" && "text-right",
                                isActions && "sticky right-0 p-0 border-l border-border/50 bg-gradient-to-l from-background/95 via-background/95 to-transparent z-10",
                                isPinned && "sticky left-0 z-20 bg-background/95 backdrop-blur-md border-r border-border/40 group-hover:bg-muted/50",
                                col.cellClassName,
                                cellStyleClasses // Inject dynamic classes
                            )}
                            style={{
                                ...getColumnStyle(col),
                                left: isPinned ? pinOffset : undefined
                            }}
                            >
                            {renderCell(col.id, item)}
                            </TableCell>
                          );
                      })}
                      </TableRow>
                  ))
                  )}
              </TableBody>
              </table>
          </div>
        </TooltipProvider>
    </ScrollArea>
      {/* Footer Padrão Ouro - Moved Outside ScrollArea for Sticky behavior */}
      <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4 py-3 sm:py-0 sm:h-14 px-6 border-t border-border/40 transition-colors absolute bottom-0 left-0 right-0 bg-background/80 backdrop-blur-md z-30 shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.1)]">
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
          <span className="opacity-60">Mostrando</span>{" "}
          <span className="text-foreground">{data.length > 0 ? ((page - 1) * pageSize) + 1 : 0}</span>{" "}
          <span className="opacity-60">a</span>{" "}
          <span className="text-foreground">{Math.min(page * pageSize, totalCount)}</span>{" "}
          <span className="opacity-60">de</span>{" "}
          <span className="text-foreground font-bold">{totalCount}</span>{" "}
          <span className="opacity-60 text-xs uppercase ml-1">itens</span>
        </span>

        <div className="flex items-center gap-4">
          {onPageSizeChange && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-medium text-muted-foreground uppercase opacity-60">Por página:</span>
              <Select
                value={pageSize === -1 ? 'all' : pageSize.toString()}
                onValueChange={(value) => {
                  const newPageSize = value === 'all' ? -1 : parseInt(value);
                  onPageSizeChange(newPageSize);
                }}
              >
                <SelectTrigger className="h-7 w-16 text-[10px] font-bold border-border/20 bg-background/30 hover:bg-background/50 transition-all uppercase tracking-tight">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-border/40 shadow-xl bg-background/95 backdrop-blur-sm">
                  <SelectItem value="10" className="text-[10px] font-medium uppercase">10</SelectItem>
                  <SelectItem value="20" className="text-[10px] font-medium uppercase">20</SelectItem>
                  <SelectItem value="50" className="text-[10px] font-medium uppercase">50</SelectItem>
                  <SelectItem value="100" className="text-[10px] font-medium uppercase">100</SelectItem>
                  <SelectItem value="all" className="text-[10px] font-medium uppercase">Todos</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange && onPageChange(page - 1)}
            disabled={page <= 1}
            className="h-7 w-7 p-0 border-border/40 bg-background/50 hover:bg-background hover:shadow-sm transition-all"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
          
          <div className="flex items-center px-3 h-7 bg-background/30 rounded-md border border-border/20">
            <span className="text-[10px] font-bold uppercase tracking-tight">
              Página <span className="text-primary">{page}</span>{" "}
              <span className="text-muted-foreground/60 mx-1">/</span>{" "}
              {Math.ceil(totalCount / pageSize) || 1}
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange && onPageChange(page + 1)}
            disabled={page * pageSize >= totalCount}
            className="h-7 w-7 p-0 border-border/40 bg-background/50 hover:bg-background hover:shadow-sm transition-all"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  </ModuleListContent>
);
}
