import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Package, AlertTriangle, TrendingDown, BarChart3, ArrowLeft, ScanLine, Pencil, 
  Building2, List, LayoutGrid, ChevronsUpDown, Trash2, TreePine, DollarSign, PackageCheck, 
  Minus, Eye, Edit2, Filter, Download, Upload, ChevronLeft, ChevronRight, ArrowUpDown, 
  ArrowUp, ArrowDown, Search, Settings2, LayoutDashboard, BookOpen, Boxes, ClipboardList,
  ChevronDown, ChevronUp, Check, X
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { COMPANY_CODES } from "@/core/constants/companies";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import { PremiumModuleLayout } from "@/core/ui/Layout/PremiumModuleLayout";
import { useDebounce } from "@/core/hooks/useDebounce";
import { calculateWoodVolume } from "@/core/utils/wood-calculations";

import { useMadeirasParaDof } from "@/modules/operacional/estoque-erp/nicho/madereira/hooks/useMadeirasParaDof";
// import ProductForm from "@/modules/operacional/estoque-erp/nicho/madereira/components/ProductForm";
import { CatalogForm } from "@/modules/operacional/estoque-erp/nicho/madereira/components/CatalogForm";
import { StockDashboard } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockDashboard";
import { CatalogList } from "@/modules/operacional/estoque-erp/nicho/madereira/components/CatalogList";
import { CatalogSettings, ColumnConfig, DEFAULT_COLUMNS } from "@/modules/operacional/estoque-erp/nicho/madereira/components/CatalogSettings";
import { useCatalogItems } from "@/modules/operacional/estoque-erp/nicho/madereira/hooks/useCatalogItems";
import { StockImportExport } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockImportExport";
import { StockEntryPage } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockEntryPage";
import { StockExitPage } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockExitPage";
import { StockMovementsTable } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockMovementsTable";
import { WoodStockByLengthTable } from "@/modules/operacional/estoque-erp/nicho/madereira/components/WoodStockByLengthTable";
import { MadeirasManager } from "@/modules/operacional/estoque-erp/nicho/madereira/components/MadeirasManager";
import { CategoryManager } from "@/modules/operacional/estoque-erp/nicho/madereira/components/CategoryManager";
import { stockRepository } from "@/modules/operacional/estoque-erp/nicho/madereira/repositories/StockRepository";

import { DofLotesPage } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofLotesPage";
import { CreateDofLoteDialogRefactored } from "@/modules/operacional/estoque/nicho/madereira/components/dof/CreateDofLoteDialogRefactored";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { SegmentedControl } from "@/core/ui/library/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/core/ui/library/alert-dialog";
import { toast } from "sonner";
import { cn } from "@/core/ui/utils";

const EstoqueContent = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [movements] = useState([]);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<{url: string, name: string} | null>(null);
  
  const { data: companyData, isAdmin, companies, setCompanyId } = useCompanyScope();
  
  // Rebuild Verification Comment
  const location = useLocation();
  // const [searchParams, setSearchParams] = useSearchParams();
  // const currentTab = searchParams.get('tab') || 'produtos';
  
  // State for Tabs controlled by URL Path
  const [currentMainTab, setCurrentMainTab] = useState(() => {
    if (location.pathname.includes('/dashboard')) return 'dashboard';
    if (location.pathname.includes('/inventario')) return 'inventario';
    if (location.pathname.includes('/dof') || location.pathname.includes('/entrada') || location.pathname.includes('/saida')) return 'estoque';
    return 'catalogo';
  });
  const [currentCatalogoTab, setCurrentCatalogoTab] = useState('produtos');
  const [currentStockTab, setCurrentStockTab] = useState('dof');

  // Sync Tab with URL Path
  useEffect(() => {
    const path = location.pathname;
    console.log('[Estoque] 📍 URL Changed:', path);
    console.log('[Estoque] Current Tab State before update:', currentMainTab);
    
    // Dashboard
    if (path.includes('/dashboard')) {
      setCurrentMainTab('dashboard');
    }
    // Catalogo Group
    else if (path.includes('/catalogo/categorias')) {
      console.log('[Estoque] Setting tab to catalogo > categorias');
      setCurrentMainTab('catalogo');
      setCurrentCatalogoTab('categorias');
    } else if (path.includes('/catalogo/tags')) {
      console.log('[Estoque] Setting tab to catalogo > tags');
      setCurrentMainTab('catalogo');
      setCurrentCatalogoTab('tags');
    } else if (path.includes('/catalogo/produtos')) {
      console.log('[Estoque] Setting tab to catalogo > produtos');
      setCurrentMainTab('catalogo');
      setCurrentCatalogoTab('produtos');
    } else if (path.includes('/catalogo')) {
       // Legacy Fallback -> Redirect if needed, but for now just set tab
       console.log('[Estoque] Strict path fallback for catalogo');
       setCurrentMainTab('catalogo');
       setCurrentCatalogoTab('produtos');
      
    // Estoque Group
    } else if (path.includes('/dof')) {
      setCurrentMainTab('estoque');
      setCurrentStockTab('dof');
    } else if (path.includes('/entrada')) {
      setCurrentMainTab('estoque');
      setCurrentStockTab('entrada');
    } else if (path.includes('/saida')) {
      setCurrentMainTab('estoque');
      setCurrentStockTab('saida');
    } else if (path.includes('/movimentacoes')) {
      setCurrentMainTab('estoque');
      setCurrentStockTab('movimentacoes');
    
    // Outros
    } else if (path.includes('/inventario')) {
      setCurrentMainTab('inventario');
    } else if (path.includes('/estoque') && path === '/estoque') {
       // Default main route -> Redirects to catalogo usually, or treats as catalogo
       setCurrentMainTab('catalogo');
       setCurrentCatalogoTab('produtos');
    }
  }, [location.pathname]);

  // Usar companyCode diretamente do hook useCompanyScope
  const isMadereira = companyData.companyCode === COMPANY_CODES.MADEIRAS;
  const [isColumnSettingsOpen, setIsColumnSettingsOpen] = useState(false);
  
  // Debug log para verificar empresa
  useEffect(() => {
    console.log('[Estoque] Estado da empresa:', { 
      companyId: companyData.companyId, 
      companyCode: companyData.companyCode, 
      isMadereira,
      isAdmin,
      shouldShowDofButton: isMadereira,
      COMPANY_CODES
    });
  }, [companyData.companyId, companyData.companyCode, isMadereira, isAdmin]);

  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'kanban'>('list');
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [essence, setEssence] = useState('');
  const [caliber, setCaliber] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(''); // Legacy/Internal used
  const [macroCategoryFilter, setMacroCategoryFilter] = useState('');
  const [subCategoryFilter, setSubCategoryFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');

  const [unitFilter, setUnitFilter] = useState(''); // Filtro por unidade
  const [onlyDofMadeiras, setOnlyDofMadeiras] = useState(false); // Filtro para mostrar apenas madeiras que precisam de DOF
  const [sortColumn, setSortColumn] = useState<string | null>(null); // Coluna atual de ordenação
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc'); // Direção da ordenação
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(50); // 10, 20, 50, 100 ou -1 (todos)
  const [dofDialogOpen, setDofDialogOpen] = useState(false);
  const [isInventoryVisible, setIsInventoryVisible] = useState(true);
  
  // Filtros Locais (para aplicação manual)
  const [localFilters, setLocalFilters] = useState({
    essence: '',
    caliber: '',
    macroCategoryFilter: '',
    subCategoryFilter: '',
    tagFilter: '',
    unitFilter: '',
    onlyDofMadeiras: false
  });

  // Sincronizar filtros locais apenas quando abrir o painel
  useEffect(() => {
    if (isFiltersOpen) {
      setLocalFilters({
        essence,
        caliber,
        macroCategoryFilter,
        subCategoryFilter,
        tagFilter,
        unitFilter,
        onlyDofMadeiras
      });
    }
  }, [isFiltersOpen]); // Removidas outras dependências para permitir batch edit

  const applyFilters = () => {
    setEssence(localFilters.essence);
    setCaliber(localFilters.caliber);
    setMacroCategoryFilter(localFilters.macroCategoryFilter);
    setSubCategoryFilter(localFilters.subCategoryFilter);
    setTagFilter(localFilters.tagFilter);
    setUnitFilter(localFilters.unitFilter);
    setOnlyDofMadeiras(localFilters.onlyDofMadeiras);
    setPage(1);
    // Opcional: setIsFiltersOpen(false); // Mantendo aberto conforme pedido do usuário (botões separados)
  };


  // OTIMIZAÇÃO: Debounce nos filtros de busca para evitar queries excessivas
  const debouncedSearch = useDebounce(search, 300);
  const debouncedCaliber = useDebounce(caliber, 300);

  // SEMPRE usar companyId do hook ao invés de selectedCompany local
  const effectiveCompanyId = companyData.companyId;

  // Buscar categorias
  const { data: categories = [] } = useQuery({
    queryKey: ['product-categories', effectiveCompanyId],
    queryFn: async () => {
      if (!effectiveCompanyId) return [];

      // Buscar categorias apenas por hub_company_id (sistema novo)
      const { data, error } = await supabase
        
        .from(TABLES.CATEGORIES)
        .select('*')
        .eq('hub_company_id', effectiveCompanyId)
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      return data || [];
    },
    enabled: !!effectiveCompanyId
  });

  // Buscar categorias
  // Derived category filter logic
  const effectiveCategoryFilter = useMemo(() => {
    if (subCategoryFilter) return subCategoryFilter;
    if (macroCategoryFilter) {
      // Find all children
      const children = categories.filter((c: any) => c.parent_id === macroCategoryFilter).map((c: any) => c.id);
      return [macroCategoryFilter, ...children];
    }
    return '';
  }, [macroCategoryFilter, subCategoryFilter, categories]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (essence) count++;
    if (caliber) count++;
    if (macroCategoryFilter) count++;
    if (subCategoryFilter) count++;
    if (tagFilter) count++;
    if (unitFilter) count++;
    if (onlyDofMadeiras) count++;
    return count;
  }, [essence, caliber, macroCategoryFilter, subCategoryFilter, tagFilter, unitFilter, onlyDofMadeiras]);

  const activeFilterItems = useMemo(() => {
    const items = [];
    if (essence) items.push({ id: 'essence', label: 'Essência', value: essence });
    if (caliber) items.push({ id: 'caliber', label: 'Bitola', value: caliber });
    if (macroCategoryFilter) {
      const cat = categories.find((c: any) => c.id === macroCategoryFilter);
      items.push({ id: 'macroCategoryFilter', label: 'Macro', value: cat?.name || 'Categoria' });
    }
    if (subCategoryFilter) {
      const cat = categories.find((c: any) => c.id === subCategoryFilter);
      items.push({ id: 'subCategoryFilter', label: 'Sub', value: cat?.name || 'Subcategoria' });
    }
    if (tagFilter) items.push({ id: 'tagFilter', label: 'Tag', value: tagFilter });
    if (unitFilter) {
        const labels: Record<string, string> = { un: 'un', kg: 'kg', m: 'm', m2: 'm²', m3: 'm³' };
        items.push({ id: 'unitFilter', label: 'Unid.', value: labels[unitFilter] || unitFilter });
    }
    if (onlyDofMadeiras) items.push({ id: 'onlyDofMadeiras', label: 'DOF', value: 'Sim' });
    return items;
  }, [essence, caliber, macroCategoryFilter, subCategoryFilter, tagFilter, unitFilter, onlyDofMadeiras, categories]);

  // Buscar categorias
  const { data: productsResult = { items: [], count: 0 }, isLoading, refetch } = useCatalogItems(effectiveCompanyId, {
    page,
    pageSize,
    search: debouncedSearch,
    essence,
    caliber: debouncedCaliber,
    categoryId: effectiveCategoryFilter, // Pass array or string
    unit: unitFilter,
    onlyDof: onlyDofMadeiras,
    tags: tagFilter
  });


  // Buscar madeiras que devem aparecer no DOF (mostrar_no_dof = true)
  const { data: madeirasParaDof = [], isLoading: isLoadingMadeiras } = useMadeirasParaDof();
  
  // Criar mapa de essências usando ID como chave única (permite diferenciar essências com mesmo nome)
  const essenciasParaDofMap = useMemo(() => {
    const map = new Map<string, { id: string; popular: string; scientific: string }>();
    madeirasParaDof.forEach(m => {
      // Usar ID como chave para diferenciar essências com mesmo nome popular
      map.set(m.id, {
        id: m.id,
        popular: m.nome_popular,
        scientific: m.nome_cientifico
      });
    });
    return map;
  }, [madeirasParaDof]);
  
  // Mapa auxiliar: nome popular (maiúsculo) -> lista de IDs (para produtos que só têm nome popular)
  const essenciasPorNomePopular = useMemo(() => {
    const map = new Map<string, string[]>(); // nome popular -> [id1, id2, ...]
    madeirasParaDof.forEach(m => {
      const key = m.nome_popular.toUpperCase().trim();
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(m.id);
    });
    return map;
  }, [madeirasParaDof]);

  // Lista de nomes populares únicos para o Select (para filtrar produtos)
  const essenciasParaDof = useMemo(() => {
    // Obter todos os nomes populares únicos das madeiras
    const nomesUnicos = new Set<string>();
    madeirasParaDof.forEach(m => {
      nomesUnicos.add(m.nome_popular.toUpperCase().trim());
    });
    return Array.from(nomesUnicos).sort();
  }, [madeirasParaDof]);

  
  // Função para ordenar produtos
  // Column Config State
  const [catalogColumns, setCatalogColumns] = useState<ColumnConfig[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('catalog-columns-config-v2');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error("Failed to parse columns config", e);
        }
      }
    }
    return DEFAULT_COLUMNS;
  });

  const handleSaveColumns = (newCols: ColumnConfig[]) => {
    setCatalogColumns(newCols);
    localStorage.setItem('catalog-columns-config-v2', JSON.stringify(newCols));
  };

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      if (sortDirection === 'asc') {
         setSortDirection('desc');
      } else {
         // Cycle to off
         setSortColumn(null);
         setSortDirection('asc'); 
      }
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const handleEditProduct = (product: any) => {
      setEditingProduct(product);
      setIsProductFormOpen(true);
  };

  // Produtos já estão processados com joins de madeira e categoria e ordenados
  const products = useMemo(() => {
    if (!productsResult || !productsResult.items) return [];
    
    let sortedProducts = [...productsResult.items] as any[];
    
    // Aplicar ordenação se houver coluna selecionada
    if (sortColumn) {
      sortedProducts.sort((a, b) => {
        let aValue: any;
        let bValue: any;
        
        switch (sortColumn) {
          case 'sku':
            aValue = a.sku || '';
            bValue = b.sku || '';
            break;
          case 'name':
            aValue = a.name || '';
            bValue = b.name || '';
            break;
          case 'category':
            aValue = a.category_name || '';
            bValue = b.category_name || '';
            break;
          case 'material':
            aValue = a.material || '';
            bValue = b.material || '';
            break;
          case 'current_quantity':
            aValue = a.current_quantity || 0;
            bValue = b.current_quantity || 0;
            break;
          case 'costPrice':
            aValue = a.costPrice || 0;
            bValue = b.costPrice || 0;
            break;
          case 'sellPrice':
            aValue = a.sellPrice || 0;
            bValue = b.sellPrice || 0;
            break;
          default:
            // Generic fallback for simple string fields like supplier_code, ncm
            aValue = (a as any)[sortColumn] || '';
            bValue = (b as any)[sortColumn] || '';
            return 0;
        }
        
        // Comparação para strings
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          const comparison = aValue.localeCompare(bValue, 'pt-BR', { sensitivity: 'base' });
          return sortDirection === 'asc' ? comparison : -comparison;
        }
        
        // Comparação para números
        if (typeof aValue === 'number' && typeof bValue === 'number') {
          return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
        }
        
        return 0;
      });
    }
    
    return sortedProducts;
  }, [productsResult, sortColumn, sortDirection]);
  const totalProducts = productsResult.count as number;
  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(totalProducts / pageSize)) : 1;

  // Mostrar painel de essências quando for a Madereira ou existir ao menos um produto com madeira associada
  const showEssenceDashboard = isMadereira || products.some(p => !!p.madeira?.nome_popular);

  // Configurar realtime updates para a tabela products
  useEffect(() => {
    if (!effectiveCompanyId) return;

    const channel = supabase
      .channel('products-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLES.CATALOG_ITEMS,
          filter: `hub_company_id=eq.${effectiveCompanyId}`
        },
        (payload) => {
          console.log('Mudança detectada em products:', payload);
          // Invalidar queries para atualizar a UI
          queryClient.invalidateQueries({ queryKey: ['products'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [effectiveCompanyId, queryClient]);

  // Calcular metros cúbicos por essência
  interface CubicMeterData {
    id: string; // ID único da essência
    essence: string;
    scientificName: string;
    totalCubicMeters: number;
    totalPieces: number;
  }

  const cubicMeterData = useMemo(() => {
    // Verificar se o mapa está vazio
    if (!essenciasParaDofMap || essenciasParaDofMap.size === 0) {
      return [];
    }

    // Inicializar com APENAS as essências que aparecem no DOF (mostrar_no_dof = true)
    // Usar ID como chave para diferenciar essências com mesmo nome popular
    const groupedByEssence: Record<string, CubicMeterData> = {};
    
    // Inicializar todas as essências usando ID como chave
    essenciasParaDofMap.forEach((essenciaInfo, id) => {
      groupedByEssence[id] = {
        id: id,
        essence: essenciaInfo.popular,
        scientificName: essenciaInfo.scientific,
        totalCubicMeters: 0,
        totalPieces: 0
      };
    });

    // Calcular volumes para produtos com estoque
    products.forEach(product => {
      // Ignorar produtos sem essência ou com estoque zero
      if (product.currentStock <= 0) return;

      // Usar APENAS madeira_id (FK para tabela mod_estoque_produto_madeira)
      // Todos os produtos devem ter madeira_id após a migração
      if (!product.madeira_id) {
        return; // Produto sem madeira associada
      }
      
      const essenceId = product.madeira_id;
      
      if (!essenceId || !groupedByEssence[essenceId]) {
        return; // ID não encontrado (não deveria acontecer)
      }
      
      const volume = calculateWoodVolume({
        unitOfMeasure: product.unit_of_measure,
        woodCaliber: product.woodCaliber,
        woodLength: product.wood_length,
        quantity: product.currentStock
      });

      if (volume > 0) {
        groupedByEssence[essenceId].totalCubicMeters += volume;
        groupedByEssence[essenceId].totalPieces += Math.floor(product.currentStock);
      }
    });
    
    // Retornar todas as essências ordenadas alfabeticamente
    return Object.values(groupedByEssence).sort((a, b) => {
      // Ordenar por nome popular primeiro, depois por científico
      const nameCompare = a.essence.localeCompare(b.essence);
      if (nameCompare !== 0) return nameCompare;
      return (a.scientificName || '').localeCompare(b.scientificName || '');
    });
  }, [products, essenciasParaDofMap, essenciasPorNomePopular]);

  const getStockStatus = (current: number, min: number) => {
    if (current === 0) return { status: "Sem Estoque", color: "destructive" };
    if (current <= min) return { status: "Estoque Baixo", color: "secondary" };
    return { status: "Normal", color: "default" };
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  // Dashboard Stats (Real Data from Hub)
  const { data: dashboardStats } = useQuery({
    queryKey: ['stock-dashboard-stats', effectiveCompanyId],
    queryFn: async () => {
        if (!effectiveCompanyId) return null;
        return await stockRepository.getDashboardStats(effectiveCompanyId);
    },
    enabled: !!effectiveCompanyId
  });

  return (
    <PremiumModuleLayout
      title="Estoque & Produtos"
      subtitle="Gestão de Madeiras"
      icon={TreePine}
      activeTab={currentMainTab}
      onTabChange={(val) => {
        if (val === 'dashboard') navigate('/estoque/dashboard');
        else if (val === 'catalogo') navigate('/estoque/catalogo/produtos');
        else if (val === 'estoque') navigate('/estoque/dof');
        else if (val === 'inventario') navigate('/estoque/inventario');
        else setCurrentMainTab(val);
      }}
      tabs={[
        { value: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { value: 'catalogo', label: 'Catálogo', icon: BookOpen },
        { value: 'estoque', label: 'Estoque', icon: Boxes },
        { value: 'inventario', label: 'Inventário', icon: ClipboardList }
      ]}
      viewControls={currentMainTab === 'catalogo' ? {
           currentMode: viewMode,
           onModeChange: setViewMode,
           showControls: true
      } : undefined}
    >
          <TabsContent value="dashboard" className="flex-1 space-y-4 data-[state=inactive]:hidden mt-0 h-full">
            <StockDashboard 
                isLoading={isLoading}
                totalProducts={dashboardStats?.totalProducts || 0}
                productsCount={dashboardStats?.totalProducts || 0}
                totalCostValue={dashboardStats?.totalCost || 0}
                totalSellValue={dashboardStats?.totalSell || 0}
                criticalProductsCount={dashboardStats?.criticalProducts || 0}
                movementsCount={0}
                showEssenceDashboard={showEssenceDashboard}
                cubicMeterData={cubicMeterData}
                formatCurrency={formatCurrency}
                products={products}
                onEditProduct={handleEditProduct}
            />
          </TabsContent>

          <TabsContent value="catalogo" className="flex-1 flex flex-col data-[state=inactive]:hidden mt-0 h-full p-0">
            <Tabs value={currentCatalogoTab} onValueChange={(val) => {
              if (val === 'produtos') navigate('/estoque/catalogo/produtos');
              else if (val === 'categorias') navigate('/estoque/catalogo/categorias');
              else if (val === 'tags') navigate('/estoque/catalogo/tags');
            }} className="flex flex-col h-full w-full">

           {/* Header Compartilhado Moderno - Compact */}
           <div className="flex-shrink-0 px-4 py-2 bg-muted/30 border-b border-border/40 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mask-gradient-right">
                  <TabsList className="bg-background/50 p-0.5 border border-border/30 h-8">
                     <TabsTrigger value="produtos" className="h-7 text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-sm">
                       Produtos
                     </TabsTrigger>
                     <TabsTrigger value="categorias" className="h-7 text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-sm">
                       Categorias
                     </TabsTrigger>
                     <TabsTrigger value="tags" className="h-7 text-xs px-3 data-[state=active]:bg-primary/10 data-[state=active]:text-primary rounded-sm">
                       Tags
                     </TabsTrigger>
                  </TabsList>

                  <div className="h-4 w-px bg-border/40 hidden sm:block"></div>

                  {/* Quick Filters - Compact Row */}
                  {currentCatalogoTab === 'produtos' && (
                     <div className="flex items-center gap-2">
                        {/* Search */}
                        <div className="relative group">
                          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                          <Input
                            placeholder="Buscar produtos (SKU, Nome)..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-8 pl-8 w-[180px] lg:w-[240px] bg-background text-xs transition-all focus:w-[260px] lg:focus:w-[300px]"
                          />
                        </div>

                         <div className="flex bg-background rounded-md border border-border/50 p-0.5">
                            <Button 
                                variant={viewMode === 'list' ? 'secondary' : 'ghost'} 
                                size="sm" 
                                className="h-7 w-7 p-0"
                                onClick={() => setViewMode('list')}
                                title="Lista"
                            > 
                              <List className="h-3.5 w-3.5" />
                            </Button>
                            <Button 
                                variant={viewMode === 'grid' ? 'secondary' : 'ghost'} 
                                size="sm" 
                                className="h-7 w-7 p-0"
                                onClick={() => setViewMode('grid')}
                                title="Grade"
                            >
                               <LayoutGrid className="h-3.5 w-3.5" />
                            </Button>
                         </div>
                         
                         {/* Filter Toggle */}
                        <Button
                          variant={activeFiltersCount > 0 ? "default" : "outline"}
                          size="sm"
                          onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                          className={cn("h-8 gap-2 text-xs px-3", activeFiltersCount > 0 && "bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary border-primary/20")}
                        >
                          <Filter className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Filtros</span>
                          {activeFiltersCount > 0 && (
                            <Badge variant="secondary" className="ml-0.5 h-4 min-w-[1rem] px-1 text-[9px] bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground">
                              {activeFiltersCount}
                            </Badge>
                          )}
                          {isFiltersOpen ? <ChevronUp className="h-3 w-3 ml-0.5 opacity-50" /> : <ChevronDown className="h-3 w-3 ml-0.5 opacity-50" />}
                        </Button>
                        
                        <CatalogSettings columns={catalogColumns} onSave={handleSaveColumns} defaultColumns={DEFAULT_COLUMNS} />

                        <Button 
                            className="h-8 text-xs font-semibold gap-1.5 shadow-sm hover:shadow-md transition-all ml-2" 
                            onClick={() => {
                                setEditingProduct(null);
                                setIsProductFormOpen(true);
                            }}
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Novo Produto
                        </Button>
                     </div>
                  )}
              </div>
           </div>
           
           <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen} className="border-b border-border/40 bg-muted/10">
              <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-top-2 data-[state=open]:slide-in-from-top-2 overflow-hidden transition-all">
                <div className="p-4 grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-3 items-end">
                   <div className="space-y-1.5 min-w-[140px]">
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Essência</Label>
                      <Select 
                        value={localFilters.essence} 
                        onValueChange={(val) => setLocalFilters(prev => ({ ...prev, essence: val }))}
                      >
                        <SelectTrigger className="h-8 text-xs bg-background">
                          <SelectValue placeholder="Todas" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todas</SelectItem>
                          {essenciasParaDof.map(e => (
                             <SelectItem key={e} value={e}>{e}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                   </div>

                   <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Bitola</Label>
                      <Input 
                        placeholder="Ex: 2,5" 
                        className="h-8 text-xs bg-background"
                        value={localFilters.caliber}
                        onChange={(e) => setLocalFilters(prev => ({ ...prev, caliber: e.target.value }))}
                      />
                   </div>

                    <div className="space-y-1.5 min-w-[140px]">
                        <Label className="text-[10px] uppercase font-bold text-muted-foreground">Categoria</Label>
                        <Select
                            value={localFilters.macroCategoryFilter}
                            onValueChange={(val) => setLocalFilters(prev => ({ ...prev, macroCategoryFilter: val === 'all' ? '' : val, subCategoryFilter: '' }))}
                        >
                            <SelectTrigger className="h-8 text-xs bg-background">
                                <SelectValue placeholder="Todas" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Todas</SelectItem>
                                {categories.filter((c: any) => !c.parent_id).map((c: any) => (
                                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      <div className="flex items-center space-x-2">
                        <Switch 
                            id="dof-filter" 
                            checked={localFilters.onlyDofMadeiras}
                            onCheckedChange={(checked) => setLocalFilters(prev => ({ ...prev, onlyDofMadeiras: checked }))}
                            className="scale-90"
                        />
                        <Label htmlFor="dof-filter" className="text-xs font-medium cursor-pointer">Apenas DOF</Label>
                      </div>
                   </div>
                            
                            {/* Grupo Características - Expandido com Novos Campos */}
                            <div className={`${!isMadereira && categories.length > 0 ? 'lg:col-span-4' : 'lg:col-span-6'} space-y-3`}>
                                 <div className="flex items-center gap-2 text-muted-foreground">
                                     <PackageCheck className="h-3.5 w-3.5" />
                                     <Label className="text-xs font-semibold uppercase tracking-wider">Características</Label>
                                 </div>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                     {/* Tag */}
                                     <Input
                                        placeholder="Filtrar por Tag..."
                                        value={localFilters.tagFilter}
                                        onChange={(e) => setLocalFilters(prev => ({ ...prev, tagFilter: e.target.value }))}
                                        className="h-8 text-xs bg-background"
                                      />
                                     {/* Unidade */}
                                     <Select 
                                        value={localFilters.unitFilter} 
                                        onValueChange={(v) => setLocalFilters(prev => ({ ...prev, unitFilter: v }))}
                                     >
                                         <SelectTrigger className="h-8 text-xs bg-background"><SelectValue placeholder="Unidade" /></SelectTrigger>
                                         <SelectContent>
                                            <SelectItem value="un">Unidade (un)</SelectItem>
                                            <SelectItem value="kg">Quilograma (kg)</SelectItem>
                                            <SelectItem value="m">Metro Linear (m)</SelectItem>
                                            <SelectItem value="m2">Metro Quadrado (m²)</SelectItem>
                                            <SelectItem value="m3">Metro Cúbico (m³)</SelectItem>
                                         </SelectContent>
                                     </Select>
                                     
                                     {/* Status */}
                                     <Select> 
                                         <SelectTrigger className="h-8 text-xs bg-background"><SelectValue placeholder="Status" /></SelectTrigger>
                                         <SelectContent>
                                            <SelectItem value="all">Todos</SelectItem>
                                            <SelectItem value="active">Ativo</SelectItem>
                                            <SelectItem value="inactive">Inativo</SelectItem>
                                         </SelectContent>
                                     </Select>

                                     {/* Stock Level */}
                                     <Select>
                                         <SelectTrigger className="h-8 text-xs bg-background"><SelectValue placeholder="Nível de Estoque" /></SelectTrigger>
                                         <SelectContent>
                                            <SelectItem value="all">Qualquer</SelectItem>
                                            <SelectItem value="positive">Positivo</SelectItem>
                                            <SelectItem value="low">Baixo Estoque</SelectItem>
                                            <SelectItem value="zero">Zerado</SelectItem>
                                         </SelectContent>
                                     </Select>
                                 </div>
                            </div>
                            
                            {/* Filter Actions */}
                            <div className="col-span-1 md:col-span-4 lg:col-span-6 flex justify-end gap-2 pt-2 border-t border-border/40 mt-2">
                                 <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setIsFiltersOpen(false)}
                                    className="h-8"
                                  >
                                    <X className="h-3.5 w-3.5 mr-2" />
                                    Recolher
                                  </Button>
                                  {(search || essence || caliber || macroCategoryFilter || subCategoryFilter || tagFilter || unitFilter || onlyDofMadeiras) && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setSearch('');
                                          setEssence('');
                                          setCaliber('');
                                          setMacroCategoryFilter('');
                                          setSubCategoryFilter('');
                                          setTagFilter('');
                                          setUnitFilter('');
                                          setOnlyDofMadeiras(false);
                                          setSortColumn(null);
                                          setSortDirection('asc');
                                          setPage(1);
                                          setLocalFilters({
                                              essence: '',
                                              caliber: '',
                                              macroCategoryFilter: '',
                                              subCategoryFilter: '',
                                              tagFilter: '',
                                              unitFilter: '',
                                              onlyDofMadeiras: false
                                          });
                                        }}
                                        className="text-destructive hover:bg-red-50 hover:text-red-600 border-red-100 h-8"
                                      >
                                        <Trash2 className="h-3.5 w-3.5 mr-2" />
                                        Limpar
                                      </Button>
                                  )}
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={applyFilters}
                                    className="h-8 bg-primary hover:bg-primary/90"
                                  >
                                    <Check className="h-3.5 w-3.5 mr-2" />
                                    Aplicar
                                  </Button>
                            </div>
                </div>
              </CollapsibleContent>
           </Collapsible>



            <TabsContent value="produtos" className="flex flex-col h-full min-h-0 space-y-0 p-0 transition-colors mt-0">
              {/* Removed Old Toolbar and Filters - Now integrated above */}



          {isLoading ? (
            <div className="text-center py-12 flex-1">
              <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4 animate-pulse" />
              <p className="text-muted-foreground">Carregando produtos...</p>
            </div>
            ) : products.length === 0 ? (
              <div className="text-center py-12 flex-1">
                <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Nenhum produto cadastrado</h3>
                <p className="text-muted-foreground mb-6">
                  Comece cadastrando seu primeiro produto no estoque
                </p>
                <Button 
                  onClick={() => setIsProductFormOpen(true)}
                  size="sm"
                  className="h-8 bg-gradient-brand text-primary-foreground border-0"
                >
                  <Plus className="h-3.5 w-3.5 mr-2" />
                  Cadastrar Produto
                </Button>
              </div>
            ) : (
                <CatalogList
                  products={productsResult.items}
                  viewMode={viewMode}
                  columns={catalogColumns}
                  onSaveColumns={handleSaveColumns}
                  onSort={handleSort}
                  sortColumn={sortColumn}
                  sortDirection={sortDirection}
                  onEdit={handleEditProduct}
                  onDelete={(id) => {
                    console.log("Delete not implemented", id);
                  }}
                  onAddToQuote={(product) => {
                    localStorage.setItem('pendingQuotationProduct', JSON.stringify({
                      id: product.id,
                      name: product.name,
                      price: product.sellPrice, // ensure this field exists in CatalogItem or mapping
                      stock_quantity: product.current_quantity,
                      sku: product.sku
                    }));
                    navigate('/comercial');
                  }}
                  // New Pagination Props
                  page={page}
                  totalCount={productsResult.count}
                  pageSize={pageSize}
                  onPageChange={(newPage) => setPage(newPage)}
                />
              )}
        </TabsContent>


        <TabsContent value="categorias" className="space-y-4">
          {effectiveCompanyId ? (
            <CategoryManager
              companyId={effectiveCompanyId}
              asTab={true}
            />
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Selecione uma empresa para gerenciar categorias</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="tags" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Gerenciamento de Tags</CardTitle>
              <CardDescription>
                Gerencie as tags utilizadas nos produtos para categorização rápida.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Funcionalidade de gerenciamento de tags em desenvolvimento.
                Por enquanto, as tags são gerenciadas diretamente no cadastro do produto.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="estoque" className="space-y-4">
          <Tabs value={currentStockTab} onValueChange={(val) => {
              // Sub-navigation for Estoque
              if (val === 'dof') navigate('/estoque/dof');
              else if (val === 'entrada') navigate('/estoque/entrada');
              else if (val === 'saida') navigate('/estoque/saida');
              else if (val === 'movimentacoes') navigate('/estoque/movimentacoes');
          }} className="space-y-4">
            <TabsList>
              {isMadereira && (
                <TabsTrigger value="dof">DOF</TabsTrigger>
              )}
              <TabsTrigger value="entrada">Entrada</TabsTrigger>
              <TabsTrigger value="saida">Saída</TabsTrigger>
              <TabsTrigger value="movimentacoes">Movimentações</TabsTrigger>
            </TabsList>

            {isMadereira && (
              <TabsContent value="dof" className="space-y-4">
                {effectiveCompanyId && (
                  <DofLotesPage onOpenDofDialog={() => setDofDialogOpen(true)} />
                )}
              </TabsContent>
            )}

            <TabsContent value="entrada" className="space-y-4">
              {effectiveCompanyId && (
                <StockEntryPage companyId={effectiveCompanyId} />
              )}
            </TabsContent>

            <TabsContent value="saida" className="space-y-4">
              {effectiveCompanyId && (
                <StockExitPage companyId={effectiveCompanyId} />
              )}
            </TabsContent>

            <TabsContent value="movimentacoes" className="space-y-4">
              {effectiveCompanyId && (
                <StockMovementsTable companyId={effectiveCompanyId} />
              )}
            </TabsContent>
          </Tabs>
        </TabsContent>

        <TabsContent value="inventario" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Inventário</CardTitle>
              <CardDescription>
                Realize contagens e ajustes de estoque
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Sistema de inventário será implementado aqui
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {isMadereira && (
          <TabsContent value="madeiras" className="space-y-4">
            <MadeirasManager />
          </TabsContent>
        )}
      <CreateDofLoteDialogRefactored 
        open={dofDialogOpen} 
        onOpenChange={setDofDialogOpen}
        companyId={effectiveCompanyId}
      />

      <CatalogForm
        isOpen={isProductFormOpen || !!editingProduct}
        onClose={() => {
          setIsProductFormOpen(false);
          setEditingProduct(null);
        }}
        editingProduct={editingProduct}
        currentCompanyId={effectiveCompanyId}
      />

      {/* Image Preview Dialog - Optimized Size */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-optimized flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-3xl max-h-[85vh] w-auto flex flex-col items-center">
            <Button
              variant="ghost"
              size="icon"
              className="absolute -top-12 right-0 text-foreground hover:bg-background/20"
              onClick={() => setSelectedImage(null)}
            >
              <Plus className="h-6 w-6 rotate-45" />
            </Button>
            <img
              src={selectedImage.url}
              alt={selectedImage.name}
              className="max-w-full max-h-[85vh] w-auto h-auto object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <p className="mt-4 text-sm text-muted-foreground bg-background/90 px-4 py-2 rounded-md">
              {selectedImage.name}
            </p>
          </div>
        </div>
      )}
    </PremiumModuleLayout>
  );
};



const Estoque = () => {
  const navigate = useNavigate();

  return (
    <EstoqueContent />
  );
};

export default Estoque;