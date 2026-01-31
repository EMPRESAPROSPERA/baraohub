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
import { DimensionStandardsManager } from "../components/DimensionStandardsManager";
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
  
  // State for Navigation Levels
  const [currentModuleTab, setCurrentModuleTab] = useState('catalogo'); // Level 1 (Context)
  const [currentSectionTab, setCurrentSectionTab] = useState('produtos'); // Level 2 (Section)
  const [currentMaterialTab, setCurrentMaterialTab] = useState('categorias'); // Level 3 (Sub-section)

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

  // Sync Tabs with URL Path
  useEffect(() => {
    const path = location.pathname;
    
    // Level 1 is always 'catalogo' when in this component
    setCurrentModuleTab('catalogo');

    // Level 2 & 3
    if (path.includes('/materiais')) {
        setCurrentSectionTab('materiais');
        if (path.includes('/categorias')) setCurrentMaterialTab('categorias');
        else if (path.includes('/tags')) setCurrentMaterialTab('tags');
        else if (path.includes('/padroes')) setCurrentMaterialTab('padroes');
        else setCurrentMaterialTab('categorias');
    }
    else if (path.includes('/madeiras')) setCurrentSectionTab('madeiras');
    else if (path.includes('/configuracoes')) setCurrentSectionTab('configuracoes');
    else setCurrentSectionTab('produtos');
    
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
                const cols = savedCols as any[]; // Cast to allowed extended properties like 'enabled'
                
                // Filter out explicitly disabled columns first
                const enabledSavedCols = cols.filter(c => c.enabled !== false);

                // Map existing enabled columns and preserve their order
                const merged = enabledSavedCols.map(saved => {
                    const def = FULL_CATALOG_COLUMNS.find(f => f.id === saved.id);
                    return def ? { ...def, ...saved } : saved;
                });

                // Append any columns from FULL_CATALOG_COLUMNS that weren't in saved settings at all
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
        {/* LEVEL 1: Module Context Tabs */}
        <Tabs value={currentModuleTab} className="w-full flex-col flex h-full">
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

          {/* LEVEL 2: Section Tabs (Inside 'Catálogo' Context) */}
          <TabsContent value="catalogo" className="flex-1 flex flex-col min-h-0 mt-0 data-[state=inactive]:hidden">
             <Tabs value={currentSectionTab} className="flex flex-col flex-1 min-h-0 w-full">
                <ModuleSecondaryHeader
                    action={
                    currentSectionTab === 'produtos' ? (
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
                    <ModuleSecondaryTabTrigger value="materiais" onClick={() => navigate('/produtos/catalogo/materiais/categorias')}>Materiais</ModuleSecondaryTabTrigger>
                    {isMadereira && <ModuleSecondaryTabTrigger value="madeiras" onClick={() => navigate('/produtos/catalogo/madeiras')}>Espécies</ModuleSecondaryTabTrigger>}
                    <ModuleSecondaryTabTrigger value="configuracoes" onClick={() => navigate('/produtos/catalogo/configuracoes')} icon={Settings2}>Configurações</ModuleSecondaryTabTrigger>
                </ModuleSecondaryHeader>

                {/* --- Section: Produtos --- */}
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
                            setPage(1); 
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

                {/* --- Section: Materiais (With Sub-Tabs) --- */}
                <ModuleTabsContent value="materiais" className="flex-1 min-h-0 flex flex-col p-0">
                     {/* LEVEL 3: Sub-section Tabs */}
                     <Tabs value={currentMaterialTab} className="flex flex-col h-full w-full">
                         <div className="flex items-center gap-2 px-6 py-2 border-b border-border/40 bg-muted/20">
                            <Button
                                variant={currentMaterialTab === 'categorias' ? 'secondary' : 'ghost'}
                                size="sm"
                                onClick={() => navigate('/produtos/catalogo/materiais/categorias')}
                                className="h-7 text-xs font-semibold"
                            >
                                Categorias
                            </Button>
                            <Button
                                variant={currentMaterialTab === 'tags' ? 'secondary' : 'ghost'}
                                size="sm"
                                onClick={() => navigate('/produtos/catalogo/materiais/tags')}
                                className="h-7 text-xs font-semibold"
                            >
                                Tags
                            </Button>
                            <Button
                                variant={currentMaterialTab === 'padroes' ? 'secondary' : 'ghost'}
                                size="sm"
                                onClick={() => navigate('/produtos/catalogo/materiais/padroes')}
                                className="h-7 text-xs font-semibold"
                            >
                                Padrões de Medidas
                            </Button>
                         </div>
        
                         <ModuleTabsContent value="categorias" className="flex-1 overflow-y-auto">
                            <CategoryManager companyId={effectiveCompanyId || ''} asTab={true} />
                         </ModuleTabsContent>
                         
                         <ModuleTabsContent value="tags" className="flex-1 overflow-y-auto">
                            <div className="p-8 text-center text-muted-foreground">
                                <p>Gerenciamento de Tags em breve.</p>
                            </div>
                         </ModuleTabsContent>
                         
                         <ModuleTabsContent value="padroes" className="flex-1 overflow-y-auto">
                            <DimensionStandardsManager />
                         </ModuleTabsContent>
                     </Tabs>
                </ModuleTabsContent>

                {/* --- Section: Espécies --- */}
                <ModuleTabsContent value="madeiras" flex={false} className="overflow-y-auto">
                     <MadeirasManager />
                </ModuleTabsContent>

                {/* --- Section: Configurações --- */}
                <ModuleTabsContent value="configuracoes" className="p-0 overflow-hidden">
                     <CatalogSettingsTab onSettingsChange={() => queryClient.invalidateQueries({ queryKey: ['catalog-items'] })} />
                </ModuleTabsContent>
             </Tabs>
          </TabsContent>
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
