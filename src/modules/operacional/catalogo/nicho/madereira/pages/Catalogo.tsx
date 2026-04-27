import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  BookOpen, Box, Database, Download, FileSpreadsheet, Filter, FolderTree, Layers, LayoutGrid, LayoutTemplate, List, Lock, MoreVertical, Package, PackageCheck, 
  PanelLeftClose, PanelLeftOpen, Plus, Ruler, Search, Settings2, ShieldCheck, Sprout, Table, Tag,
  Trash2, TreePine, Upload, Webhook, Wrench
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import {
  downloadWoodDofTemplate,
  downloadWoodNoDofTemplate,
  downloadGeneralMaterialTemplate,
} from "@/modules/operacional/estoque/nicho/madereira/components/ProductImportTemplates";
import { useProductBulkImport } from "@/modules/operacional/estoque/nicho/madereira/hooks/useProductBulkImport";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import { 
  ModuleContainer, 
  ModuleDataToolbar, 
  ModuleHeader, 
  ModuleSidebar, 
  ModuleTabList,
  ModuleTabTrigger,
  ModuleTableProvider
} from "@/core/ui/Layout/module-ui";
import { useDebounce } from "@/core/hooks/useDebounce";

import { GenericProductWizard } from "../../../comum/components/ProductWizard/GenericProductWizard"; 
import { useProductMutation } from "../../../comum/hooks/useProductMutation"; 
import { registerCatalogModule } from "../registerCatalogModule"; 
import { FeatureBundle } from "@/core/registry/ModuleRegistry"; 
import { CatalogList } from "../components/CatalogList";
// import { ProductList } from "../components/ProductList"; // Removido: Página de Produtos API (Evolution API) removida para evitar confusão em 03/03/2026
import { ProductDetail } from "../components/ProductDetail";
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
import { NoCompanyAccess } from "@/core/ui/components/NoCompanyAccess";

import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Tabs } from "@/core/ui/library/tabs";
import { SegmentedControl } from "@/core/ui/library/segmented-control";
import { cn } from "@/core/ui/utils";
import { downloadCSV } from "@/core/utils/exportUtils";

const Catalogo = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: companyData, isRealSuperAdmin, isLoading: isScopeLoading } = useCompanyScope();
  
  // Navigation State
  const [currentModuleTab, setCurrentModuleTab] = useState('catalogo'); 
  const [activeSection, setActiveSection] = useState('produtos'); // Replacing tab levels with a single active section state
  const [isCollapsed, setIsCollapsed] = useState(false); // Sidebar collapse state

  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [isProductViewOpen, setIsProductViewOpen] = useState(false);
  const [isProductDetailOpen, setIsProductDetailOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<unknown>(null);
  const [viewingProduct, setViewingProduct] = useState<unknown>(null);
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
  const effectiveCompanyId = companyData?.companyId ?? '';
  const { importFile, isImporting } = useProductBulkImport(effectiveCompanyId);
  const debouncedSearch = useDebounce(search, 300);

  // Sync Path with Active Section
  useEffect(() => {
    const path = location.pathname;
    setCurrentModuleTab('catalogo');

    // Default matchers
    // if (path.includes('/produtos-api')) setActiveSection('produtos-api'); // Removido em 03/03/2026 - Integração Evolution API confundida com produto físico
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
        'madereira_step_attributes': true,
        'madereira_step_pricing': true,
        'madereira_step_variations': true,
        'madereira_step_fiscal': true,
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
                // P0 fix 27/04/2026: garantir que savedCols seja array antes de .filter
                const cols = (Array.isArray(savedCols) ? savedCols : []) as unknown[];
                const enabledSavedCols = cols.filter((c: any) => c && c.enabled !== false);
                const merged = enabledSavedCols.map((saved: any) => {
                    const def = FULL_CATALOG_COLUMNS.find(f => f.id === saved.id);
                    return def ? { ...def, ...saved } : saved;
                });
                FULL_CATALOG_COLUMNS.forEach(def => {
                    const wasSaved = cols.some((s: any) => s && s.id === def.id);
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
    { onClose: () => setIsProductFormOpen(false) }, 
    editingProduct?.id
  );

  const draftMutation = useProductMutation(
    effectiveCompanyId, 
    { showToast: false }, // Silent save for drafts moving between steps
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
        if (hard) {
          // DELETE físico via RPC SECURITY DEFINER (a view não suporta DELETE)
          const { error } = await supabase.rpc('delete_catalog_item' as any, { p_id: id });
          if (error) throw error;
        } else {
          // Soft delete via view pública (security_invoker honra RLS da tabela base)
          const { error } = await supabase
            .from(TABLES.CATALOG_ITEMS_PHYSICAL)
            .update({ is_active: false } as any)
            .eq('id', id)
            .eq('hub_company_id', effectiveCompanyId);
          if (error) throw error;
        }

        queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
        queryClient.invalidateQueries({ queryKey: ['stock'] });
        toast({
          title: "Sucesso",
          description: hard ? "Produto e vínculos removidos do sistema." : "Produto desativado com sucesso.",
        });
      } catch (err: unknown) {
        console.error("Delete error:", err);
        const msg = (err as any)?.message || (err as any)?.error_description || (typeof err === 'string' ? err : 'Erro desconhecido');
        toast({
          title: "Erro",
          description: `Falha ao excluir produto: ${msg}`,
          variant: "destructive"
        });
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
            // Direct update on physical table — bypasses unreliable view triggers
            const results = await Promise.all(
              ids.map(id =>
                supabase
                  .from(TABLES.CATALOG_ITEMS_PHYSICAL)
                  .update({ is_active: false } as any)
                  .eq('id', id)
                  .eq('hub_company_id', effectiveCompanyId)
              )
            );

            const errors = results.filter(r => r.error);
            if (errors.length > 0) {
              console.error("Some products failed to deactivate:", errors);
              if (errors.length === ids.length) throw errors[0].error;
            }

            const successCount = ids.length - errors.length;
            toast({
                title: "Sucesso",
                description: `${successCount} produto(s) desativado(s) com sucesso.${errors.length > 0 ? ` ${errors.length} falharam.` : ''}`,
            });
            setSelectedIds(new Set());
            queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
            queryClient.invalidateQueries({ queryKey: ['stock'] });
        } catch (err) {
            console.error("Bulk delete error:", err);
            const msg = (err as any)?.message || (err as any)?.error_description || (typeof err === 'string' ? err : 'Erro desconhecido');
            toast({
                title: "Erro",
                description: `Falha ao excluir produtos: ${msg}`,
                variant: "destructive"
            });
        }
    }
  };

  const handleExport = async () => {
    if (!effectiveCompanyId) return;

    try {
      toast({
        title: "Exportando dados...",
        description: "Buscando todos os registros do catálogo. Isso pode levar alguns instantes.",
      });

      const allData = await stockRepository.getCatalogItems(effectiveCompanyId, {
        page: 1,
        pageSize: 999999,
        search: debouncedSearch,
        ...advancedFilters
      });

      if (!allData || !allData.items || allData.items.length === 0) {
        toast({
          title: "Aviso",
          description: "Não há dados para exportar.",
        });
        return;
      }

      // Requisito: exportar todas as colunas disponíveis, exceto 'actions'
      const colsToExport = FULL_CATALOG_COLUMNS.filter(c => c.id !== 'actions');
      const headers = colsToExport.map(c => c.label);
      
      const rows = allData.items.map((product: unknown) => {
        return colsToExport.map(col => {
          const val = product[col.id];
          
          // Specific formatting for complex fields
          if (col.id === 'category') return product.category_name || '-';
          if (col.id === 'material') return product.material || '-';
          if (col.id === 'wood_essence') return product.essence_name || product.finish || '-';
          if (col.id === 'tags') return Array.isArray(product.tags) ? product.tags.join('; ') : (product.tags || '');
          if (col.id === 'sellPrice' || col.id === 'costPrice') return val ? val.toFixed(2).replace('.', ',') : '0,00';
          if (col.id === 'current_quantity') return val ? val.toFixed(2).replace('.', ',') : '0,00';
          if (col.id === 'created_at' || col.id === 'updated_at') return val ? new Date(val).toLocaleDateString('pt-BR') : '';
          
          return val !== null && val !== undefined ? String(val) : '';
        });
      });

      downloadCSV(
        `catalogo_barao_${new Date().toISOString().split('T')[0]}.csv`,
        headers,
        rows
      );

      toast({
        title: "Sucesso",
        description: "Arquivo gerado com sucesso.",
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao exportar os dados.",
        variant: "destructive"
      });
    }
  };

  const handleClearCatalog = async () => {
    if (!effectiveCompanyId) return;

    const userInput = window.prompt("⚠️ CUIDADO: Esta ação vai APAGAR PERMANENTEMENTE todos os produtos do catálogo da sua empresa (e todo histórico de estoque se houver).\\n\\nPara confirmar, digite a palavra 'LIMPAR' no campo abaixo:");
    
    if (userInput !== 'LIMPAR') {
      if (userInput !== null) {
        toast({
          title: "Ação cancelada",
          description: "A palavra digitada não corresponde a 'LIMPAR'."
        });
      }
      return;
    }

    try {
      toast({
        title: "Limpando o Catálogo...",
        description: "Essa operação pode levar alguns instantes. Removendo estoque..."
      });

      // Chama a RPC que lida com a cascata internamente (apagando histórico e o catálogo)
      const { error } = await supabase.rpc('rpc_clear_catalog', { p_company_id: effectiveCompanyId });

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
      
      toast({
        title: "Sucesso",
        description: "Catálogo limpo com sucesso!",
      });

    } catch (err: unknown) {
      console.error("Clear catalog error:", err);
      toast({
        title: "Erro ao limpar catálogo",
        description: err.message || "Pode haver vínculos com movimentações de estoque impedindo a exclusão.",
        variant: "destructive"
      });
    }
  };

  interface SidebarItem {
    id: string;
    label: string;
    icon: unknown;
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
        // { id: 'produtos-api', label: 'Produtos (API)', icon: Package, path: '/produtos/catalogo/produtos-api' }, // Removido em 03/03/2026 - Referia-se à Evolution API (WhatsApp)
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

  // P0 fix 27/04/2026: usuário sem empresa vinculada vê card amigável
  // em vez da tela genérica de "Erro inesperado".
  if (!isScopeLoading && !effectiveCompanyId) {
    return (
      <ModularLayout>
        <NoCompanyAccess />
      </ModularLayout>
    );
  }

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
                <ModuleSidebar
                    isCollapsed={isCollapsed}
                    onCollapseChange={setIsCollapsed}
                    activeId={activeSection}
                    headerContent={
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
                    }
                    groups={sidebarGroups.map(group => ({
                        title: group.title,
                        items: group.items.map(item => ({
                            id: item.id,
                            label: item.label,
                            icon: item.icon,
                            // @ts-ignore
                            restricted: item.restricted,
                            onClick: () => navigate(item.path)
                        }))
                    }))}
                />

                {/* --- MAIN CONTENT AREA --- */}
                <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
                    
                    {/* Toolbar (Only for Products) */}
                    {activeSection === 'produtos' && (
                        <>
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
                                onExport: handleExport,
                                onImport: () => document.getElementById('catalog-file-upload')?.click(),
                                options: [
                                  ...(isMadereira ? [
                                    { label: "Template: Madeira COM DOF", icon: TreePine, onClick: () => downloadWoodDofTemplate(effectiveCompanyId) },
                                    { label: "Template: Madeira SEM DOF", icon: TreePine, onClick: () => downloadWoodNoDofTemplate(effectiveCompanyId) },
                                    { label: "Template: Material Geral", icon: Wrench, onClick: () => downloadGeneralMaterialTemplate(effectiveCompanyId) },
                                  ] : [
                                    { label: "Baixar Template", icon: Download, onClick: () => downloadGeneralMaterialTemplate(effectiveCompanyId) },
                                  ]),
                                  { label: "Limpar Base de Catálogo", icon: Trash2, onClick: handleClearCatalog }
                                ]
                            }}
                        />
                        <input
                          id="catalog-file-upload"
                          type="file"
                          accept=".xlsx,.xls"
                          className="hidden"
                          disabled={isImporting}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const result = await importFile(file);
                            e.target.value = '';
                            if (result.success > 0) {
                              queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
                            }
                          }}
                        />
                        </>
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
                                    onEdit={async (p) => {
                                        try {
                                            // AC3 (Story 6.1): Garantir que o produto completo seja carregado antes de abrir o Wizard
                                            const fullProduct = await stockRepository.getProductById(p.id, effectiveCompanyId);
                                            setEditingProduct(fullProduct || p);
                                        } catch (err) {
                                            console.error("Error fetching full product:", err);
                                            setEditingProduct(p);
                                        } finally {
                                            setIsProductFormOpen(true);
                                        }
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

                        {/* 
                            NOTA (03/03/2026): A seção 'produtos-api' foi removida porque causava confusão ao usuário.
                            Ela não representava produtos físicos, mas sim a listagem técnica da Evolution API (WhatsApp).
                            A lógica permanece comentada abaixo para referência futura, se necessário.
                        */}
                        {/* {activeSection === 'produtos-api' && (
                            <div className="flex-1 overflow-y-auto p-6 animate-in fade-in zoom-in-95 duration-200">
                                <ProductList
                                    companyId={effectiveCompanyId}
                                    onEdit={(productId) => {
                                        setSelectedProductId(productId);
                                        setIsProductDetailOpen(true);
                                    }}
                                    onView={(productId) => {
                                        setSelectedProductId(productId);
                                        setIsProductDetailOpen(true);
                                    }}
                                    onDelete={(productId) => {
                                        handleDelete(productId, false);
                                    }}
                                />
                            </div>
                        )} */}

                        {activeSection === 'materiais' && (
                            <div className="flex-1 h-full overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                                <MaterialsManager companyId={effectiveCompanyId || ''} enableDofFeatures={isMadereira} />
                            </div>
                        )}

                        {activeSection === 'especies' && (
                            <div className="flex-1 h-full overflow-hidden animate-in fade-in slide-in-from-bottom-2">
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
                            <div className="flex-1 h-full overflow-hidden p-0 animate-in fade-in zoom-in-95 duration-200 flex flex-col">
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

        <GenericProductWizard 
            isOpen={isProductFormOpen}
            onClose={() => setIsProductFormOpen(false)}
            bundle={madereiraBundle}
            initialData={editingProduct}
            isLoading={saveMutation.isPending}
            onSubmit={(data) => {
                saveMutation.mutate(data);
            }}
            onSaveDraft={(data) => draftMutation.mutateAsync(data)}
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

        <ProductDetail
          productId={selectedProductId}
          companyId={effectiveCompanyId}
          isOpen={isProductDetailOpen}
          onClose={() => {
            setIsProductDetailOpen(false);
            setSelectedProductId(null);
          }}
        />
      </ModuleContainer>
      </ModularLayout>
    </ModuleTableProvider>
  );
};

export default Catalogo;
