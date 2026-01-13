import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/core/ui/library/dropdown-menu";
import { ArrowUp, Plus, ChevronUp, MoreVertical, List, LayoutGrid, Filter } from 'lucide-react';
import { StockEntryForm } from './StockEntryForm';
import { StockMovementsTable } from './StockMovementsTable';

interface StockEntryPageProps {
  companyId: string;
}

export const StockEntryPage = ({ companyId }: StockEntryPageProps) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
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
                <ArrowUp className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight">
                  Entradas de Estoque
                </h2>
                <p className="text-muted-foreground text-xs">
                  Registre novas entradas de produtos no estoque e visualize o histórico
                </p>
              </div>
            </div>
            
            {/* Botões de ação */}
            <div className="flex items-center gap-2">
              <Collapsible open={isFormOpen} onOpenChange={setIsFormOpen}>
                <CollapsibleTrigger asChild>
                  <Button 
                    size="sm"
                    variant={isFormOpen ? "default" : "outline"}
                    className="h-7 px-2.5 gap-1.5 text-xs shadow-sm hover:shadow-md transition-shadow"
                  >
                    {isFormOpen ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        Fechar
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        Nova Entrada
                      </>
                    )}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="mt-4">
                  <div className="pt-4 border-t">
                    <StockEntryForm
                      companyId={companyId}
                      onSuccess={handleSuccess}
                    />
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {/* Separador visual */}
              <div className="h-6 w-px bg-border" />

              {/* Botão de filtros */}
              <Button
                variant={isFiltersOpen ? "default" : "outline"}
                size="sm"
                onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                className="h-7 w-7 p-0"
                title="Filtros"
              >
                <Filter className="h-3.5 w-3.5" />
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
                  <DropdownMenuItem className="cursor-pointer">
                    Opções em breve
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
                <label htmlFor="page-size-entry" className="text-xs text-muted-foreground whitespace-nowrap hidden sm:block">
                  Por página:
                </label>
                <Select
                  value={pageSize === -1 ? 'all' : pageSize.toString()}
                  onValueChange={(value) => {
                    const newPageSize = value === 'all' ? -1 : parseInt(value);
                    setPageSize(newPageSize);
                  }}
                >
                  <SelectTrigger id="page-size-entry" className="h-7 w-16 text-xs font-medium">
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
                  <Label htmlFor="product-filter-entry">Produto</Label>
                  <Select value={productFilter} onValueChange={setProductFilter}>
                    <SelectTrigger id="product-filter-entry">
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
                  <Label htmlFor="type-filter-entry">Tipo</Label>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger id="type-filter-entry">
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
                    <Label htmlFor="date-from-entry">Data Inicial</Label>
                    <Input
                      id="date-from-entry"
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="date-to-entry">Data Final</Label>
                    <Input
                      id="date-to-entry"
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reference-filter-entry">Referência</Label>
                <Input
                  id="reference-filter-entry"
                  placeholder="Ex: NF-001, PED-123"
                  value={referenceFilter}
                  onChange={(e) => setReferenceFilter(e.target.value)}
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
          <StockMovementsTable 
            companyId={companyId} 
            defaultTypeFilter="entrada"
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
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
      </Card>
    </>
  );
};

