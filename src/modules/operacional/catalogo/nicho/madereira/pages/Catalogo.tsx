import { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Package, List, LayoutGrid, Search, Settings2, BookOpen, Filter, PackageCheck, MoreVertical
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import { 
  ModuleContainer, 
  ModuleHeader, 
  ModuleTabList, 
  ModuleTabTrigger, 
  ModuleSecondaryHeader, 
  ModuleSecondaryTabTrigger, 
  ModuleDataToolbar
} from "@/core/ui/Layout/module-ui";
import { useDebounce } from "@/core/hooks/useDebounce";

import { CatalogForm } from "../components/CatalogForm";
import { CatalogList } from "../components/CatalogList";
import { CatalogSettings, ColumnConfig, DEFAULT_COLUMNS } from "../components/CatalogSettings";
import { CatalogFilters, CatalogFiltersData } from "../components/CatalogFilters";
import { useCatalogItems } from "../hooks/useCatalogItems";
import { CategoryManager } from "../components/CategoryManager";
import { MadeirasManager } from "../components/MadeirasManager";

import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Tabs, TabsContent } from "@/core/ui/library/tabs";
import { SegmentedControl } from "@/core/ui/library/segmented-control";

const Catalogo = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: companyData, isRealSuperAdmin } = useCompanyScope();
  
  const [currentTab, setCurrentTab] = useState('produtos');
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [advancedFilters, setAdvancedFilters] = useState<CatalogFiltersData>({
    essence: "",
    categoryId: "",
    tags: "",
    unit: "",
  });
  const debouncedSearch = useDebounce(search, 300);
  const effectiveCompanyId = companyData.companyId;

  // Sync Tab with URL Path
  useEffect(() => {
    const path = location.pathname;
    if (path.includes('/categorias')) setCurrentTab('categorias');
    else if (path.includes('/tags')) setCurrentTab('tags');
    else if (path.includes('/madeiras')) setCurrentTab('madeiras');
    else if (path.includes('/configuracoes')) setCurrentTab('configuracoes');
    else setCurrentTab('produtos');
  }, [location.pathname]);

  const isMadereira = true; // Hardcoded for now in this niche path

  // Column Config State
  const [catalogColumns, setCatalogColumns] = useState<ColumnConfig[]>(DEFAULT_COLUMNS);

  // Fetch Categories for Filters
  const { data: categories = [] } = useQuery({
    queryKey: ['catalog-categories', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];
      const { data } = await supabase
        .from(TABLES.CATEGORIES)
        .select('id, name')
        .eq('hub_company_id', effectiveCompanyId)
        .order('name');
      return data || [];
    },
    enabled: !!effectiveCompanyId
  });

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (advancedFilters.essence) count++;
    if (advancedFilters.categoryId) count++;
    if (advancedFilters.tags) count++;
    if (advancedFilters.unit) count++;
    return count;
  }, [advancedFilters]);

  // Data Fetching
  const { data: productsResult = { items: [], count: 0 }, isLoading } = useCatalogItems(effectiveCompanyId, {
    page,
    pageSize,
    search: debouncedSearch,
    ...advancedFilters
  });

  return (
    <ModularLayout>
      <ModuleContainer>
        <Tabs value="catalogo" className="w-full">
          <ModuleHeader
            title="Gestão de Produtos"
            subtitle="Catálogo, Estoque e Movimentações"
            icon={Package}
            backLink="/home"
          >
            <ModuleTabList>
              <ModuleTabTrigger value="catalogo" icon={BookOpen}>
                Catálogo
              </ModuleTabTrigger>
              <ModuleTabTrigger value="estoque" onClick={() => navigate('/produtos/estoque')} icon={PackageCheck}>
                Estoque
              </ModuleTabTrigger>
            </ModuleTabList>
          </ModuleHeader>
        </Tabs>

        <Tabs value={currentTab} className="flex flex-col flex-1 min-h-0 w-full">
            <ModuleSecondaryHeader
            action={
              currentTab === 'produtos' ? (
                <Button
                  onClick={() => {
                    setEditingProduct(null);
                    setIsProductFormOpen(true);
                  }}
                  className="h-8 px-4 font-bold text-[11px] uppercase tracking-wide bg-gradient-to-r from-primary to-primary-gradient text-white"
                >
                  Cadastrar Produto
                </Button>
              ) : null
            }
          >
            <ModuleSecondaryTabTrigger value="produtos" onClick={() => navigate('/produtos/catalogo/produtos')}>Produtos</ModuleSecondaryTabTrigger>
            <ModuleSecondaryTabTrigger value="categorias" onClick={() => navigate('/produtos/catalogo/categorias')}>Categorias</ModuleSecondaryTabTrigger>
            <ModuleSecondaryTabTrigger value="tags" onClick={() => navigate('/produtos/catalogo/tags')}>Tags</ModuleSecondaryTabTrigger>
            {isMadereira && <ModuleSecondaryTabTrigger value="madeiras" onClick={() => navigate('/produtos/catalogo/madeiras')}>Espécies</ModuleSecondaryTabTrigger>}
          </ModuleSecondaryHeader>

          <TabsContent value="produtos" className="flex-1 min-h-0 flex flex-col mt-0 p-0">
            <ModuleDataToolbar
              title="Lista de Itens"
              icon={Package}
              search={
                <Input
                  placeholder="Buscar no catálogo..."
                  className="pl-8 h-8 text-xs"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              }
              onFilterClick={() => setIsFiltersOpen(!isFiltersOpen)}
              isFiltersOpen={isFiltersOpen}
              activeFiltersCount={activeFiltersCount}
              viewModeToggle={
                <SegmentedControl
                  value={viewMode}
                  onChange={(val) => setViewMode(val as 'list' | 'grid')}
                  options={[
                    { value: 'list', icon: List },
                    { value: 'grid', icon: LayoutGrid },
                  ]}
                />
              }
              settings={
                <CatalogSettings 
                  columns={catalogColumns} 
                  onSave={setCatalogColumns} 
                  defaultColumns={DEFAULT_COLUMNS}
                  trigger={
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                      <Settings2 className="h-4 w-4" />
                    </Button>
                  }
                />
              }
              actions={
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              }
            />

            <CatalogFilters 
              isOpen={isFiltersOpen}
              onClose={() => setIsFiltersOpen(false)}
              filters={advancedFilters}
              onFiltersChange={(newFilters) => {
                setAdvancedFilters(newFilters);
                setPage(1); // Reset to first page on filter change
              }}
              categories={categories}
              activeFiltersCount={activeFiltersCount}
            />

            <CatalogList 
              products={productsResult.items || []}
              viewMode={viewMode}
              onEdit={(p) => {
                setEditingProduct(p);
                setIsProductFormOpen(true);
              }}
              onDelete={(id) => console.log('Delete', id)}
              isLoading={isLoading}
              page={page}
              pageSize={pageSize}
              totalCount={productsResult.count || 0}
              onPageChange={setPage}
              columns={catalogColumns}
              onSaveColumns={setCatalogColumns}
            />
          </TabsContent>

          <TabsContent value="categorias" className="flex-1 overflow-y-auto">
             <CategoryManager companyId={effectiveCompanyId || ''} asTab={true} />
          </TabsContent>

          <TabsContent value="madeiras" className="flex-1 overflow-y-auto">
             <MadeirasManager />
          </TabsContent>

          <TabsContent value="tags" className="flex-1 overflow-y-auto">
             <div className="p-8 text-center text-muted-foreground">
                <p>Gerenciamento de Tags em breve.</p>
             </div>
          </TabsContent>
        </Tabs>

        <CatalogForm 
          isOpen={isProductFormOpen}
          onClose={() => setIsProductFormOpen(false)}
          editingProduct={editingProduct}
          currentCompanyId={effectiveCompanyId}
          currentCompanyCode={companyData.companyCode}
        />
      </ModuleContainer>
    </ModularLayout>
  );
};

export default Catalogo;
