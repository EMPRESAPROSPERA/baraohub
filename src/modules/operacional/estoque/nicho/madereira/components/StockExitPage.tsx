import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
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
import { ArrowDown, Plus, ChevronUp, LayoutGrid, List, Download } from 'lucide-react';
import { SegmentedControl } from "@/core/ui/library/segmented-control";
import { StockMovementsTable } from './StockMovementsTable';
import { ModuleDataToolbar } from "@/core/ui/Layout/module-ui/ModuleDataToolbar";
import { useCatalogItems } from '@/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems';

interface StockExitPageProps {
  companyId: string;
}

export const StockExitPage = ({ 
  companyId
}: StockExitPageProps) => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [pageSize, setPageSize] = useState(50);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [productFilter, setProductFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('saida');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [referenceFilter, setReferenceFilter] = useState('');

  // Buscar produtos para o filtro usando o novo hook do backend
  const { data: catalogData } = useCatalogItems(companyId, { pageSize: 1000 });
  const products = catalogData?.items || [];

  const hasActiveFilters = (productFilter && productFilter !== 'all') || dateFrom || dateTo || referenceFilter;

  const clearFilters = () => {
    setProductFilter('all');
    setDateFrom('');
    setDateTo('');
    setReferenceFilter('');
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-background/50">
      <ModuleDataToolbar
        title="Saídas de Estoque"
        icon={ArrowDown}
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
        dataActions={{
          onExport: () => console.log('Exportar saídas'),
          onImport: () => console.log('Importar saídas'),
          onDownloadTemplate: () => console.log('Baixar template saídas')
        }}
        className="border-b"
      />

       {/* Filtros embutidos no layout (abaixo do toolbar) */}
       <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen} className="border-b bg-background/50">
          <CollapsibleContent>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 bg-muted/10">
                <div className="space-y-2">
                  <Label htmlFor="product-filter-exit" className="text-xs font-medium">Produto</Label>
                  <Select value={productFilter} onValueChange={setProductFilter}>
                    <SelectTrigger id="product-filter-exit" className="h-8 text-xs bg-background">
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

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label htmlFor="date-from-exit" className="text-xs font-medium">Data Inicial</Label>
                    <Input
                      id="date-from-exit"
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date-to-exit" className="text-xs font-medium">Data Final</Label>
                    <Input
                      id="date-to-exit"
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

      <div className="flex-1 min-h-0 flex flex-col">
        <StockMovementsTable 
          companyId={companyId} 
          defaultTypeFilter="saida"
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          
          // Filtros (controlados pelo pai)
          productFilter={productFilter}
          onProductFilterChange={setProductFilter}
          dateFrom={dateFrom}
          onDateFromChange={setDateFrom}
          dateTo={dateTo}
          onDateToChange={setDateTo}
          referenceFilter={referenceFilter}
          onReferenceFilterChange={setReferenceFilter}
          key={refreshKey}
        />
      </div>
    </div>
  );
};
