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

// Interface para configuração de colunas
export interface ModuleTableColumn {
  id: string;
  label: React.ReactNode;
  visible?: boolean;
  width?: string;
  minWidth?: string;
  maxWidth?: string;
  align?: "left" | "center" | "right";
  headerClassName?: string;
  cellClassName?: string;
}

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
  
  className?: string;
}

export function ModuleDataTable<T extends { id: string | number }>({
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

  const getColumnStyle = (col: ModuleTableColumn, isHeader: boolean = false) => {
    const style: React.CSSProperties = {};
    if (col.width) style.width = col.width;
    if (col.minWidth) style.minWidth = col.minWidth;
    if (col.maxWidth) style.maxWidth = col.maxWidth;
    
    // Suporte nativo para coluna de ações "Padrão Ouro"
    if (col.id === 'actions') {
      style.width = '48px';
      style.minWidth = '48px';
    }
    
    return style;
  };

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
    <ModuleListContent className={className}>
      <ScrollArea className="flex-1 w-full min-h-0">
        <TooltipProvider>
          <div className="relative w-full min-w-full">
              <table className="min-w-full caption-bottom text-sm border-collapse table-auto border-spacing-0">
              <TableHeader className="sticky top-0 z-20 bg-muted/80 backdrop-blur-md shadow-sm border-b border-border/40">
                  <TableRow className="hover:bg-transparent border-b border-border/50">
                  {/* Seletor de Massa */}
                  {selection && (
                    <TableHead className="w-10 px-3 border-r border-border/40 text-center">
                      <div className="flex items-center justify-center">
                        <input 
                          type="checkbox" 
                          className="h-3.5 w-3.5 rounded border-border/40 accent-primary"
                          checked={isAllSelected}
                          ref={el => el && (el.indeterminate = isSomeSelected)}
                          onChange={handleSelectAll}
                        />
                      </div>
                    </TableHead>
                  )}

                  {visibleColumns.map((col, index) => {
                      const isActions = col.id === 'actions';
                      return (
                        <TableHead
                        key={col.id}
                        className={cn(
                            "border-r border-border/40 h-10 font-bold text-[10px] uppercase tracking-wider text-muted-foreground transition-all select-none",
                            index === visibleColumns.length - 1 && "border-r-0",
                            onSort && !isActions ? "cursor-pointer hover:text-foreground hover:bg-muted/50" : "",
                            col.align === "center" && "text-center",
                            col.align === "right" && "text-right",
                            isActions && "sticky right-0 p-0 bg-muted/90 backdrop-blur-md z-30 shadow-[-4px_0_12px_-4px_rgba(0,0,0,0.1)] border-l border-border/50",
                            col.headerClassName
                        )}
                        style={getColumnStyle(col, true)}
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
                  data.map((item) => (
                      <TableRow
                      key={item.id}
                      className={cn(
                          "group transition-all duration-200 border-b border-border/40 last:border-0 even:bg-muted/[0.03]",
                          onRowClick && "cursor-pointer",
                          "hover:bg-primary/[0.04]",
                          selection?.selectedIds.includes(item.id) && "bg-primary/[0.08] hover:bg-primary/[0.12]"
                      )}
                      onClick={() => onRowClick?.(item)}
                      >
                      {/* Checkbox de Seleção */}
                      {selection && (
                        <TableCell className="w-10 px-3 border-r border-border/40 text-center">
                          <div className="flex items-center justify-center">
                            <input 
                              type="checkbox" 
                              className="h-3.5 w-3.5 rounded border-border/40 accent-primary cursor-pointer"
                              checked={selection.selectedIds.includes(item.id)}
                              onClick={(e) => handleSelectRow(item.id, e)}
                              onChange={() => {}} // Controlled via onClick for better stopPropagation
                            />
                          </div>
                        </TableCell>
                      )}

                      {visibleColumns.map((col, index) => {
                          const isActions = col.id === 'actions';
                          return (
                            <TableCell
                            key={col.id}
                            className={cn(
                                "border-r border-border/40 py-2 px-3 align-middle transition-colors",
                                index === visibleColumns.length - 1 && "border-r-0",
                                col.align === "center" && "text-center",
                                col.align === "right" && "text-right",
                                isActions && "sticky right-0 p-0 border-l border-border/50 bg-gradient-to-l from-background/95 via-background/95 to-transparent z-10",
                                col.cellClassName
                            )}
                            style={getColumnStyle(col)}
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

      {/* Footer Padrão Ouro */}
      <div className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4 py-3 px-6 border-t bg-muted/20 transition-colors rounded-b-lg">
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
