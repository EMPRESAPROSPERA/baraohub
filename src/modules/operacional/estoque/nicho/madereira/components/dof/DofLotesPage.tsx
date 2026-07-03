import { useState } from 'react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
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
import { AlertTriangle, ChevronLeft, ChevronRight, Download, Filter, LayoutGrid, List, MoreVertical, Plus, RefreshCw, Search, TreePine } from 'lucide-react';
import { SegmentedControl } from "@/core/ui/library/segmented-control";
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Collapsible, CollapsibleContent } from '@/core/ui/library/collapsible';
import { Label } from '@/core/ui/library/label';
import { Card } from '@/core/ui/library/card';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { ModuleDataToolbar } from "@/core/ui/Layout/module-ui/ModuleDataToolbar";
import { DofLotesTable } from './DofLotesTable';
import { DofLoteDetailsDialog } from './DofLoteDetailsDialog';
import { EditDofLoteDialog } from './EditDofLoteDialog';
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
  const [loteToEdit, setLoteToEdit] = useState<DofLote | null>(null);
  const [editOpen, setEditOpen] = useState(false);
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
    <div className="flex flex-col flex-1 min-h-0 bg-background/50">
      <ModuleDataToolbar
        title="Lotes DOF"
        icon={TreePine}
        search={
          <Input 
            placeholder="Buscar por nº DOF, espécie..." 
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="pl-8 h-8 bg-background border-border/40 focus-visible:bg-background transition-all text-xs"
          />
        }
        onFilterClick={() => setIsFiltersOpen(!isFiltersOpen)}
        isFiltersOpen={isFiltersOpen}
        activeFiltersCount={
            [
                filters.search ? 1 : 0,
                filters.color_tag ? 1 : 0,
                filters.status ? 1 : 0
            ].reduce((a, b: number) => a + b, 0)
        }
        viewModeToggle={
          <SegmentedControl
            value={viewMode}
            onChange={(val) => setViewMode(val as 'list' | 'grid')}
            options={[
              { value: 'list', icon: List, title: 'Visualização em Lista' },
              { value: 'grid', icon: LayoutGrid, title: 'Visualização em Grade' },
            ]}
          />
        }
        dataActions={{
          onExport: handleExport,
          onDownloadTemplate: () => console.log('Baixar template DOF'),
          onImport: () => console.log('Importar DOF')
        }}
        className="border-b"
      />

      <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen} className="border-b bg-background/50">
        <CollapsibleContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-muted/10">
              <div className="space-y-2">
                <Label htmlFor="color-dof" className="text-xs font-medium">Cor</Label>
                <Select
                  value={filters.color_tag || 'all'}
                  onValueChange={(value) => handleFilterChange('color_tag', value === 'all' ? '' : value)}
                >
                  <SelectTrigger id="color-dof" className="h-8 text-xs bg-background">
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
                <Label htmlFor="status-dof" className="text-xs font-medium">Status</Label>
                <Select
                  value={filters.status || 'all'}
                  onValueChange={(value) => handleFilterChange('status', value === 'all' ? '' : value)}
                >
                  <SelectTrigger id="status-dof" className="h-8 text-xs bg-background">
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

      {/* Conteúdo da Tabela */}
      <div className="flex-1 min-h-0 relative flex flex-col">
          {isLoading ? (
          <div className="text-center py-12 flex-1 flex flex-col justify-center">
              <TreePine className="w-16 h-16 mx-auto text-muted-foreground mb-4 animate-pulse" />
              <p className="text-muted-foreground">Carregando lotes DOF...</p>
          </div>
          ) : error ? (
          <Card className="m-4 border-destructive/20 bg-destructive/5 shadow-none">
              <div className="text-center py-12">
              <AlertTriangle className="w-16 h-16 mx-auto text-destructive mb-4" />
              <h3 className="text-lg font-semibold mb-2 text-destructive">Erro ao carregar lotes DOF</h3>
              <p className="text-muted-foreground mb-2">
                  {error instanceof Error ? error.message : 'Erro desconhecido'}
              </p>
              </div>
          </Card>
          ) : (
              <DofLotesTable
                  lotes={filteredLotes}
                  onViewDetails={handleViewDetails}
                  onEdit={(lote) => { setLoteToEdit(lote); setEditOpen(true); }}
                  isLoading={isLoading}
                  page={page}
                  pageSize={pageSize}
                  totalCount={totalItems}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
              />
          )}
      </div>


      {/* Dialog de Detalhes */}
      {selectedLote && (
        <DofLoteDetailsDialog
          lote={selectedLote}
          open={showDetails}
          onOpenChange={setShowDetails}
        />
      )}

      {loteToEdit && (
        <EditDofLoteDialog
          open={!!loteToEdit}
          onOpenChange={(open) => {
            if (!open) {
              // Adiar unmount para depois da animação de saída do Radix
              // evita NotFoundError: removeChild on Node (portais aninhados)
              setTimeout(() => {
                setLoteToEdit(null);
                queryClient.invalidateQueries({ queryKey: ['dof-lotes'] });
                queryClient.invalidateQueries({ queryKey: ['dof-products'] });
                queryClient.invalidateQueries({ queryKey: ['dof-pieces'] });
              }, 200);
            }
          }}
          lote={loteToEdit}
        />
      )}
    </div>
  );
}
