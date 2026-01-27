import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Badge } from "@/core/ui/library/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useDebounce } from "@/core/hooks/useDebounce";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowUp, ArrowDown, RotateCw, ChevronLeft, ChevronRight, Filter, Download, MoreVertical, List, LayoutGrid, AlertTriangle } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";

interface StockMovementsTableProps {
  companyId: string;
  defaultTypeFilter?: string;
  // Props para controle externo quando usado como componente interno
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
}

export const StockMovementsTable = ({ 
  companyId, 
  defaultTypeFilter,
  pageSize: externalPageSize,
  onPageSizeChange,
  isFiltersOpen: externalIsFiltersOpen,
  onFiltersOpenChange,
  productFilter: externalProductFilter,
  onProductFilterChange,
  typeFilter: externalTypeFilter,
  onTypeFilterChange,
  dateFrom: externalDateFrom,
  onDateFromChange,
  dateTo: externalDateTo,
  onDateToChange,
  referenceFilter: externalReferenceFilter,
  onReferenceFilterChange,
}: StockMovementsTableProps) => {
  const [page, setPage] = useState(1);
  const [internalPageSize, setInternalPageSize] = useState(50);
  const [internalIsFiltersOpen, setInternalIsFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [internalProductFilter, setInternalProductFilter] = useState('all');
  const [internalTypeFilter, setInternalTypeFilter] = useState(defaultTypeFilter || 'all');
  const [internalDateFrom, setInternalDateFrom] = useState('');
  const [internalDateTo, setInternalDateTo] = useState('');
  const [internalReferenceFilter, setInternalReferenceFilter] = useState('');

  // Usar props externas se fornecidas, caso contrário usar estados internos
  const pageSize = externalPageSize ?? internalPageSize;
  const setPageSize = onPageSizeChange 
    ? (size: number) => { setInternalPageSize(size); onPageSizeChange(size); }
    : setInternalPageSize;
  const isFiltersOpen = externalIsFiltersOpen ?? internalIsFiltersOpen;
  const setIsFiltersOpen = onFiltersOpenChange
    ? (open: boolean) => { setInternalIsFiltersOpen(open); onFiltersOpenChange(open); }
    : setInternalIsFiltersOpen;
  
  const productFilter = externalProductFilter ?? internalProductFilter;
  const setProductFilter = onProductFilterChange
    ? (value: string) => { setInternalProductFilter(value); onProductFilterChange(value); }
    : setInternalProductFilter;
  
  const typeFilter = externalTypeFilter ?? internalTypeFilter;
  const setTypeFilter = onTypeFilterChange
    ? (value: string) => { setInternalTypeFilter(value); onTypeFilterChange(value); }
    : setInternalTypeFilter;
  
  const dateFrom = externalDateFrom ?? internalDateFrom;
  const setDateFrom = onDateFromChange
    ? (value: string) => { setInternalDateFrom(value); onDateFromChange(value); }
    : setInternalDateFrom;
  
  const dateTo = externalDateTo ?? internalDateTo;
  const setDateTo = onDateToChange
    ? (value: string) => { setInternalDateTo(value); onDateToChange(value); }
    : setInternalDateTo;
  
  const referenceFilter = externalReferenceFilter ?? internalReferenceFilter;
  const setReferenceFilter = onReferenceFilterChange
    ? (value: string) => { setInternalReferenceFilter(value); onReferenceFilterChange(value); }
    : setInternalReferenceFilter;

  const debouncedProductFilter = useDebounce(productFilter, 300);
  const debouncedReferenceFilter = useDebounce(referenceFilter, 300);

  // Buscar produtos para o filtro
  const { data: products = [] } = useQuery({
    queryKey: ['products-for-movements-filter', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('id, name, sku')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
  });

  // Buscar movimentações
  const { data: movementsResult = { items: [], count: 0 }, isLoading, error: queryError } = useQuery({
    queryKey: ['stock-movements', companyId, page, pageSize, debouncedProductFilter, typeFilter, dateFrom, dateTo, debouncedReferenceFilter],
    queryFn: async () => {
      if (!companyId) {
        console.warn('[StockMovementsTable] No companyId provided');
        return { items: [], count: 0 };
      }

      console.log('[StockMovementsTable] Fetching movements for companyId:', companyId);

      // Query básica primeiro - garantir que as movimentações apareçam
      // Join com DOF será adicionado depois se necessário
        let query = supabase
          .from(TABLES.STOCK_MOVEMENTS)
          .select('*', { count: 'exact' })
          .eq('hub_company_id', companyId)
          .order('created_at', { ascending: false });

      // Filtros
      if (debouncedProductFilter && debouncedProductFilter !== 'all') {
        query = query.eq('product_id', debouncedProductFilter);
      }

      if (typeFilter !== 'all') {
        // Filtrar por movement_type (campo padrão)
        // Para "saida", também incluir "qr_code_deduction"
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

      // Paginação (apenas se pageSize > 0, -1 significa "todos")
      if (pageSize > 0) {
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        query = query.range(from, to);
      }

      const { data, error, count } = await query;

      if (error) {
        console.error('[StockMovementsTable] ❌ Query error:', {
          error,
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          companyId,
        });
        throw error;
      }

      console.log('[StockMovementsTable] 📊 Query result:', { 
        itemsCount: data?.length || 0, 
        totalCount: count || 0,
        companyId,
        sampleItem: data?.[0],
      });

      // Se não há dados, verificar se há movimentações na tabela (debug)
      if (!data || data.length === 0) {
        console.warn('[StockMovementsTable] ⚠️ Nenhuma movimentação encontrada. Verificando se há movimentações na tabela...');
        
        // Query simples para verificar se há movimentações (sem filtros)
        const { data: allMovements, error: checkError } = await supabase
          .from(TABLES.STOCK_MOVEMENTS)
          .select('id, hub_company_id, movement_type, created_at', { count: 'exact' })
          .limit(5);
        
        if (checkError) {
          console.error('[StockMovementsTable] ❌ Erro ao verificar movimentações:', checkError);
        } else {
          console.log('[StockMovementsTable] 🔍 Movimentações na tabela (primeiras 5):', {
            total: allMovements?.length || 0,
            movements: allMovements?.map(m => ({
              id: m.id,
              hub_company_id: m.hub_company_id,
              movement_type: m.movement_type,
              created_at: m.created_at,
              matchesCompany: m.hub_company_id === companyId,
            })),
          });
        }
      }

      // Log detalhado para debug
      if (data && data.length > 0) {
        console.log('[StockMovementsTable] ✅ Primeira movimentação detalhada:', {
          id: data[0].id,
          movement_type: data[0].movement_type,
          product_id: data[0].product_id,
          product_name: data[0].product?.name,
          dof_carga_id: data[0].dof_carga_id,
          hub_company_id: data[0].hub_company_id,
          quantity: data[0].quantity,
          reason: data[0].reason,
        });
      }

      // Map flattened view columns back to product object for component compatibility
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
  const totalPages = pageSize > 0 ? Math.ceil(movementsResult.count / pageSize) : 1;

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

  const clearFilters = () => {
    setProductFilter('all');
    setTypeFilter(defaultTypeFilter || 'all');
    setDateFrom('');
    setDateTo('');
    setReferenceFilter('');
    setPage(1);
  };

  const hasActiveFilters = (productFilter && productFilter !== 'all') || (typeFilter !== 'all' && (!defaultTypeFilter || typeFilter !== defaultTypeFilter)) || dateFrom || dateTo || referenceFilter;

  // Se tem defaultTypeFilter, não mostrar header (está sendo usado dentro de StockEntryPage/StockExitPage)
  const showHeader = !defaultTypeFilter;

  // Conteúdo da tabela e controles (sem header)
  const tableContent = (
    <>
      {/* Tabela */}
      {queryError ? (
        <div className="text-center py-12">
          <AlertTriangle className="w-8 h-8 mx-auto text-destructive mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-destructive">Erro ao carregar movimentações</h3>
          <p className="text-muted-foreground mb-2">
            {queryError instanceof Error ? queryError.message : 'Erro desconhecido'}
          </p>
          <p className="text-xs text-muted-foreground">
            Verifique o console do navegador para mais detalhes
          </p>
        </div>
      ) : isLoading ? (
        <div className="text-center py-12">
          <RotateCw className="w-8 h-8 mx-auto text-muted-foreground mb-4 animate-spin" />
          <p className="text-muted-foreground">Carregando movimentações...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-gray-800 dark:to-gray-900 border-b-2 border-gray-200 dark:border-gray-700 hover:bg-gradient-to-r hover:from-slate-50 hover:to-gray-50 dark:hover:from-gray-800 dark:hover:to-gray-900">
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[140px] rounded-tl-lg">
                  <span className="text-xs">Data/Hora</span>
                </TableHead>
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[100px]">
                  <span className="text-xs">Tipo</span>
                </TableHead>
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
                  <span className="text-xs">Produto</span>
                </TableHead>
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[100px] text-right">
                  <span className="text-xs">Quantidade</span>
                </TableHead>
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[120px] text-right">
                  <span className="text-xs">Valor Unit.</span>
                </TableHead>
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[120px] text-right">
                  <span className="text-xs">Total</span>
                </TableHead>
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
                  <span className="text-xs">Motivo</span>
                </TableHead>
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
                  <span className="text-xs">Referência</span>
                </TableHead>
                <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 rounded-tr-lg">
                  <span className="text-xs">Responsável</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                    <RotateCw className="w-16 h-16 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Nenhuma movimentação encontrada</h3>
                    <p>
                      {hasActiveFilters 
                        ? 'Tente ajustar os filtros ou registrar uma nova movimentação'
                        : 'As movimentações de estoque aparecerão aqui quando forem registradas'}
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                movements.map((movement: any) => (
                  <TableRow key={movement.id}>
                    <TableCell className="text-xs">
                      {format(new Date(movement.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      {getMovementTypeBadge(movement)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium text-sm">{movement.product?.name || 'Produto não encontrado'}</div>
                        {movement.product?.sku && (
                          <div className="text-xs text-muted-foreground">SKU: {movement.product.sku}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {movement.quantity > 0 ? '+' : ''}{movement.quantity} {movement.product?.unit_of_measure || 'un'}
                    </TableCell>
                    <TableCell className="text-right">
                      {movement.unit_price 
                        ? `R$ ${movement.unit_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '-'
                      }
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {movement.total_amount 
                        ? `R$ ${movement.total_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '-'
                      }
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                      {movement.reason || '-'}
                    </TableCell>
                    <TableCell className="text-xs">
                      {movement.order_reference || '-'}
                    </TableCell>
                    <TableCell className="text-xs">
                      {/* TODO: Adicionar join com user quando foreign key estiver disponível */}
                      {movement.user_id ? movement.user_id.substring(0, 8) + '...' : '-'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Paginação quando usado como componente interno */}
      {defaultTypeFilter && pageSize > 0 && (
        <div className="flex items-center justify-end border-t py-3 px-4">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || isLoading}
              className="h-7 w-7 p-0"
              title="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2 px-3">
              <span className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{page}</span> de {totalPages || 1}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || isLoading}
              className="h-7 w-7 p-0"
              title="Próxima página"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );

  // Se tem defaultTypeFilter, retornar apenas o conteúdo (está dentro de outro card)
  if (defaultTypeFilter) {
    return tableContent;
  }

  // Caso contrário, retornar dentro do card padrão
  return (
    <>
      <Card className="p-4 bg-gradient-to-br from-background to-muted/20 border-2">
        <div className="flex flex-col gap-3">
          {/* Título e descrição */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div 
                className="p-2 rounded-lg text-primary-foreground shadow-md shadow-primary/20 bg-gradient-brand"
              >
                <RotateCw className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight">Histórico de Movimentações</h2>
                <p className="text-muted-foreground text-xs">
                  Visualize todas as entradas, saídas e ajustes de estoque
                </p>
              </div>
            </div>
            
            {/* Botões de ação */}
            <div className="flex items-center gap-2">
              {/* Botão de filtros */}
              <Button
                variant={isFiltersOpen ? "default" : "outline"}
                size="sm"
                onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                className="h-7 w-7 p-0 relative"
                title="Filtros"
              >
                <Filter className="h-3.5 w-3.5" />
                {hasActiveFilters && (
                  <span className="absolute -top-1 -right-1 h-2 w-2 bg-primary rounded-full" />
                )}
              </Button>

              {/* Separador visual */}
              <div className="h-6 w-px bg-border" />

              {/* Botão com 3 pontinhos */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 w-7 p-0"
                    title="Mais opções"
                  >
                    <MoreVertical className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem className="cursor-pointer">
                    <Download className="h-4 w-4 mr-2" />
                    Exportar CSV
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Barra de ferramentas */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3 pt-3 border-t">
            {/* Todos os controles alinhados à direita */}
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {/* Toggle de visualização */}
              <div className="flex items-center gap-0.5 p-0.5 bg-muted/50 rounded-md border">
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="h-7 px-2.5"
                  title="Visualização em Lista"
                >
                  <List className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className="h-7 px-2.5"
                  title="Visualização em Grid"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </Button>
              </div>

              {/* Separador visual */}
              <div className="h-6 w-px bg-border" />

              {/* Seletor de itens por página */}
              <div className="flex items-center gap-2">
                <label htmlFor="page-size-movements" className="text-xs text-muted-foreground whitespace-nowrap">
                  Por página:
                </label>
                <Select
                  value={pageSize === -1 ? 'all' : pageSize.toString()}
                  onValueChange={(value) => {
                    const newPageSize = value === 'all' ? -1 : parseInt(value);
                    setPageSize(newPageSize);
                    setPage(1);
                  }}
                >
                  <SelectTrigger id="page-size-movements" className="h-7 w-16 text-xs font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                    <SelectItem value="all">Todos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Filtros - Collapsible */}
          <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
            <CollapsibleContent className="pt-3 border-t space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="product-filter-movements">Produto</Label>
                  <Select value={productFilter} onValueChange={(value) => { setProductFilter(value); setPage(1); }}>
                    <SelectTrigger id="product-filter-movements">
                      <SelectValue placeholder="Todos os produtos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os produtos</SelectItem>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.name} {product.sku && `(${product.sku})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type-filter-movements">Tipo</Label>
                  <Select value={typeFilter} onValueChange={(value) => { setTypeFilter(value); setPage(1); }}>
                    <SelectTrigger id="type-filter-movements">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os tipos</SelectItem>
                      <SelectItem value="entrada">Entrada</SelectItem>
                      <SelectItem value="saida">Saída</SelectItem>
                      <SelectItem value="ajuste">Ajuste</SelectItem>
                      <SelectItem value="qr_code_deduction">Baixa QR Code</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label htmlFor="date-from-movements">Data Inicial</Label>
                    <Input
                      id="date-from-movements"
                      type="date"
                      value={dateFrom}
                      onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date-to-movements">Data Final</Label>
                    <Input
                      id="date-to-movements"
                      type="date"
                      value={dateTo}
                      onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reference-filter-movements">Referência</Label>
                <Input
                  id="reference-filter-movements"
                  placeholder="Ex: NF-001, PED-123"
                  value={referenceFilter}
                  onChange={(e) => { setReferenceFilter(e.target.value); setPage(1); }}
                />
              </div>

              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={clearFilters} className="w-full">
                  Limpar Filtros
                </Button>
              )}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </Card>

      {/* Tabela em Card separado */}
      <Card className="border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="overflow-x-auto">
          {queryError ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-8 h-8 mx-auto text-destructive mb-4" />
              <h3 className="text-lg font-semibold mb-2 text-destructive">Erro ao carregar movimentações</h3>
              <p className="text-muted-foreground mb-2">
                {queryError instanceof Error ? queryError.message : 'Erro desconhecido'}
              </p>
              <p className="text-xs text-muted-foreground">
                Verifique o console do navegador para mais detalhes
              </p>
            </div>
          ) : isLoading ? (
            <div className="text-center py-12">
              <RotateCw className="w-8 h-8 mx-auto text-muted-foreground mb-4 animate-spin" />
              <p className="text-muted-foreground">Carregando movimentações...</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-gray-800 dark:to-gray-900 border-b-2 border-gray-200 dark:border-gray-700 hover:bg-gradient-to-r hover:from-slate-50 hover:to-gray-50 dark:hover:from-gray-800 dark:hover:to-gray-900">
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[140px] rounded-tl-lg">
                    <span className="text-xs">Data/Hora</span>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[100px]">
                    <span className="text-xs">Tipo</span>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
                    <span className="text-xs">Produto</span>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[100px] text-right">
                    <span className="text-xs">Quantidade</span>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[120px] text-right">
                    <span className="text-xs">Valor Unit.</span>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[120px] text-right">
                    <span className="text-xs">Total</span>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
                    <span className="text-xs">Motivo</span>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2">
                    <span className="text-xs">Referência</span>
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 rounded-tr-lg">
                    <span className="text-xs">Responsável</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                      <RotateCw className="w-16 h-16 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">Nenhuma movimentação encontrada</h3>
                      <p>
                        {hasActiveFilters 
                          ? 'Tente ajustar os filtros ou registrar uma nova movimentação'
                          : 'As movimentações de estoque aparecerão aqui quando forem registradas'}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  movements.map((movement: any) => (
                    <TableRow key={movement.id}>
                      <TableCell className="text-xs">
                        {format(new Date(movement.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>
                        {getMovementTypeBadge(movement)}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium text-sm">{movement.product?.name || 'Produto não encontrado'}</div>
                          {movement.product?.sku && (
                            <div className="text-xs text-muted-foreground">SKU: {movement.product.sku}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {movement.quantity > 0 ? '+' : ''}{movement.quantity} {movement.product?.unit_of_measure || 'un'}
                      </TableCell>
                      <TableCell className="text-right">
                        {movement.unit_price 
                          ? `R$ ${movement.unit_price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : '-'
                        }
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {movement.total_amount 
                          ? `R$ ${movement.total_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          : '-'
                        }
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                        {movement.reason || '-'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {movement.order_reference || '-'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {movement.user_id ? movement.user_id.substring(0, 8) + '...' : '-'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Paginação */}
        {pageSize > 0 && (
          <div className="flex items-center justify-end border-t py-3 px-4">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1 || isLoading || totalPages === 0}
                className="h-7 w-7 p-0"
                title="Página anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-2 px-3">
                <span className="text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">{page}</span> de {totalPages || 1}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.min(totalPages || 1, p + 1))}
                disabled={page >= (totalPages || 1) || isLoading || totalPages === 0}
                className="h-7 w-7 p-0"
                title="Próxima página"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </>
  );
};

