import { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Package, List, LayoutGrid, Search, Settings2, BookOpen, Filter, PackageCheck, MoreVertical, LayoutTemplate, Trash2, ShieldCheck, 
  Layers, Tag, Ruler, Sprout, FolderTree, Box, Database, Table, Webhook, Lock,
  PanelLeftClose, PanelLeftOpen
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
  ModuleDataToolbar,
  ModuleTableProvider
} from "@/core/ui/Layout/module-ui";
import { useDebounce } from "@/core/hooks/useDebounce";

import { ProductWizard } from "../components/ProductWizard/ProductWizard";
import { ProductHostForm } from "../components/form/ProductHostForm";
import { GenericProductWizard } from "../../../comum/components/ProductWizard/GenericProductWizard"; 
import { useProductMutation } from "../../../comum/hooks/useProductMutation"; 
import { registerCatalogModule } from "../registerCatalogModule"; 
import { FeatureBundle } from "@/core/registry/ModuleRegistry"; 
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
import { MaterialsManager } from "../components/MaterialsManager";
import { TagsManager } from "../components/TagsManager";
import { useToast } from "@/core/ui/hooks/useToast";

import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Tabs } from "@/core/ui/library/tabs";
import { SegmentedControl } from "@/core/ui/library/segmented-control";
import { cn } from "@/core/ui/utils";

const Catalogo = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyData, isRealSuperAdmin } = useCompanyScope();
  
  // Navigation State
  const [currentModuleTab, setCurrentModuleTab] = useState('catalogo'); 
  const [activeSection, setActiveSection] = useState('produtos'); // Replacing tab levels with a single active section state
  const [isCollapsed, setIsCollapsed] = useState(false); // Sidebar collapse state

  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [useBetaForm, setUseBetaForm] = useState(false); 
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
  
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());
  const debouncedSearch = useDebounce(search, 300);
  const effectiveCompanyId = companyData.companyId;

  // Sync Path with Active Section
  useEffect(() => {
    const path = location.pathname;
    setCurrentModuleTab('catalogo');

    // Default matchers
    if (path.includes('/materiais/materiais-lista')) setActiveSection('materiais');
    else if (path.includes('/materiais/categorias')) setActiveSection('categorias');
    else if (path.includes('/materiais/tags')) setActiveSection('tags');
    else if (path.includes('/materiais/padroes')) setActiveSection('padroes');
    else if (path.includes('/madeiras')) setActiveSection('especies');
    
    // Settings matchers
    else if (path.includes('/configuracoes/campos')) setActiveSection('config_master');
    else if (path.includes('/configuracoes/tabela')) setActiveSection('config_table');
    else if (path.includes('/configuracoes/integracao')) setActiveSection('config_integration');
    else if (path.includes('/configuracoes')) setActiveSection('config_master'); // Default to master
    
    else setActiveSection('produtos');
    
  }, [location.pathname]);

  const isMadereira = companyData?.companyCode === 'MADEIRAS'; 

  useEffect(() => {
    registerCatalogModule();
  }, []);

  const madereiraBundle: FeatureBundle = {
    id: 'madereira_standard_bundle',
    features: {
        'madereira_step_identification': true,
        'madereira_step_details': true,
        'madereira_step_fiscal': true
    },
    designProfileId: 'standard_profile' 
  };

  const [catalogColumns, setCatalogColumns] = useState<ModuleColumnConfig[]>(FULL_CATALOG_COLUMNS);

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
                const cols = savedCols as any[]; 
                const enabledSavedCols = cols.filter(c => c.enabled !== false);
                const merged = enabledSavedCols.map(saved => {
                    const def = FULL_CATALOG_COLUMNS.find(f => f.id === saved.id);
                    return def ? { ...def, ...saved } : saved;
                });
                FULL_CATALOG_COLUMNS.forEach(def => {
                    const wasSaved = cols.some(s => s.id === def.id);
                    if (!wasSaved) merged.push(def);
                });
                setCatalogColumns(merged);
            }
        } catch (err) {
            console.error("Error loading column settings:", err);
        }
    }
    loadSavedColumns();
    const handleUpdate = () => loadSavedColumns();
    window.addEventListener('catalog-settings-updated', handleUpdate);
    return () => window.removeEventListener('catalog-settings-updated', handleUpdate);
  }, [effectiveCompanyId]);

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

  const saveMutation = useProductMutation(
    effectiveCompanyId, 
    () => setIsProductFormOpen(false), 
    editingProduct?.id
  );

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

  // --- Sidebar Definition ---
  interface SidebarItem {
    id: string;
    label: string;
    icon: any;
    path: string;
    restricted?: boolean;
  }

  interface SidebarGroup {
    title: string;
    items: SidebarItem[];
  }

  const sidebarGroups: SidebarGroup[] = [
    {
      title: "Cadastros",
      items: [
        { id: 'produtos', label: 'Produtos', icon: Box, path: '/produtos/catalogo/produtos' },
        { id: 'materiais', label: 'Materiais', icon: Layers, path: '/produtos/catalogo/materiais/materiais-lista' },
        ...(isMadereira ? [{ id: 'especies', label: 'Espécies', icon: Sprout, path: '/produtos/catalogo/madeiras' }] : [])
      ]
    },
    {
      title: "Taxonomia",
      items: [
        { id: 'categorias', label: 'Categorias', icon: FolderTree, path: '/produtos/catalogo/materiais/categorias' },
        { id: 'tags', label: 'Tags', icon: Tag, path: '/produtos/catalogo/materiais/tags' },
        ...(isRealSuperAdmin ? [{ id: 'padroes', label: 'Medidas', icon: Ruler, path: '/produtos/catalogo/materiais/padroes', restricted: true }] : []),
      ]
    },
    {
      title: "Configurações",
      items: [
        ...(isRealSuperAdmin ? [
            { id: 'config_master', label: 'Campos do Sistema', icon: Database, path: '/produtos/catalogo/configuracoes/campos', restricted: true },
            { id: 'config_table', label: 'Exibição Tabela', icon: Table, path: '/produtos/catalogo/configuracoes/tabela', restricted: true },
            { id: 'config_integration', label: 'Integração N8N', icon: Webhook, path: '/produtos/catalogo/configuracoes/integracao', restricted: true }
        ] : [])
      ]
    }
  ];

  return (
    <ModuleTableProvider>
      <ModularLayout>
      <ModuleContainer>
        <Tabs value={currentModuleTab} className="w-full flex flex-col h-full"> 
            
            {/* LEVEL 1: Module Context Header */}
            <ModuleHeader
                title="Gestão de Produtos"
                subtitle="Catálogo, Estoque e Movimentações"
                icon={Package}
                backLink="/home"
                sidebarWidth={isCollapsed ? 70 : undefined}
                className="border-b-0" 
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

            <div className="flex-1 flex min-h-0 relative overflow-hidden bg-background/50">
                
                {/* --- SIDEBAR --- */}
                <aside 
                    className={cn(
                        "border-r border-border/40 bg-muted/10 flex flex-col transition-all duration-300 ease-in-out relative group/sidebar",
                        isCollapsed ? "w-[70px]" : "w-64"
                    )}
                >
                    {/* Primary Action Area */}
                    <div className={cn(
                        "p-4 border-b border-border/40 transition-all duration-300",
                        isCollapsed ? "flex justify-center" : "px-4 py-6"
                    )}>
                        <Button
                            onClick={() => {
                                setEditingProduct(null);
                                setIsProductFormOpen(true);
                            }}
                            className={cn(
                                "font-bold uppercase tracking-wide bg-gradient-to-r from-primary to-primary-gradient text-white shadow-md hover:shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]",
                                isCollapsed 
                                    ? "h-10 w-10 rounded-full p-0 flex items-center justify-center" 
                                    : "h-9 w-full px-4 text-[11px] rounded-xl gap-2"
                            )}
                            title={isCollapsed ? "Novo Produto" : undefined}
                        >
                            <Plus className={cn("shrink-0", isCollapsed ? "h-5 w-5" : "h-3.5 w-3.5")} />
                            {!isCollapsed && <span>Novo Produto</span>}
                        </Button>
                    </div>

                    <div className="flex-1 overflow-y-auto py-6 px-3 flex flex-col gap-6 scrollbar-thin scrollbar-thumb-primary/10 hover:scrollbar-thumb-primary/30">
                        {sidebarGroups.map((group) => (
                            group.items.length > 0 && (
                            <div key={group.title} className="flex flex-col gap-2">
                                <h4 className={cn(
                                    "text-[10px] font-bold text-muted-foreground/70 uppercase tracking-wider flex items-center h-6 transition-all duration-300",
                                    isCollapsed ? "justify-center px-0" : "justify-between px-3"
                                )}>
                                    {isCollapsed ? (
                                        <span className="w-4 h-0.5 bg-muted-foreground/20 rounded-full" />
                                    ) : (
                                        <>
                                            {group.title}
                                            {group.items.some(i => i.restricted) && <Lock className="h-2.5 w-2.5 text-amber-500/50" />}
                                        </>
                                    )}
                                </h4>
                                <div className="flex flex-col gap-1">
                                {group.items.map((item) => {
                                    const isActive = activeSection === item.id;
                                    const Icon = item.icon;
                                    // @ts-ignore
                                    const isRestricted = item.restricted;

                                    return (
                                        <button
                                            key={item.id}
                                            onClick={() => navigate(item.path)}
                                            title={isCollapsed ? item.label : undefined}
                                            className={cn(
                                                "flex items-center gap-3 py-2 text-sm font-medium rounded-xl transition-all duration-200 group relative outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
                                                isCollapsed ? "justify-center px-2" : "px-3",
                                                isActive 
                                                    ? "bg-primary/10 text-primary shadow-sm" 
                                                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                                                isRestricted && !isCollapsed && "pr-8"
                                            )}
                                        >
                                            <Icon className={cn(
                                                "shrink-0 transition-all duration-200", 
                                                isActive ? "text-primary fill-primary/20" : "text-muted-foreground/70",
                                                isCollapsed ? "h-5 w-5" : "h-4 w-4"
                                            )} />
                                            
                                            {!isCollapsed && (
                                                <span className="truncate">{item.label}</span>
                                            )}

                                            {isRestricted && (
                                                <Lock className={cn(
                                                    "absolute transition-all duration-200",
                                                    isCollapsed ? "h-2 w-2 top-1 right-1 text-amber-500" : "h-3 w-3 right-3 opacity-50 text-muted-foreground",
                                                    isActive && !isCollapsed && "text-primary"
                                                )} />
                                            )}
                                            
                                            {isActive && (
                                                <div className={cn(
                                                    "absolute left-0 bg-primary rounded-r-full transition-all duration-300",
                                                    isCollapsed ? "h-8 w-1 -left-3" : "h-6 w-1 -left-[1px]"
                                                )} />
                                            )}
                                        </button>
                                    )
                                })}
                                </div>
                            </div>
                            )
                        ))}
                    </div>

                    {/* Toggle Button */}
                    <div className="p-3 border-t border-border/40 bg-background/30 backdrop-blur-sm">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setIsCollapsed(!isCollapsed)}
                            className={cn(
                                "w-full flex items-center gap-2 text-muted-foreground hover:text-foreground transition-all duration-300",
                                isCollapsed ? "justify-center px-0 h-9 rounded-xl" : "justify-start px-3"
                            )}
                        >
                            {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                            {!isCollapsed && <span className="text-xs uppercase font-bold tracking-wider">Recolher Menu</span>}
                        </Button>
                    </div>
                </aside>

                {/* --- MAIN CONTENT AREA --- */}
                <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
                    
                    {/* Toolbar (Only for Products) */}
                    {activeSection === 'produtos' && (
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
                            actions={
                                <div className="flex items-center gap-2">
                                     <div className="flex items-center space-x-2 mr-2 bg-muted/50 p-1 rounded-md">
                                        <span className="text-[10px] font-medium text-muted-foreground uppercase px-2">Beta Form:</span>
                                        <Button 
                                            variant={useBetaForm ? "default" : "ghost"}
                                            size="sm"
                                            className="h-6 text-[10px] px-2"
                                            onClick={() => setUseBetaForm(!useBetaForm)}
                                        >
                                            {useBetaForm ? "ON" : "OFF"}
                                        </Button>
                                    </div>
                                </div>
                            }
                        />
                    )}

                    {/* CONTENT VIEWS */}
                    <div className="flex-1 overflow-hidden relative flex flex-col">
                        {activeSection === 'produtos' && (
                             <div className="flex-1 flex flex-col min-h-0 animate-in fade-in zoom-in-95 duration-200">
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
                             </div>
                        )}

                        {activeSection === 'materiais' && (
                            <div className="flex-1 overflow-y-auto p-6 animate-in fade-in slide-in-from-bottom-2">
                                <MaterialsManager companyId={effectiveCompanyId || ''} enableDofFeatures={isMadereira} />
                            </div>
                        )}

                        {activeSection === 'especies' && (
                            <div className="flex-1 overflow-y-auto p-6 animate-in fade-in slide-in-from-bottom-2">
                                <MadeirasManager />
                            </div>
                        )}

                        {activeSection === 'categorias' && (
                            <div className="flex-1 overflow-y-auto p-6 animate-in fade-in slide-in-from-bottom-2">
                                <CategoryManager companyId={effectiveCompanyId || ''} asTab={true} />
                            </div>
                        )}
                        
                        {activeSection === 'tags' && (
                            <div className="flex-1 overflow-y-auto p-6 animate-in fade-in slide-in-from-bottom-2">
                                <TagsManager companyId={effectiveCompanyId || ''} />
                            </div>
                        )}
                        
                        {activeSection === 'padroes' && isRealSuperAdmin && (
                            <div className="flex-1 overflow-y-auto p-6 animate-in fade-in slide-in-from-bottom-2">
                                <DimensionStandardsManager />
                            </div>
                        )}

                        {(activeSection === 'config_master' || activeSection === 'config_table' || activeSection === 'config_integration') && (
                            <div className="flex-1 h-full overflow-hidden p-0 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
                                <CatalogSettingsTab 
                                    onSettingsChange={() => queryClient.invalidateQueries({ queryKey: ['catalog-items'] })} 
                                    activeTab={
                                        activeSection === 'config_master' ? 'master' :
                                        activeSection === 'config_table' ? 'table' :
                                        activeSection === 'config_integration' ? 'integration' : 'master'
                                    }
                                />
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </Tabs>

        {useBetaForm ? (
             <ProductHostForm 
                isOpen={isProductFormOpen}
                onClose={() => setIsProductFormOpen(false)}
                editingProduct={editingProduct}
                currentCompanyId={effectiveCompanyId}
                currentCompanyCode={companyData.companyCode}
            />
        ) : (
            <GenericProductWizard 
                isOpen={isProductFormOpen}
                onClose={() => setIsProductFormOpen(false)}
                bundle={madereiraBundle}
                initialData={editingProduct}
                isLoading={saveMutation.isPending}
                onSubmit={(data) => {
                    saveMutation.mutate(data);
                }}
            />
        )}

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
