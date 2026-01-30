import { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Package, List, LayoutGrid, Search, Settings2, BookOpen, Filter, PackageCheck, MoreVertical, LayoutTemplate, Trash2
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
  ModuleDataToolbar,
  ModuleTabsContent,
  ModuleTableProvider
} from "@/core/ui/Layout/module-ui";
import { useDebounce } from "@/core/hooks/useDebounce";

import { CatalogForm } from "../components/CatalogForm";
import { CatalogList } from "../components/CatalogList";
import { CatalogFilters, CatalogFiltersData } from "../components/CatalogFilters";
import { ModuleColumnConfig } from "@/core/ui/Layout/module-ui";
import { DEFAULT_CATALOG_COLUMNS, FULL_CATALOG_COLUMNS } from "../constants/column-defaults";
import { useCatalogItems } from "../hooks/useCatalogItems";
import { CategoryManager } from "../components/CategoryManager";
import { MadeirasManager } from "../components/MadeirasManager";
import { ProductViewDialog } from "../components/ProductViewDialog";
import { CatalogSettingsTab } from "../components/CatalogSettingsTab";
import { useToast } from "@/core/ui/hooks/useToast";

import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Tabs, TabsContent } from "@/core/ui/library/tabs";
import { SegmentedControl } from "@/core/ui/library/segmented-control";



const Catalogo = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyData, isRealSuperAdmin } = useCompanyScope();
  
  const [currentTab, setCurrentTab] = useState('produtos');
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [isProductViewOpen, setIsProductViewOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [viewingProduct, setViewingProduct] = useState<any>(null);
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
  
  // Selection State for Bulk Actions
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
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
  /* 
   * Initialize with FULL columns to ensuring we have distinct placeholders for all possible fields.
   * Default visibility is controlled by the visible property in FULL_CATALOG_COLUMNS.
   */
  const [catalogColumns, setCatalogColumns] = useState<ModuleColumnConfig[]>(FULL_CATALOG_COLUMNS);

  // Load Saved Column Settings
  useEffect(() => {
    async function loadSavedColumns() {
        if (!effectiveCompanyId) return;
        
        try {
            const { data } = await supabase
                .from('mod_stock_field_settings')
                .select('settings')
                .eq('hub_company_id', effectiveCompanyId)
                .maybeSingle();

            const savedCols = data?.settings?.catalog_columns || data?.settings?.columns;

            if (savedCols) {
                const cols = savedCols as ModuleColumnConfig[];
                
                
                // Filter out explicitly disabled columns first
                const enabledSavedCols = cols.filter(c => c.enabled !== false);

                // Map existing enabled columns and preserve their order
                const merged = enabledSavedCols.map(saved => {
                    const def = FULL_CATALOG_COLUMNS.find(f => f.id === saved.id);
                    return def ? { ...def, ...saved } : saved;
                });

                // Append any columns from FULL_CATALOG_COLUMNS that weren't in saved settings at all
                // If it WAS in saved settings (even if disabled), we respect that (so we don't re-add it)
                FULL_CATALOG_COLUMNS.forEach(def => {
                    const wasSaved = cols.some(s => s.id === def.id);
                    if (!wasSaved) {
                        merged.push(def);
                    }
                });

                setCatalogColumns(merged);
            }
        } catch (err) {
            console.error("Error loading column settings:", err);
        }
    }

    loadSavedColumns();
    
    // Listen for setting updates
    const handleUpdate = () => loadSavedColumns();
    window.addEventListener('catalog-settings-updated', handleUpdate);
    return () => window.removeEventListener('catalog-settings-updated', handleUpdate);
  }, [effectiveCompanyId]);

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

  const handleDelete = async (id: string, hard: boolean = false) => {
    const message = hard 
      ? "ATENÇÃO: A Exclusão Total removerá permanentemente este produto E TODO o seu histórico de estoque e movimentações. Deseja continuar?"
      : "Deseja realmente excluir este produto? (Apenas itens sem movimentações podem ser excluídos totalmente)";
    
    if (window.confirm(message)) {
      try {
        const { error } = hard 
          ? await supabase.from(TABLES.CATALOG_ITEMS).delete().eq('id', id)
          : await supabase.from(TABLES.CATALOG_ITEMS).update({ is_active: false }).eq('id', id);

        if (error) throw error;
        
        queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
        
        toast({
          title: "Sucesso",
          description: hard ? "Produto e vínculos removidos do sistema." : "Produto desativado com sucesso.",
        });
      } catch (err: any) {
        console.error("Delete error:", err);
      }
    }
  };

  // Bulk Actions
  const toggleSelectId = (id: string | number) => {
    setSelectedIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });
  };

  const toggleSelectAll = (ids: (string | number)[]) => {
    setSelectedIds(prev => {
        const allSelected = ids.every(id => prev.has(id));
        if (allSelected) {
            const next = new Set(prev);
            ids.forEach(id => next.delete(id));
            return next;
        } else {
            const next = new Set(prev);
            ids.forEach(id => next.add(id));
            return next;
        }
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    
    if (window.confirm(`Deseja realmente excluir os ${selectedIds.size} produtos selecionados?`)) {
        try {
            const ids = Array.from(selectedIds);
            const { error } = await supabase
                .from(TABLES.CATALOG_ITEMS)
                .update({ is_active: false })
                .in('id', ids);

            if (error) throw error;

            toast({
                title: "Sucesso",
                description: `${selectedIds.size} produtos desativados com sucesso.`,
            });
            setSelectedIds(new Set());
            queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
        } catch (err) {
            console.error("Bulk delete error:", err);
            toast({
                title: "Erro",
                description: "Houve um erro ao excluir os produtos.",
                variant: "destructive"
            });
        }
    }
  };

  return (
    <ModuleTableProvider>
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
            <ModuleSecondaryTabTrigger value="configuracoes" onClick={() => navigate('/produtos/catalogo/configuracoes')} icon={Settings2}>Configurações</ModuleSecondaryTabTrigger>
          </ModuleSecondaryHeader>


          <ModuleTabsContent value="produtos" className="p-0">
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
              columnConfig={{
                columns: catalogColumns,
                onSave: setCatalogColumns,
                defaultColumns: FULL_CATALOG_COLUMNS
              }}
              dataActions={{
                onExport: () => console.log('Exportar produtos'),
                onImport: () => console.log('Importar produtos'),
                onDownloadTemplate: () => console.log('Baixar template')
              }}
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
              onDelete={handleDelete}
              onView={(p) => {
                setViewingProduct(p);
                setIsProductViewOpen(true);
              }}
              isLoading={isLoading}
              page={page}
              pageSize={pageSize}
              totalCount={productsResult.count || 0}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              columns={catalogColumns}
              onSaveColumns={setCatalogColumns}
              companyId={effectiveCompanyId}
              selectedIds={selectedIds}
              onToggleSelectId={toggleSelectId}
              onToggleSelectAll={toggleSelectAll}
              onBulkDelete={handleBulkDelete}
            />
          </ModuleTabsContent>

          <ModuleTabsContent value="categorias" flex={false} className="overflow-y-auto">
             <CategoryManager companyId={effectiveCompanyId || ''} asTab={true} />
          </ModuleTabsContent>

          <ModuleTabsContent value="madeiras" flex={false} className="overflow-y-auto">
             <MadeirasManager />
          </ModuleTabsContent>

          <ModuleTabsContent value="tags" flex={false} className="overflow-y-auto">
             <div className="p-8 text-center text-muted-foreground">
                <p>Gerenciamento de Tags em breve.</p>
             </div>
          </ModuleTabsContent>

          <ModuleTabsContent value="configuracoes" className="p-0 overflow-hidden">
             <CatalogSettingsTab onSettingsChange={() => queryClient.invalidateQueries({ queryKey: ['catalog-items'] })} />
          </ModuleTabsContent>
        </Tabs>

        <CatalogForm 
          isOpen={isProductFormOpen}
          onClose={() => setIsProductFormOpen(false)}
          editingProduct={editingProduct}
          currentCompanyId={effectiveCompanyId}
          currentCompanyCode={companyData.companyCode}
        />

        <ProductViewDialog
          isOpen={isProductViewOpen}
          onClose={() => setIsProductViewOpen(false)}
          product={viewingProduct}
          onEdit={(p) => {
            setIsProductViewOpen(false);
            setEditingProduct(p);
            setIsProductFormOpen(true);
          }}
          onDelete={(id) => {
            setIsProductViewOpen(false);
            handleDelete(id, false);
          }}
          companyId={effectiveCompanyId}
        />
      </ModuleContainer>
      </ModularLayout>
    </ModuleTableProvider>
  );
};

export default Catalogo;
