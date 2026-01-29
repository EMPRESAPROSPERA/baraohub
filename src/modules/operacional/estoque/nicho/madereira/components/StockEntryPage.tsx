import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { Collapsible, CollapsibleContent } from "@/core/ui/library/collapsible";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import { ArrowUp, Plus, ChevronUp, LayoutGrid, List } from 'lucide-react';
import { SegmentedControl } from "@/core/ui/library/segmented-control";
import { StockEntryForm } from './StockEntryForm';
import { StockMovementsTable } from './StockMovementsTable';
import { ModuleDataToolbar } from "@/core/ui/Layout/module-ui/ModuleDataToolbar";

interface StockEntryPageProps {
  companyId: string;
  isFormOpen?: boolean;
  onFormOpenChange?: (open: boolean) => void;
}

export const StockEntryPage = ({ 
  companyId,
  isFormOpen: externalIsFormOpen,
  onFormOpenChange
}: StockEntryPageProps) => {
  const [internalIsFormOpen, setInternalIsFormOpen] = useState(false);
  const isFormOpen = externalIsFormOpen ?? internalIsFormOpen;
  const setIsFormOpen = onFormOpenChange ?? setInternalIsFormOpen;

  const [refreshKey, setRefreshKey] = useState(0);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [pageSize, setPageSize] = useState(50);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [productFilter, setProductFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('entrada');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [referenceFilter, setReferenceFilter] = useState('');

  // Buscar produtos para o filtro
  const { data: products = [] } = useQuery({
    queryKey: ['products-for-movements-filter', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('*')
        .eq('hub_company_id', companyId)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!companyId,
  });

  const handleSuccess = () => {
    setIsFormOpen(false);
    setRefreshKey(prev => prev + 1); // Força atualização da tabela
  };

  const hasActiveFilters = (productFilter && productFilter !== 'all') || (typeFilter !== 'all' && typeFilter !== 'entrada') || dateFrom || dateTo || referenceFilter;

  const clearFilters = () => {
    setProductFilter('all');
    setTypeFilter('entrada');
    setDateFrom('');
    setDateTo('');
    setReferenceFilter('');
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-background/50">
      <ModuleDataToolbar
        title="Entradas de Estoque"
        icon={ArrowUp}
        search={
          <Input 
            placeholder="Buscar por referência..." 
            value={referenceFilter}
            onChange={(e) => setReferenceFilter(e.target.value)}
            className="pl-8 h-8 bg-background border-border/40 focus-visible:bg-background transition-all text-xs"
          />
        }
        onFilterClick={() => setIsFiltersOpen(!isFiltersOpen)}
        isFiltersOpen={isFiltersOpen}
        activeFiltersCount={hasActiveFilters ? 1 : 0}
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
        className="border-b"
      />

       {/* Filtros embutidos no layout (abaixo do toolbar) */}
       <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen} className="border-b bg-background/50">
          <CollapsibleContent>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-muted/10">
                <div className="space-y-2">
                  <Label htmlFor="product-filter-entry" className="text-xs font-medium">Produto</Label>
                  <Select value={productFilter} onValueChange={setProductFilter}>
                    <SelectTrigger id="product-filter-entry" className="h-8 text-xs bg-background">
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
                  <Label htmlFor="type-filter-entry" className="text-xs font-medium">Tipo</Label>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger id="type-filter-entry" className="h-8 text-xs bg-background">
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
                    <Label htmlFor="date-from-entry" className="text-xs font-medium">Data Inicial</Label>
                    <Input
                      id="date-from-entry"
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date-to-entry" className="text-xs font-medium">Data Final</Label>
                    <Input
                      id="date-to-entry"
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                </div>

                {hasActiveFilters && (
                  <div className="md:col-span-3 flex justify-end pt-2">
                      <Button variant="outline" size="sm" onClick={clearFilters} className="h-7 text-xs">
                        Limpar Filtros
                      </Button>
                  </div>
                )}
             </div>
          </CollapsibleContent>
       </Collapsible>

      {/* Formulário de Nova Entrada (abaixo da toolbar) */}
      <Collapsible open={isFormOpen} onOpenChange={setIsFormOpen} className="border-b bg-muted/20">
        <CollapsibleContent>
          <div className="p-4">
            <StockEntryForm
              companyId={companyId}
              onSuccess={handleSuccess}
            />
          </div>
        </CollapsibleContent>
      </Collapsible>

      <StockMovementsTable 
        companyId={companyId} 
        defaultTypeFilter="entrada"
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        
        // Filtros (controlados pelo pai)
        productFilter={productFilter}
        onProductFilterChange={setProductFilter}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        dateFrom={dateFrom}
        onDateFromChange={setDateFrom}
        dateTo={dateTo}
        onDateToChange={setDateTo}
        referenceFilter={referenceFilter}
        onReferenceFilterChange={setReferenceFilter}
        key={refreshKey}
      />
    </div>
  );
};
