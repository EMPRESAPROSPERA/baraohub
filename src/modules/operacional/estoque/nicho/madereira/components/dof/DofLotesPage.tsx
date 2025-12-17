import { useState } from 'react';
import { Card } from '@/core/ui/library/card';
import { Input } from '@/core/ui/library/input';
import { Button } from '@/core/ui/library/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/core/ui/library/select';
import { Badge } from '@/core/ui/library/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/core/ui/library/dropdown-menu';
import { Search, Filter, Download, Plus, TreePine, MoreVertical, List, LayoutGrid, ChevronLeft, ChevronRight, AlertTriangle, RefreshCw } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Collapsible, CollapsibleContent } from '@/core/ui/library/collapsible';
import { Label } from '@/core/ui/library/label';
import { DofLotesTable } from './DofLotesTable';
import { DofLoteDetailsDialog } from './DofLoteDetailsDialog';
import { useDofLotes } from '../../hooks/useDofLotes';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { COLOR_TAGS, DOF_STATUS_LABELS } from '../../types/dof.types';
import type { DofLote, DofLoteFilters } from '../../types/dof.types';

interface DofLotesPageProps {
  onOpenDofDialog?: () => void;
}

export function DofLotesPage({ onOpenDofDialog }: DofLotesPageProps) {
  const [filters, setFilters] = useState<DofLoteFilters>({});
  const [selectedLote, setSelectedLote] = useState<DofLote | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [pageSize, setPageSize] = useState(50);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  const { data: lotes = [], isLoading, error, refetch } = useDofLotes(filters);
  const queryClient = useQueryClient();

  // Função para recalcular todos os saldos
  const recalculateMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('recalculate_all_dof_saldos');
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      const updated = data?.length || 0;
      toast.success(`${updated} lote(s) recalculado(s) com sucesso!`);
      // Invalidar cache para forçar reload
      queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
      queryClient.invalidateQueries({ queryKey: ['dof-products'] });
      refetch();
    },
    onError: (error: Error) => {
      console.error('Erro ao recalcular saldos:', error);
      toast.error('Erro ao recalcular saldos: ' + error.message);
    },
  });

  // Debug: logar dados recebidos
  if (lotes.length > 0) {
    console.log('[DofLotesPage] ✅ Lotes recebidos:', {
      count: lotes.length,
      firstLote: {
        id: lotes[0].id,
        dof_number: lotes[0].dof_number,
        color_tag: lotes[0].color_tag
      }
    });
  } else if (!isLoading) {
    console.warn('[DofLotesPage] ⚠️ Nenhum lote encontrado:', {
      companyId,
      companyScope,
      filters,
      error: error ? {
        message: error.message,
        code: (error as any)?.code,
        details: (error as any)?.details,
        hint: (error as any)?.hint
      } : null
    });
  }

  const handleFilterChange = (key: keyof DofLoteFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleViewDetails = (lote: DofLote) => {
    setSelectedLote(lote);
    setShowDetails(true);
  };

  const handleExport = () => {
    if (!lotes || lotes.length === 0) return;

    const csv = [
      ['Nº DOF', 'Cor', 'Espécie', 'Produto', 'Fornecedor', 'Qtd Inicial', 'Saldo Atual', 'Unidade', 'Data Entrada', 'Status'].join(','),
      ...lotes.map(lote => [
        lote.dof_number,
        lote.color_tag,
        lote.wood_species || '-',
        lote.product?.name || '-',
        lote.supplier?.name || '-',
        lote.initial_quantity,
        lote.current_quantity,
        lote.unit,
        new Date(lote.entry_date).toLocaleDateString('pt-BR'),
        lote.status,
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `lotes-dof-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const hasActiveFilters = filters.search || filters.color_tag || filters.status;
  
  // Paginação
  const totalItems = lotes.length;
  const totalPages = pageSize > 0 ? Math.ceil(totalItems / pageSize) : 1;
  const startIndex = pageSize > 0 ? (page - 1) * pageSize : 0;
  const endIndex = pageSize > 0 ? startIndex + pageSize : totalItems;
  const filteredLotes = pageSize === -1 ? lotes : lotes.slice(startIndex, endIndex);

  return (
    <>
      <Card className="p-4 bg-gradient-to-br from-background to-muted/20 border-2">
      <div className="flex flex-col gap-3">
        {/* Título e descrição */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div 
              className="p-2 rounded-lg text-primary-foreground shadow-md shadow-primary/20"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--primary-glow)))'
              }}
            >
              <TreePine className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Lotes DOF
              </h2>
              <p className="text-muted-foreground text-xs">
                Controle completo de estoque de madeira com rastreabilidade por lote
              </p>
            </div>
          </div>
          
          {/* Botões de ação */}
          <div className="flex items-center gap-2">
            <Button 
              onClick={onOpenDofDialog}
              size="sm"
              className="h-7 px-2.5 gap-1.5 text-xs shadow-sm hover:shadow-md transition-shadow"
            >
              <Plus className="h-3.5 w-3.5" />
              Novo DOF
            </Button>

            {/* Separador visual */}
            <div className="h-6 w-px bg-border" />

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
                <Badge variant="secondary" className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px] font-semibold">
                  {[
                    filters.search ? 1 : 0,
                    filters.color_tag ? 1 : 0,
                    filters.status ? 1 : 0
                  ].reduce((a, b) => a + b, 0)}
                </Badge>
              )}
            </Button>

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
                <DropdownMenuItem onClick={handleExport} className="cursor-pointer">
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

            {/* Botão de recalcular saldos */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => recalculateMutation.mutate()}
              disabled={recalculateMutation.isPending}
              className="h-7"
              title="Recalcular todos os saldos DOF"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${recalculateMutation.isPending ? 'animate-spin' : ''}`} />
              Recalcular Saldos
            </Button>

            {/* Separador visual */}
            <div className="h-6 w-px bg-border" />

            {/* Seletor de itens por página */}
            <div className="flex items-center gap-2">
              <label htmlFor="page-size-dof" className="text-xs text-muted-foreground whitespace-nowrap hidden sm:block">
                Por página:
              </label>
              <Select
                value={pageSize === -1 ? 'all' : pageSize.toString()}
                onValueChange={(value) => {
                  const newPageSize = value === 'all' ? -1 : parseInt(value);
                  setPageSize(newPageSize);
                  setPage(1); // Reset para primeira página ao mudar o tamanho
                }}
              >
                <SelectTrigger id="page-size-dof" className="h-7 w-16 text-xs font-medium">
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
                <Label htmlFor="search-dof">Buscar</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search-dof"
                    placeholder="Buscar por nº DOF, espécie..."
                    value={filters.search || ''}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="color-dof">Cor</Label>
                <Select
                  value={filters.color_tag || 'all'}
                  onValueChange={(value) => handleFilterChange('color_tag', value === 'all' ? '' : value)}
                >
                  <SelectTrigger id="color-dof">
                    <SelectValue placeholder="Todas as cores" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as cores</SelectItem>
                    {COLOR_TAGS.map((color) => (
                      <SelectItem key={color.value} value={color.value}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full border"
                            style={{ backgroundColor: color.color }}
                          />
                          {color.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status-dof">Status</Label>
                <Select
                  value={filters.status || 'all'}
                  onValueChange={(value) => handleFilterChange('status', value === 'all' ? '' : value)}
                >
                  <SelectTrigger id="status-dof">
                    <SelectValue placeholder="Todos os status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os status</SelectItem>
                    {Object.entries(DOF_STATUS_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </Card>

    {/* Tabela em Card separado */}
    {isLoading ? (
      <div className="text-center py-12">
        <TreePine className="w-16 h-16 mx-auto text-muted-foreground mb-4 animate-pulse" />
        <p className="text-muted-foreground">Carregando lotes DOF...</p>
      </div>
    ) : error ? (
      <Card className="border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="text-center py-12">
          <AlertTriangle className="w-16 h-16 mx-auto text-destructive mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-destructive">Erro ao carregar lotes DOF</h3>
          <p className="text-muted-foreground mb-2">
            {error instanceof Error ? error.message : 'Erro desconhecido'}
          </p>
          <p className="text-xs text-muted-foreground">
            Verifique o console do navegador para mais detalhes
          </p>
        </div>
      </Card>
    ) : (
      <Card className="border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="overflow-x-auto">
          <DofLotesTable
            lotes={filteredLotes}
            onViewDetails={handleViewDetails}
            onEdit={handleViewDetails}
          />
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
    )}

      {/* Dialog de Detalhes */}
      {selectedLote && (
        <DofLoteDetailsDialog
          lote={selectedLote}
          open={showDetails}
          onOpenChange={setShowDetails}
        />
      )}
    </>
  );
}
