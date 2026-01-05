import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Package, AlertTriangle, TrendingDown, BarChart3, ArrowLeft, ScanLine, Pencil, 
  Building2, List, LayoutGrid, ChevronsUpDown, Trash2, TreePine, DollarSign, PackageCheck, 
  Minus, Eye, Edit2, Filter, Download, Upload, ChevronLeft, ChevronRight, ArrowUpDown, 
  ArrowUp, ArrowDown 
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { COMPANY_CODES } from "@/core/constants/companies";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useDebounce } from "@/core/hooks/useDebounce";
import { calculateWoodVolume } from "@/core/utils/wood-calculations";

import { useMadeirasParaDof } from "@/modules/operacional/estoque-erp/nicho/madereira/hooks/useMadeirasParaDof";
import ProductForm from "@/modules/operacional/estoque-erp/nicho/madereira/components/ProductForm";
import { StockImportExport } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockImportExport";
import { StockEntryPage } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockEntryPage";
import { StockExitPage } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockExitPage";
import { StockMovementsTable } from "@/modules/operacional/estoque-erp/nicho/madereira/components/StockMovementsTable";
import { WoodStockByLengthTable } from "@/modules/operacional/estoque-erp/nicho/madereira/components/WoodStockByLengthTable";
import { MadeirasManager } from "@/modules/operacional/estoque-erp/nicho/madereira/components/MadeirasManager";
import { CategoryManager } from "@/modules/operacional/estoque-erp/nicho/madereira/components/CategoryManager";

import { DofLotesPage } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofLotesPage";
import { CreateDofLoteDialogRefactored } from "@/modules/operacional/estoque/nicho/madereira/components/dof/CreateDofLoteDialogRefactored";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { useSidebar } from "@/core/ui/library/sidebar";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/core/ui/library/alert-dialog";
import { toast } from "sonner";

const Estoque = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [movements] = useState([]);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<{url: string, name: string} | null>(null);
  
  const { data: companyData, isAdmin, companies, setCompanyId } = useCompanyScope();
  const { open: isSidebarOpen } = useSidebar();

  // Usar companyCode diretamente do hook useCompanyScope
  const isMadereira = companyData.companyCode === COMPANY_CODES.MADEIRAS;
  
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

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [essence, setEssence] = useState('');
  const [caliber, setCaliber] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [unitFilter, setUnitFilter] = useState(''); // Filtro por unidade
  const [onlyDofMadeiras, setOnlyDofMadeiras] = useState(false); // Filtro para mostrar apenas madeiras que precisam de DOF
  const [sortColumn, setSortColumn] = useState<string | null>(null); // Coluna atual de ordenação
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc'); // Direção da ordenação
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(50); // 10, 20, 50, 100 ou -1 (todos)
  const [dofDialogOpen, setDofDialogOpen] = useState(false);
  const [isInventoryVisible, setIsInventoryVisible] = useState(true);

  // OTIMIZAÇÃO: Debounce nos filtros de busca para evitar queries excessivas
  const debouncedSearch = useDebounce(search, 300);
  const debouncedCaliber = useDebounce(caliber, 300);

  // SEMPRE usar companyId do hook ao invés de selectedCompany local
  const effectiveCompanyId = companyData.companyId;

  // OTIMIZAÇÃO: Usar valores debounced para evitar queries enquanto usuário digita
  const { data: productsResult = { items: [], count: 0 }, isLoading } = useQuery({
    queryKey: ['products', effectiveCompanyId, page, pageSize, debouncedSearch, essence, debouncedCaliber, categoryFilter, unitFilter, onlyDofMadeiras],
    queryFn: async () => {
      if (!effectiveCompanyId) return { items: [], count: 0 };

      // Buscar produtos com joins (usando apenas sistema novo)
      let query = supabase
        .from(TABLES.PRODUCTS)
        .select(`
          *,
          madeira:madeira_id(id, nome_popular, nome_cientifico, tipo_origem, trabalhamos_com, mostrar_no_dof)
        `, { count: 'exact' })
        .eq('hub_company_id', effectiveCompanyId);

      if (debouncedSearch) {
        const term = debouncedSearch.replace(/'/g, "''");
        query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
      }
      // Filtrar APENAS por nome popular da madeira (tabela mod_estoque_produto_madeira)
      if (essence && essence !== 'all') {
        // Filtrar por nome popular da madeira relacionada via join
        query = query.ilike('madeira.nome_popular', `%${essence}%`);
      }
      if (debouncedCaliber) query = query.ilike('wood_caliber', `%${debouncedCaliber}%`);
      if (categoryFilter) query = query.eq('category_id', categoryFilter);
      if (unitFilter) query = query.eq('unit_of_measure', unitFilter);

      // Se pageSize for -1, buscar todos (sem range). Caso contrário, aplicar paginação
      let finalQuery = query.order('name');
      if (pageSize > 0) {
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        finalQuery = finalQuery.range(from, to);
      }
      // Se pageSize === -1, não aplicar range (buscar todos)

      const { data, error, count } = await finalQuery;

      if (error) {
        console.error('Erro na query de produtos:', error);
        throw error;
      }
      
      // Buscar categorias separadamente para fazer join manual
      const categoryIds = [...new Set((data || []).map(p => p.category_id).filter(Boolean))];
      let categoryMap = new Map();
      
      if (categoryIds.length > 0) {
        const { data: categoriesData } = await supabase
          .from(TABLES.CATEGORIES)
          .select('id, name')
          .in('id', categoryIds);
        
        if (categoriesData) {
          categoryMap = new Map(categoriesData.map(c => [c.id, c]));
        }
      }
      
      let items = (data || []).map(p => {
        // Processar join de madeira (Supabase retorna como objeto aninhado ou null)
        const madeiraJoin = p.madeira;
        let madeiraData = null;
        
        // DEBUG: Log completo para entender o formato dos dados
        if (p.madeira_id) {
          console.log('[Estoque] DEBUG - Processando produto com madeira_id:', {
            produtoId: p.id,
            produtoNome: p.name,
            madeiraId: p.madeira_id,
            madeiraJoinType: typeof madeiraJoin,
            madeiraJoinIsArray: Array.isArray(madeiraJoin),
            madeiraJoin: madeiraJoin,
            produtoCompleto: p
          });
        }
        
        if (madeiraJoin) {
          // Supabase pode retornar como objeto único ou array
          if (Array.isArray(madeiraJoin)) {
            madeiraData = madeiraJoin.length > 0 ? madeiraJoin[0] : null;
            console.log('[Estoque] DEBUG - Madeira retornada como array:', madeiraData);
          } else if (typeof madeiraJoin === 'object' && madeiraJoin !== null) {
            madeiraData = madeiraJoin;
            console.log('[Estoque] DEBUG - Madeira retornada como objeto:', madeiraData);
          }
        }
        
        // Log para debug se não houver madeira mas tiver madeira_id
        if (p.madeira_id && !madeiraData) {
          console.warn('[Estoque] ⚠️ Produto com madeira_id mas sem dados de madeira:', {
            produtoId: p.id,
            produtoNome: p.name,
            madeiraId: p.madeira_id,
            madeiraJoinType: typeof madeiraJoin,
            madeiraJoin: madeiraJoin,
            todasChaves: Object.keys(p)
          });
        }
        
        // Buscar categoria do mapa manual
        const categoriaData = p.category_id ? categoryMap.get(p.category_id) || null : null;
        
        return {
          id: p.id,
          name: p.name,
          sku: p.sku,
          category: p.category_id,
          categoria: categoriaData, // Objeto completo da categoria
          categoryName: categoriaData?.name || null, // Nome da categoria do join
          description: p.description,
          costPrice: p.cost || 0,
          sellPrice: p.price || 0,
          minStock: p.min_stock_quantity || 0,
          currentStock: p.stock_quantity || 0,
          isActive: p.is_active,
          createdAt: p.created_at,
          imageUrl: p.image_url,
          // Usar APENAS dados da tabela madeira (sem fallback para wood_essence legado)
          woodEssence: madeiraData?.nome_popular || null, // Apenas da tabela madeira
          madeira: madeiraData, // Objeto completo da madeira (pode ser null)
          madeira_id: p.madeira_id, // ID da FK
          woodCaliber: p.wood_caliber || '',
          wood_length: p.wood_length || 0,
          qr_code: p.qr_code || '',
          unit_of_measure: p.unit_of_measure || 'un'
        };
      });
      
      // Filtrar apenas produtos de madeiras que precisam de DOF (se filtro ativo)
      let filteredItems = items;
      if (onlyDofMadeiras) {
        filteredItems = items.filter(item => {
          const madeira = item.madeira;
          return madeira && madeira.mostrar_no_dof === true;
        });
      }

      return { items: filteredItems, count: onlyDofMadeiras ? filteredItems.length : (count || 0) };
    },
    enabled: !!effectiveCompanyId,
    staleTime: 2 * 60 * 1000, // 2 minutos - produtos mudam moderadamente
    gcTime: 5 * 60 * 1000, // 5 minutos
    refetchOnWindowFocus: false,
  });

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
  const handleSort = (column: string) => {
    if (sortColumn === column) {
      // Se já está ordenando por essa coluna, inverte a direção
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Se é uma nova coluna, ordena em ordem ascendente
      setSortColumn(column);
      setSortDirection('asc');
    }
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
            aValue = a.categoryName || '';
            bValue = b.categoryName || '';
            break;
          case 'essence':
            aValue = a.woodEssence || '';
            bValue = b.woodEssence || '';
            break;
          case 'caliber':
            aValue = a.woodCaliber || '';
            bValue = b.woodCaliber || '';
            break;
          case 'stock':
            aValue = a.currentStock || 0;
            bValue = b.currentStock || 0;
            break;
          case 'minStock':
            aValue = a.minStock || 0;
            bValue = b.minStock || 0;
            break;
          case 'cost':
            aValue = a.costPrice || 0;
            bValue = b.costPrice || 0;
            break;
          case 'price':
            aValue = a.sellPrice || 0;
            bValue = b.sellPrice || 0;
            break;
          case 'status':
            aValue = a.isActive ? 1 : 0;
            bValue = b.isActive ? 1 : 0;
            break;
          default:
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
          table: TABLES.PRODUCTS,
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

  const criticalProducts = products.filter(p => p.currentStock <= p.minStock);
  const totalCostValue = products.reduce((sum, p) => sum + (p.costPrice * p.currentStock), 0);
  const totalSellValue = products.reduce((sum, p) => sum + (p.sellPrice * p.currentStock), 0);


  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" className="h-8" onClick={() => navigate('/home')}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            <span className="text-xs">Voltar</span>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Estoque & Produtos</h1>
            <p className="text-muted-foreground">Gerencie produtos e movimentações de estoque</p>
          </div>
        </div>
        <div className="flex gap-2 items-center">
          {isAdmin && companies.length > 0 && (
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <Select
                value={companyData.companyId || ""}
                onValueChange={(value) => {
                  setCompanyId(value);
                  setPage(1); // Reset página ao mudar empresa
                }}
              >
                <SelectTrigger className="w-[200px] h-8 text-xs">
                  <SelectValue placeholder="Selecione empresa" />
                </SelectTrigger>
                <SelectContent>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <Button 
            variant={isInventoryVisible ? "default" : "outline"}
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => {
              setIsInventoryVisible(!isInventoryVisible);
            }}
            title="Inventário"
          >
            <BarChart3 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* KPIs Summary - Design Unificado e Responsivo */}
      {isInventoryVisible && (
        <Card className={`${isSidebarOpen ? 'p-3 md:p-4' : 'p-4'} bg-gradient-to-br from-background to-muted/20 border-2`}>
        <div className={`grid gap-3 ${
          isSidebarOpen 
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5' 
            : 'grid-cols-1 md:grid-cols-5'
        }`}>
          <div className={`flex items-center ${isSidebarOpen ? 'gap-2 md:gap-3 p-2 md:p-3' : 'gap-3 p-3'} rounded-lg bg-background/50 border border-border/50 hover:bg-background/80 transition-colors`}>
            <div className={`${isSidebarOpen ? 'p-1.5 md:p-2' : 'p-2'} rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex-shrink-0`}>
              <Package className={isSidebarOpen ? 'h-4 w-4 md:h-5 md:w-5' : 'h-5 w-5'} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`${isSidebarOpen ? 'text-[10px] md:text-xs' : 'text-xs'} font-medium text-muted-foreground mb-0.5 truncate`}>Total Produtos</p>
              <p className={`${isSidebarOpen ? 'text-base md:text-lg' : 'text-lg'} font-bold text-foreground`}>
                {isLoading ? '...' : totalProducts}
              </p>
              <p className={`${isSidebarOpen ? 'text-[9px] md:text-[10px]' : 'text-[10px]'} text-muted-foreground mt-0.5 truncate`}>
                {isLoading ? 'Carregando...' : `Exibindo ${products.length} de ${totalProducts}`}
              </p>
            </div>
          </div>

          <div className={`flex items-center ${isSidebarOpen ? 'gap-2 md:gap-3 p-2 md:p-3' : 'gap-3 p-3'} rounded-lg bg-background/50 border border-border/50 hover:bg-background/80 transition-colors`}>
            <div className={`${isSidebarOpen ? 'p-1.5 md:p-2' : 'p-2'} rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex-shrink-0`}>
              <DollarSign className={isSidebarOpen ? 'h-4 w-4 md:h-5 md:w-5' : 'h-5 w-5'} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`${isSidebarOpen ? 'text-[10px] md:text-xs' : 'text-xs'} font-medium text-muted-foreground mb-0.5 truncate`}>Valor Estoque (Custo)</p>
              <p className={`${isSidebarOpen ? 'text-base md:text-lg' : 'text-lg'} font-bold text-foreground`}>
                {formatCurrency(totalCostValue)}
              </p>
              <p className={`${isSidebarOpen ? 'text-[9px] md:text-[10px]' : 'text-[10px]'} text-muted-foreground mt-0.5 truncate`}>
                Custo total do estoque
              </p>
            </div>
          </div>

          <div className={`flex items-center ${isSidebarOpen ? 'gap-2 md:gap-3 p-2 md:p-3' : 'gap-3 p-3'} rounded-lg bg-background/50 border border-border/50 hover:bg-background/80 transition-colors`}>
            <div className={`${isSidebarOpen ? 'p-1.5 md:p-2' : 'p-2'} rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex-shrink-0`}>
              <TrendingDown className={isSidebarOpen ? 'h-4 w-4 md:h-5 md:w-5' : 'h-5 w-5'} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`${isSidebarOpen ? 'text-[10px] md:text-xs' : 'text-xs'} font-medium text-muted-foreground mb-0.5 truncate`}>Valor Estoque (Venda)</p>
              <p className={`${isSidebarOpen ? 'text-base md:text-lg' : 'text-lg'} font-bold text-foreground`}>
                {formatCurrency(totalSellValue)}
              </p>
              <p className={`${isSidebarOpen ? 'text-[9px] md:text-[10px]' : 'text-[10px]'} text-muted-foreground mt-0.5 truncate`}>
                Valor de venda do estoque
              </p>
            </div>
          </div>

          <div className={`flex items-center ${isSidebarOpen ? 'gap-2 md:gap-3 p-2 md:p-3' : 'gap-3 p-3'} rounded-lg bg-background/50 border border-red-300/50 dark:border-red-700/50 hover:bg-background/80 transition-colors`}>
            <div className={`${isSidebarOpen ? 'p-1.5 md:p-2' : 'p-2'} rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex-shrink-0`}>
              <AlertTriangle className={isSidebarOpen ? 'h-4 w-4 md:h-5 md:w-5' : 'h-5 w-5'} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`${isSidebarOpen ? 'text-[10px] md:text-xs' : 'text-xs'} font-medium text-muted-foreground mb-0.5 truncate`}>Estoque Crítico</p>
              <p className={`${isSidebarOpen ? 'text-base md:text-lg' : 'text-lg'} font-bold text-red-600 dark:text-red-400`}>
                {criticalProducts.length}
              </p>
              <p className={`${isSidebarOpen ? 'text-[9px] md:text-[10px]' : 'text-[10px]'} text-muted-foreground mt-0.5 truncate`}>
                Produtos abaixo do mínimo
              </p>
            </div>
          </div>

          <div className={`flex items-center ${isSidebarOpen ? 'gap-2 md:gap-3 p-2 md:p-3' : 'gap-3 p-3'} rounded-lg bg-background/50 border border-border/50 hover:bg-background/80 transition-colors`}>
            <div className={`${isSidebarOpen ? 'p-1.5 md:p-2' : 'p-2'} rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex-shrink-0`}>
              <BarChart3 className={isSidebarOpen ? 'h-4 w-4 md:h-5 md:w-5' : 'h-5 w-5'} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`${isSidebarOpen ? 'text-[10px] md:text-xs' : 'text-xs'} font-medium text-muted-foreground mb-0.5 truncate`}>Movimentações</p>
              <p className={`${isSidebarOpen ? 'text-base md:text-lg' : 'text-lg'} font-bold text-foreground`}>
                {movements.length}
              </p>
              <p className={`${isSidebarOpen ? 'text-[9px] md:text-[10px]' : 'text-[10px]'} text-muted-foreground mt-0.5 truncate`}>
                Esta semana
              </p>
            </div>
          </div>
        </div>

        {/* Seção de Metros Cúbicos por Essência */}
        {showEssenceDashboard && (
          <div className="mt-4 pt-4 border-t border-border/50">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent"></div>
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-2 flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5" />
                Metros Cúbicos por Essência
              </span>
              <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent"></div>
            </div>
            <Collapsible>
              <CollapsibleTrigger asChild>
                <Button variant="outline" size="sm" className="w-full mb-3 text-xs">
                  <ChevronsUpDown className="h-3.5 w-3.5 mr-2" />
                  {cubicMeterData.length === 0 ? 'Ver Essências Cadastradas' : `Ver ${cubicMeterData.length} Essências`}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                {cubicMeterData.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-xs text-muted-foreground">
                      Nenhuma essência cadastrada para DOF
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cubicMeterData.map((item) => (
                      <div key={item.id} className="flex justify-between items-center border-b pb-2 last:border-0">
                        <div>
                          <p className="text-sm font-medium">{item.essence}</p>
                          {item.scientificName && (
                            <p className="text-xs text-muted-foreground italic">
                              {item.scientificName}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {item.totalPieces} peças
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`text-sm font-bold ${item.totalCubicMeters === 0 ? 'text-muted-foreground' : ''}`}>
                            {item.totalCubicMeters.toFixed(4)} m³
                          </p>
                          {item.totalCubicMeters === 0 && (
                            <p className="text-xs text-orange-600">Sem estoque</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CollapsibleContent>
            </Collapsible>
          </div>
        )}
      </Card>
      )}

      <Tabs defaultValue="produtos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
          <TabsTrigger value="categorias">Categorias</TabsTrigger>
          <TabsTrigger value="estoque">Estoque</TabsTrigger>
          <TabsTrigger value="inventario">Inventário</TabsTrigger>
          {isMadereira && (
            <TabsTrigger value="madeiras">Madeiras</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="produtos" className="space-y-4">
          {/* Header com ações */}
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
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">
                      Produtos Cadastrados
                    </h2>
                    <p className="text-muted-foreground text-xs">
                      Gerencie seu inventário de produtos e estoque
                    </p>
                  </div>
                </div>
                
                {/* Botões de ação */}
                <div className="flex items-center gap-2">
                  <Button 
                    onClick={() => {
                      setEditingProduct(null);
                      setIsProductFormOpen(true);
                    }}
                    size="sm"
                    className="h-7 px-2.5 gap-1.5 text-xs shadow-sm hover:shadow-md transition-shadow"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Novo Produto
                  </Button>

                  {/* Separador visual */}
                  <div className="h-6 w-px bg-border" />

                  {/* Botão de filtros */}
                  <Button
                    variant={isFiltersOpen ? "default" : "outline"}
                    size="sm"
                    onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                    className="h-7 w-7 p-0 relative"
                    title="Filtros"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    {(search || essence || caliber || categoryFilter || unitFilter || onlyDofMadeiras) && (
                      <Badge variant="secondary" className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px] font-semibold">
                        {[
                          search ? 1 : 0,
                          essence ? 1 : 0,
                          caliber ? 1 : 0,
                          categoryFilter ? 1 : 0,
                          unitFilter ? 1 : 0,
                          onlyDofMadeiras ? 1 : 0
                        ].reduce((a, b) => a + b, 0)}
                      </Badge>
                    )}
                  </Button>
                  
                  {effectiveCompanyId && (
                    <StockImportExport 
                      companyId={effectiveCompanyId}
                      companyCode={companyData.companyCode}
                      products={products}
                    />
                  )}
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
                    <label htmlFor="page-size" className="text-xs text-muted-foreground whitespace-nowrap hidden sm:block">
                      Por página:
                    </label>
                    <Select
                      value={pageSize === -1 ? 'all' : pageSize.toString()}
                      onValueChange={(value) => {
                        const newPageSize = value === 'all' ? -1 : parseInt(value);
                        setPageSize(newPageSize);
                        setPage(1);
                      }}
                    >
                      <SelectTrigger id="page-size" className="h-7 w-16 text-xs font-medium">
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
                  <div className={`grid grid-cols-1 gap-3 ${isMadereira ? 'md:grid-cols-6' : 'md:grid-cols-3'}`}>
                <div className={isMadereira ? 'md:col-span-2' : ''}>
                  <Input
                    placeholder="Buscar por nome ou SKU..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                {!isMadereira && categories.length > 0 && (
                  <Select value={categoryFilter} onValueChange={(value) => { setCategoryFilter(value); setPage(1); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todas Categorias" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {/* Filtro por Unidade - Sempre visível */}
                <Select value={unitFilter} onValueChange={(value) => { setUnitFilter(value); setPage(1); }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todas Unidades" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="un">Unidade/Peça (un)</SelectItem>
                    <SelectItem value="kg">Quilograma (kg)</SelectItem>
                    <SelectItem value="m">Metro Linear (m)</SelectItem>
                    <SelectItem value="m2">Metro Quadrado (m²)</SelectItem>
                    <SelectItem value="m3">Metro Cúbico (m³)</SelectItem>
                  </SelectContent>
                </Select>
                {isMadereira && (
                  <>
                    <Select value={essence} onValueChange={(value) => { setEssence(value); setPage(1); }}>
                      <SelectTrigger>
                        <SelectValue placeholder="Essência" />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        <SelectItem value="all">Todas Essências</SelectItem>
                        {essenciasParaDof.map((essenceName) => (
                          <SelectItem key={essenceName} value={essenceName}>
                            {essenceName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="Bitola..."
                      value={caliber}
                      onChange={(e) => {
                        setCaliber(e.target.value);
                        setPage(1);
                      }}
                    />
                    <div className="flex items-center gap-2">
                      <Switch
                        id="only-dof-madeiras"
                        checked={onlyDofMadeiras}
                        onCheckedChange={(checked) => {
                          setOnlyDofMadeiras(checked);
                          setPage(1);
                        }}
                      />
                      <Label 
                        htmlFor="only-dof-madeiras" 
                        className="text-sm font-normal cursor-pointer whitespace-nowrap"
                      >
                        Apenas DOF
                      </Label>
                    </div>
                  </>
                )}
                  </div>
                  {(search || essence || caliber || categoryFilter || unitFilter || onlyDofMadeiras) && (
                    <div className="mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSearch('');
                          setEssence('');
                          setCaliber('');
                          setCategoryFilter('');
                          setUnitFilter('');
                          setOnlyDofMadeiras(false);
                          setSortColumn(null);
                          setSortDirection('asc');
                          setPage(1);
                        }}
                      >
                        Limpar Filtros
                      </Button>
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
            </div>
          </Card>

          {isLoading ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4 animate-pulse" />
              <p className="text-muted-foreground">Carregando produtos...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhum produto cadastrado</h3>
              <p className="text-muted-foreground mb-6">
                Comece cadastrando seu primeiro produto no estoque
              </p>
              <Button 
                onClick={() => setIsProductFormOpen(true)}
                size="sm"
                className="h-8"
              >
                <Plus className="h-3.5 w-3.5 mr-2" />
                Cadastrar Produto
              </Button>
            </div>
          ) : viewMode === 'list' ? (
            <>
              <Card className="border-gray-200 dark:border-gray-700 shadow-sm">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gradient-to-r from-slate-50 to-gray-50 dark:from-gray-800 dark:to-gray-900 border-b-2 border-gray-200 dark:border-gray-700 hover:bg-gradient-to-r hover:from-slate-50 hover:to-gray-50 dark:hover:from-gray-800 dark:hover:to-gray-900">
                        <TableHead 
                          className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[100px] rounded-tl-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          onClick={() => handleSort('sku')}
                        >
                          <div className="flex items-center gap-1">
                            <PackageCheck className="h-3.5 w-3.5" />
                            <span className="text-xs">SKU</span>
                            {sortColumn === 'sku' ? (
                              sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-40" />
                            )}
                          </div>
                        </TableHead>
                        <TableHead 
                          className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[180px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          onClick={() => handleSort('name')}
                        >
                          <div className="flex items-center gap-1">
                            <Package className="h-3.5 w-3.5" />
                            <span className="text-xs">Produto</span>
                            {sortColumn === 'name' ? (
                              sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-40" />
                            )}
                          </div>
                        </TableHead>
                        {!isMadereira && (
                          <TableHead 
                            className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[120px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            onClick={() => handleSort('category')}
                          >
                            <div className="flex items-center gap-1">
                              <span className="text-xs">Categoria</span>
                              {sortColumn === 'category' ? (
                                sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                              ) : (
                                <ArrowUpDown className="h-3 w-3 opacity-40" />
                              )}
                            </div>
                          </TableHead>
                        )}
                        {isMadereira && (
                          <>
                            <TableHead 
                              className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[120px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                              onClick={() => handleSort('category')}
                            >
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Categoria</span>
                                {sortColumn === 'category' ? (
                                  sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                                ) : (
                                  <ArrowUpDown className="h-3 w-3 opacity-40" />
                                )}
                              </div>
                            </TableHead>
                            <TableHead 
                              className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[120px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                              onClick={() => handleSort('essence')}
                            >
                              <div className="flex items-center gap-1">
                                <TreePine className="h-3.5 w-3.5" />
                                <span className="text-xs">Essência</span>
                                {sortColumn === 'essence' ? (
                                  sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                                ) : (
                                  <ArrowUpDown className="h-3 w-3 opacity-40" />
                                )}
                              </div>
                            </TableHead>
                            <TableHead 
                              className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[90px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                              onClick={() => handleSort('caliber')}
                            >
                              <div className="flex items-center gap-1">
                                <span className="text-xs">Bitola</span>
                                {sortColumn === 'caliber' ? (
                                  sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                                ) : (
                                  <ArrowUpDown className="h-3 w-3 opacity-40" />
                                )}
                              </div>
                            </TableHead>
                            <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[80px]">
                              <span className="text-xs">Unid.</span>
                            </TableHead>
                            <TableHead className="font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[80px]">
                              <span className="text-xs">Vol (m³)</span>
                            </TableHead>
                          </>
                        )}
                        <TableHead 
                          className="text-right font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[90px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          onClick={() => handleSort('stock')}
                        >
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-xs">Estoque</span>
                            <TrendingDown className="h-3.5 w-3.5" />
                            {sortColumn === 'stock' ? (
                              sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-40" />
                            )}
                          </div>
                        </TableHead>
                        <TableHead 
                          className="text-right font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[85px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          onClick={() => handleSort('minStock')}
                        >
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-xs">Mín.</span>
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {sortColumn === 'minStock' ? (
                              sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-40" />
                            )}
                          </div>
                        </TableHead>
                        <TableHead 
                          className="text-right font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[95px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          onClick={() => handleSort('cost')}
                        >
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-xs">Custo</span>
                            <DollarSign className="h-3.5 w-3.5" />
                            {sortColumn === 'cost' ? (
                              sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-40" />
                            )}
                          </div>
                        </TableHead>
                        <TableHead 
                          className="text-right font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[95px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          onClick={() => handleSort('price')}
                        >
                          <div className="flex items-center justify-end gap-1">
                            <span className="text-xs">Venda</span>
                            <DollarSign className="h-3.5 w-3.5" />
                            {sortColumn === 'price' ? (
                              sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-40" />
                            )}
                          </div>
                        </TableHead>
                        <TableHead 
                          className="text-center font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[110px] cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          onClick={() => handleSort('status')}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <span className="text-xs">Status</span>
                            {sortColumn === 'status' ? (
                              sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
                            ) : (
                              <ArrowUpDown className="h-3 w-3 opacity-40" />
                            )}
                          </div>
                        </TableHead>
                        <TableHead className="text-center font-semibold text-gray-700 dark:text-gray-200 py-3 px-2 w-[70px] rounded-tr-lg">
                          <span className="text-xs">Ações</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products.map((product, index) => {
                        const stockInfo = getStockStatus(product.currentStock, product.minStock);
                        const isLowStock = product.currentStock <= product.minStock;
                        const isOutOfStock = product.currentStock === 0;
                        
                        return (
                          <TableRow 
                            key={product.id}
                            className={`
                              transition-all duration-200 border-b border-gray-100 dark:border-gray-800
                              ${isOutOfStock ? 'bg-red-50/50 dark:bg-red-950/20 border-l-4 border-l-red-500' : ''}
                              ${isLowStock && !isOutOfStock ? 'bg-amber-50/50 dark:bg-amber-950/20 border-l-4 border-l-amber-500' : ''}
                              ${!isLowStock && !isOutOfStock ? 'hover:bg-gray-50 dark:hover:bg-gray-800/50' : ''}
                            `}
                          >
                            <TableCell className="py-2.5 px-2">
                              <span className="font-mono text-xs font-medium text-gray-700 dark:text-gray-300 truncate block">
                                {product.sku || '-'}
                              </span>
                            </TableCell>
                            <TableCell className="py-2.5 px-2">
                              <div className="flex flex-col min-w-0">
                                <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                                  {product.name}
                                </span>
                                {product.description && (
                                  <span className="text-[10px] text-muted-foreground mt-0.5 truncate">
                                    {product.description}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            {!isMadereira && (
                              <TableCell className="py-2.5 px-2">
                                {product.categoryName ? (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 truncate max-w-full">
                                    <span className="truncate block">{product.categoryName}</span>
                                  </Badge>
                                ) : (
                                  <span className="text-xs text-muted-foreground">-</span>
                                )}
                              </TableCell>
                            )}
                            {isMadereira && (
                              <>
                                <TableCell className="py-2.5 px-2">
                                  {product.categoryName ? (
                                    <Badge variant="outline" className="text-[10px] px-1.5 py-0.5 truncate max-w-full">
                                      <span className="truncate block">{product.categoryName}</span>
                                    </Badge>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">-</span>
                                  )}
                                </TableCell>
                                <TableCell className="py-2.5 px-2">
                                  {product.madeira?.nome_popular ? (
                                    <div className="flex flex-col min-w-0">
                                      <span className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">
                                        {product.madeira.nome_popular}
                                      </span>
                                      {product.madeira.nome_cientifico && (
                                        <span className="text-[10px] text-muted-foreground italic truncate">
                                          {product.madeira.nome_cientifico}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">-</span>
                                  )}
                                </TableCell>
                                <TableCell className="py-2.5 px-2">
                                  <span className="text-xs text-gray-700 dark:text-gray-300 truncate block">
                                    {product.woodCaliber || '-'}
                                  </span>
                                </TableCell>
                                <TableCell className="py-2.5 px-2">
                                  <Badge variant="secondary" className="text-[10px] font-medium px-1.5 py-0.5">
                                    {product.unit_of_measure || 'un'}
                                  </Badge>
                                </TableCell>
                                <TableCell className="py-2.5 px-2">
                                  {(() => {
                                    const vol = calculateWoodVolume({
                                      unitOfMeasure: product.unit_of_measure,
                                      woodCaliber: product.woodCaliber,
                                      woodLength: product.wood_length,
                                      quantity: product.currentStock
                                    });
                                    return (
                                      <span className="text-xs text-gray-700 dark:text-gray-300 font-mono">
                                        {vol > 0 ? vol.toFixed(3) : '-'}
                                      </span>
                                    );
                                  })()}
                                </TableCell>
                              </>
                            )}
                            <TableCell className="text-right py-2.5 px-2">
                              <div className="flex flex-col items-end">
                                <span className={`text-xs font-semibold ${
                                  isOutOfStock ? 'text-red-600 dark:text-red-400' : 
                                  isLowStock ? 'text-amber-600 dark:text-amber-400' : 
                                  'text-gray-900 dark:text-gray-100'
                                }`}>
                                  {product.currentStock.toLocaleString('pt-BR')}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  {product.unit_of_measure || 'un'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right py-2.5 px-2">
                              <div className="flex flex-col items-end">
                                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                                  {product.minStock.toLocaleString('pt-BR')}
                                </span>
                                <span className="text-[10px] text-muted-foreground">
                                  {product.unit_of_measure || 'un'}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right py-2.5 px-2">
                              <span className="text-xs font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                {formatCurrency(product.costPrice || 0)}
                              </span>
                            </TableCell>
                            <TableCell className="text-right py-2.5 px-2">
                              <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                                {formatCurrency(product.sellPrice || 0)}
                              </span>
                            </TableCell>
                            <TableCell className="text-center py-2.5 px-2">
                              <Badge 
                                variant={stockInfo.color as any}
                                className={`
                                  font-medium px-2 py-0.5 text-[10px]
                                  ${stockInfo.status === 'Sem Estoque' ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300 border-red-300 dark:border-red-700' : ''}
                                  ${stockInfo.status === 'Estoque Baixo' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700' : ''}
                                  ${stockInfo.status === 'Normal' ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 border-green-300 dark:border-green-700' : ''}
                                `}
                              >
                                {stockInfo.status === 'Sem Estoque' ? 'Sem' : stockInfo.status === 'Estoque Baixo' ? 'Baixo' : 'Normal'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center py-2.5 px-2">
                              <div className="flex items-center justify-center">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingProduct(product);
                                    setIsProductFormOpen(true);
                                  }}
                                  className="h-7 w-7 p-0 text-blue-600 hover:bg-blue-500/10 dark:text-blue-400 dark:hover:bg-blue-400/10"
                                  title="Editar produto"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* Paginação */}
                {pageSize > 0 && (
                  <div className="flex items-center justify-end border-t py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1 || totalPages === 0}
                        className="h-7 w-7 p-0"
                        title="Página anterior"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <div className="flex items-center gap-2 px-3">
                        <span className="text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">{page}</span> de {totalPages || 1}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.min(totalPages || 1, p + 1))}
                        disabled={page >= (totalPages || 1) || totalPages === 0}
                        className="h-7 w-7 p-0"
                        title="Próxima página"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {products.map((product) => {
                  const stockInfo = getStockStatus(product.currentStock, product.minStock);
                  const isOutOfStock = stockInfo.status === 'Sem Estoque';
                  const isLowStock = stockInfo.status === 'Estoque Baixo';
                  
                  return (
                    <Card 
                      key={product.id} 
                      className="overflow-hidden group hover:shadow-xl transition-all duration-300 border border-border/50 hover:border-primary/30 bg-card flex flex-col"
                    >
                      {/* Imagem do produto ou placeholder com título */}
                      {product.imageUrl ? (
                        <div 
                          className="w-full h-32 bg-muted flex items-center justify-center overflow-hidden cursor-pointer hover:opacity-95 transition-opacity relative group/image"
                          onClick={() => setSelectedImage({url: product.imageUrl, name: product.name})}
                        >
                          <img 
                            src={product.imageUrl} 
                            alt={product.name}
                            className="w-full h-full object-cover group-hover/image:scale-105 transition-transform duration-300"
                          />
                          {/* Badge de estoque */}
                          <Badge 
                            variant={stockInfo.color as any}
                            className={`
                              absolute top-2 right-2 text-[10px] px-2 py-0.5 font-semibold rounded-md z-10 shadow-sm
                              ${isOutOfStock ? 'bg-red-500/10 text-red-700 dark:bg-red-500/20 dark:text-red-400 border border-red-300/50 dark:border-red-700/50' : ''}
                              ${isLowStock ? 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border border-amber-300/50 dark:border-amber-700/50' : ''}
                              ${stockInfo.status === 'Normal' ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-300/50 dark:border-emerald-700/50' : ''}
                            `}
                          >
                            {stockInfo.status === 'Sem Estoque' ? 'Sem' : stockInfo.status === 'Estoque Baixo' ? 'Baixo' : 'Normal'}
                          </Badge>
                          {product.require_dof && (
                            <Badge className="absolute bottom-2 right-2 bg-primary/90 backdrop-blur-sm text-primary-foreground border-0 text-[10px] px-1.5 py-0.5 font-semibold shadow-sm">
                              DOF
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <div className="w-full h-16 bg-gradient-to-br from-muted/80 to-muted/40 flex flex-col items-start justify-center relative p-3">
                          <CardTitle className="text-lg font-bold leading-tight line-clamp-1 text-foreground text-left mb-0.5">
                            {product.name}
                          </CardTitle>
                          {product.sku && (
                            <CardDescription className="text-[10px] text-muted-foreground/70 font-medium text-left">
                              SKU: <span className="font-semibold">{product.sku}</span>
                            </CardDescription>
                          )}
                          {/* Badge de estoque */}
                          <Badge 
                            variant={stockInfo.color as any}
                            className={`
                              absolute top-3 right-3 text-[10px] px-2 py-0.5 font-semibold rounded-md z-10 shadow-sm
                              ${isOutOfStock ? 'bg-red-500/10 text-red-700 dark:bg-red-500/20 dark:text-red-400 border border-red-300/50 dark:border-red-700/50' : ''}
                              ${isLowStock ? 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border border-amber-300/50 dark:border-amber-700/50' : ''}
                              ${stockInfo.status === 'Normal' ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-300/50 dark:border-emerald-700/50' : ''}
                            `}
                          >
                            {stockInfo.status === 'Sem Estoque' ? 'Sem' : stockInfo.status === 'Estoque Baixo' ? 'Baixo' : 'Normal'}
                          </Badge>
                          {product.require_dof && (
                            <Badge className="absolute bottom-1.5 right-1.5 bg-primary/90 backdrop-blur-sm text-primary-foreground border-0 text-[10px] px-1.5 py-0.5 font-semibold shadow-sm">
                              DOF
                            </Badge>
                          )}
                        </div>
                      )}

                      {/* Header melhorado */}
                      <CardHeader className="p-3.5 pb-3 space-y-1.5 bg-gradient-to-b from-transparent to-muted/20">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex-1 min-w-0">
                            {product.categoryName ? (
                              <div className="mb-1.5 flex items-center gap-1.5">
                                <span className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wide">Categoria:</span>
                                <Badge variant="outline" className="text-xs px-2 py-0.5 h-5 font-semibold bg-primary/8 border-primary/25 text-primary shadow-sm">
                                  {product.categoryName}
                                </Badge>
                              </div>
                            ) : null}
                            {product.imageUrl && (
                              <>
                                <CardTitle className="text-sm font-bold leading-snug line-clamp-2 text-foreground">
                                  {product.name}
                                </CardTitle>
                                {product.sku && (
                                  <CardDescription className="text-[10px] text-muted-foreground/80 font-medium mt-0.5">
                                    SKU: <span className="font-semibold">{product.sku}</span>
                                  </CardDescription>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </CardHeader>

                      {/* Conteúdo organizado */}
                      <CardContent className="p-3.5 flex-1 flex flex-col gap-3">
                        {/* Seção 1: Informações do Produto */}
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent"></div>
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2">Informações</span>
                            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent"></div>
                          </div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                            {isMadereira && (
                              <>
                                <div className="flex items-center justify-between gap-3 col-span-2">
                                  <span className="text-xs font-medium text-muted-foreground/90 whitespace-nowrap">Essência</span>
                                  <div className="flex-1 min-w-0 text-right">
                                    <span className="text-xs font-semibold text-foreground">
                                      {product.madeira?.nome_popular || '-'}
                                    </span>
                                    {product.madeira?.nome_cientifico && (
                                      <span className="text-[10px] text-muted-foreground/70 italic ml-1.5">
                                        ({product.madeira.nome_cientifico})
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <span className="text-xs font-medium text-muted-foreground/90 whitespace-nowrap">Bitola</span>
                                  <span className="text-xs font-semibold text-foreground">
                                    {product.woodCaliber || '-'}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <span className="text-xs font-medium text-muted-foreground/90 whitespace-nowrap">Unidade</span>
                                  <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                                    {product.unit_of_measure || 'un'}
                                  </span>
                                </div>
                              </>
                            )}
                            {!isMadereira && (
                              <div className="flex items-center justify-between gap-3 col-span-2">
                                <span className="text-xs font-medium text-muted-foreground/90 whitespace-nowrap">Unidade</span>
                                <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                                  {product.unit_of_measure || 'un'}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Seção 2: Estoque */}
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent"></div>
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2">Estoque</span>
                            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent"></div>
                          </div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-medium text-muted-foreground/90 whitespace-nowrap">Atual</span>
                              <span className={`text-xs font-bold whitespace-nowrap ${
                                isOutOfStock ? 'text-red-600 dark:text-red-400' :
                                isLowStock ? 'text-amber-600 dark:text-amber-400' :
                                'text-emerald-600 dark:text-emerald-400'
                              }`}>
                                {product.currentStock.toLocaleString('pt-BR')} {product.unit_of_measure || 'un'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-medium text-muted-foreground/90 whitespace-nowrap">Mínimo</span>
                              <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                                {product.minStock.toLocaleString('pt-BR')} {product.unit_of_measure || 'un'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Seção 3: Preços */}
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent"></div>
                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2">Preços</span>
                            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-border to-transparent"></div>
                          </div>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-medium text-muted-foreground/90 whitespace-nowrap">Custo</span>
                              <span className="text-xs font-semibold text-foreground whitespace-nowrap">
                                {formatCurrency(product.costPrice || 0)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-medium text-muted-foreground/90 whitespace-nowrap">Venda</span>
                              <span className="text-xs font-bold text-primary whitespace-nowrap">
                                {formatCurrency(product.sellPrice || 0)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Adicionar estoque por tamanho se for produto de madeira */}
                        {isMadereira && (
                          product.name?.toLowerCase().includes('viga') ||
                          product.name?.toLowerCase().includes('tabua') ||
                          product.name?.toLowerCase().includes('tábua') ||
                          product.name?.toLowerCase().includes('sarrafo') ||
                          product.name?.toLowerCase().includes('caibro') ||
                          product.name?.toLowerCase().includes('ripa') ||
                          product.name?.toLowerCase().includes('coluna') ||
                          product.name?.toLowerCase().includes('cordao') ||
                          product.name?.toLowerCase().includes('cordão') ||
                          product.name?.toLowerCase().includes('deck') ||
                          product.name?.toLowerCase().includes('forro') ||
                          product.name?.toLowerCase().includes('prancha') ||
                          product.name?.toLowerCase().includes('ripao') ||
                          product.name?.toLowerCase().includes('ripão') ||
                          product.name?.toLowerCase().includes('rodape') ||
                          product.name?.toLowerCase().includes('rodapé')
                        ) && (
                          <div className="pt-2 mt-auto border-t">
                            <WoodStockByLengthTable 
                              productId={product.id}
                              companyId={effectiveCompanyId || ''}
                              readonly={true}
                            />
                          </div>
                        )}
                      </CardContent>

                      {/* Footer com botões */}
                      <div className="p-3.5 pt-3 border-t border-border/50 bg-gradient-to-b from-muted/20 to-muted/40 flex gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="flex-1 h-8 text-xs px-3 gap-1.5 font-medium text-blue-600 hover:bg-blue-500/10 hover:text-blue-700 dark:text-blue-400 dark:hover:bg-blue-400/10 transition-colors"
                          onClick={() => {
                            setEditingProduct(product);
                            setIsProductFormOpen(true);
                          }}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Editar
                        </Button>
                        <Button 
                          size="sm"
                          className="flex-1 h-8 text-xs px-3 gap-1.5 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={() => {
                            // Armazenar produto para adicionar ao orçamento
                            localStorage.setItem('pendingQuotationProduct', JSON.stringify({
                              id: product.id,
                              name: product.name,
                              price: product.sellPrice,
                              stock_quantity: product.currentStock,
                              sku: product.sku
                            }));
                            navigate('/comercial');
                          }}
                          disabled={product.currentStock === 0}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Orçamento
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Paginação para grade */}
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Mostrando {products.length} de {totalProducts} produtos
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="h-8"
                  >
                    Anterior
                  </Button>
                  <div className="flex items-center gap-2 px-4">
                    <span className="text-sm">
                      Página {page} de {totalPages}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="h-8"
                  >
                    Próxima
                  </Button>
                </div>
              </div>
            </>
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

        <TabsContent value="estoque" className="space-y-4">
          <Tabs defaultValue={isMadereira ? "dof" : "entrada"} className="space-y-4">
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
      </Tabs>

      <ProductForm
        isOpen={isProductFormOpen || !!editingProduct}
        onClose={() => {
          setIsProductFormOpen(false);
          setEditingProduct(null);
        }}
        editingProduct={editingProduct}
        currentCompanyId={effectiveCompanyId}
        currentCompanyCode={companyData.companyCode}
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

      {/* Dialog DOF */}
      <CreateDofLoteDialogRefactored 
        open={dofDialogOpen} 
        onOpenChange={setDofDialogOpen}
        companyId={effectiveCompanyId}
      />
    </div>
  );
};

export default Estoque;