import { useState, useEffect, useMemo } from "react";
import { COMPANY_CODES } from "@/core/constants/companies";
import { useMadeirasParaDof } from "@/modules/erp/estoque/hooks/useMadeirasParaDof";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { useNavigate } from "react-router-dom";
import { Plus, Package, AlertTriangle, TrendingDown, BarChart3, ArrowLeft, ScanLine, Pencil, Building2, List, LayoutGrid, ChevronsUpDown, Trash2, TreePine } from "lucide-react";
import ProductForm from "@/modules/erp/estoque/components/ProductForm";
import QRCodeScanner from "@/modules/erp/estoque/components/QRCodeScanner";
import StockDeductionForm from "@/modules/erp/estoque/components/StockDeductionForm";
import { StockImportExport } from "@/modules/erp/estoque/components/StockImportExport";
import { WoodStockByLengthTable } from "@/modules/erp/estoque/components/WoodStockByLengthTable";
import { DofLotesPage } from "@/modules/estoque/components/dof/DofLotesPage";
import { CreateDofLoteDialogRefactored } from "@/modules/estoque/components/dof/CreateDofLoteDialogRefactored";
import { MadeirasManager } from "@/modules/erp/estoque/components/MadeirasManager";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useDebounce } from "@/core/hooks/useDebounce";
import { Input } from "@/core/ui/library/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/core/ui/library/alert-dialog";
import { toast } from "sonner";

const Estoque = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [movements] = useState([]);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedQRCode, setScannedQRCode] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<{url: string, name: string} | null>(null);
  
  const { data: companyData, isAdmin, companies, setCompanyId } = useCompanyScope();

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
  const [search, setSearch] = useState('');
  const [essence, setEssence] = useState('');
  const [caliber, setCaliber] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [unitFilter, setUnitFilter] = useState(''); // Filtro por unidade
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [dofDialogOpen, setDofDialogOpen] = useState(false);

  // OTIMIZAÇÃO: Debounce nos filtros de busca para evitar queries excessivas
  const debouncedSearch = useDebounce(search, 300);
  const debouncedCaliber = useDebounce(caliber, 300);

  // SEMPRE usar companyId do hook ao invés de selectedCompany local
  const effectiveCompanyId = companyData.companyId;

  // OTIMIZAÇÃO: Usar valores debounced para evitar queries enquanto usuário digita
  const { data: productsResult = { items: [], count: 0 }, isLoading } = useQuery({
    queryKey: ['products', effectiveCompanyId, page, pageSize, debouncedSearch, essence, debouncedCaliber, categoryFilter],
    queryFn: async () => {
      if (!effectiveCompanyId) return { items: [], count: 0 };

      let query = supabase
        .from('products')
        .select(`
          *,
          companies:company_id(name, code)
        `, { count: 'exact' })
        .eq('hub_company_id', effectiveCompanyId);

      if (debouncedSearch) {
        const term = debouncedSearch.replace(/'/g, "''");
        query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
      }
      if (essence && essence !== 'all') query = query.ilike('wood_essence', `%${essence}%`);
      if (debouncedCaliber) query = query.ilike('wood_caliber', `%${debouncedCaliber}%`);
      if (categoryFilter) query = query.eq('category_id', categoryFilter);
      if (unitFilter) query = query.eq('unit_of_measure', unitFilter);

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      const { data, error, count } = await query.order('name').range(from, to);

      if (error) throw error;
      
      const items = (data || []).map(p => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        category: p.category_id,
        categoryName: '', // Será preenchido depois
        description: p.description,
        costPrice: p.cost || 0,
        sellPrice: p.price || 0,
        minStock: p.min_stock_quantity || 0,
        currentStock: p.stock_quantity || 0,
        isActive: p.is_active,
        createdAt: p.created_at,
        imageUrl: p.image_url,
        companyName: p.companies?.name || '',
        companyCode: p.companies?.code || '',
        woodEssence: p.wood_essence || '',
        woodCaliber: p.wood_caliber || '',
        wood_length: p.wood_length || 0,
        qr_code: p.qr_code || '',
        unit_of_measure: p.unit_of_measure || 'un'
      }));

      return { items, count: count || 0 };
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

      const { data, error } = await supabase
        .from('product_categories')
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

  
  // Merge manual de categorias com produtos
  const products = useMemo(() => {
    if (!categories || categories.length === 0) return productsResult.items as any[];
    
    const categoryMap = new Map(categories.map(cat => [cat.id, cat.name]));
    
    return (productsResult.items as any[]).map(product => ({
      ...product,
      categoryName: product.category ? categoryMap.get(product.category) || '' : ''
    }));
  }, [productsResult.items, categories]);
  const totalProducts = productsResult.count as number;
  const totalPages = Math.max(1, Math.ceil(totalProducts / pageSize));

  // Mostrar painel de essências quando for a Madereira ou existir ao menos um produto com essência
  const showEssenceDashboard = isMadereira || products.some(p => !!p.woodEssence);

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
          table: 'products',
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
      if (!product.woodEssence || product.currentStock <= 0) return;
      
      // Normalizar para maiúsculas para buscar
      const essenceKey = product.woodEssence.toUpperCase().trim();
      if (!essenceKey) return;
      
      // Buscar IDs de essências que correspondem ao nome popular do produto
      const matchingEssenceIds = essenciasPorNomePopular.get(essenceKey);
      if (!matchingEssenceIds || matchingEssenceIds.length === 0) {
        return; // Essência não está na lista para DOF
      }
      
      // Se houver apenas uma essência com esse nome, usar ela
      // Se houver múltiplas, distribuir o estoque entre elas (ou usar a primeira por enquanto)
      // TODO: Futuramente pode-se usar nome científico do produto se disponível
      const essenceId = matchingEssenceIds[0]; // Usar primeira correspondência
      
      if (!groupedByEssence[essenceId]) {
        return; // ID não encontrado (não deveria acontecer)
      }
      
      const quantity = product.currentStock || 0;
      
      // Para produtos vendidos por m² (Deck, Forro) - já são metros quadrados
      if (product.unit_of_measure === 'm2') {
        // Converter m² para m³ assumindo espessura padrão de 2.5cm (0.025m)
        const volume = quantity * 0.025;
        groupedByEssence[essenceId].totalCubicMeters += volume;
        groupedByEssence[essenceId].totalPieces += Math.floor(quantity);
        return;
      }
      
      // Para produtos tradicionais com bitola e comprimento
      const caliberRaw = (product.woodCaliber || '').toString();
      // Extrair números (aceita "5 X 5 X 6.50", vírgula/ ponto, espaços e maiúsculas)
      const nums = caliberRaw.replace(/,/g, '.').match(/\d+(?:[.,]\d+)?/g) || [];

      // width/height em cm, length em m (se 3º número vier na bitola e wood_length estiver vazio)
      const widthCm = nums[0] ? parseFloat(nums[0]) : undefined;
      const heightCm = nums[1] ? parseFloat(nums[1]) : undefined;
      let lengthM = typeof product.wood_length === 'number' ? product.wood_length : undefined;
      if (!lengthM && nums[2]) lengthM = parseFloat(nums[2]);

      if (widthCm && heightCm && lengthM) {
        const width = widthCm / 100;   // cm -> m
        const height = heightCm / 100; // cm -> m
        const length = lengthM;        // já em metros
        const volume = width * height * length * quantity;
        groupedByEssence[essenceId].totalCubicMeters += volume;
        groupedByEssence[essenceId].totalPieces += quantity;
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

  const handleScanSuccess = (qrCode: string) => {
    setScannedQRCode(qrCode);
    setIsScannerOpen(false);
  };

  const handleDeductionSuccess = () => {
    setScannedQRCode(null);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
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
                <SelectTrigger className="w-[200px]">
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
          <Button variant="outline" onClick={() => {
            // Navegar para a aba de inventário
            const tabsElement = document.querySelector('[data-value="inventario"]') as HTMLElement;
            if (tabsElement) {
              tabsElement.click();
            }
          }}>
            <BarChart3 className="h-4 w-4 mr-2" />
            Inventário
          </Button>
          <Button onClick={() => setIsProductFormOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Produto
          </Button>
        </div>
      </div>

      {/* KPIs Summary */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Produtos</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
            <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '...' : totalProducts}</div>
            <p className="text-xs text-muted-foreground">
              {isLoading ? 'Carregando...' : `Exibindo ${products.length} de ${totalProducts}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Estoque (Custo)</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalCostValue)}</div>
            <p className="text-xs text-muted-foreground">
              Custo total do estoque
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Estoque (Venda)</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalSellValue)}</div>
            <p className="text-xs text-muted-foreground">
              Valor de venda do estoque
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estoque Crítico</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{criticalProducts.length}</div>
            <p className="text-xs text-muted-foreground">
              Produtos abaixo do mínimo
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Movimentações</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{movements.length}</div>
            <p className="text-xs text-muted-foreground">
              Esta semana
            </p>
          </CardContent>
        </Card>

        {showEssenceDashboard && (
          <Card className="md:col-span-5">
            <CardHeader>
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Package className="h-4 w-4" />
                Metros Cúbicos por Essência
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Collapsible>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" className="w-full mb-4">
                    <ChevronsUpDown className="h-4 w-4 mr-2" />
                    {cubicMeterData.length === 0 ? 'Ver Essências Cadastradas' : `Ver ${cubicMeterData.length} Essências`}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  {cubicMeterData.length === 0 ? (
                    <div className="text-center py-4">
                      <p className="text-sm text-muted-foreground">
                        Nenhuma essência cadastrada para DOF
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {cubicMeterData.map((item) => (
                        <div key={item.id} className="flex justify-between items-center border-b pb-2 last:border-0">
                          <div>
                            <p className="font-medium">{item.essence}</p>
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
                            <p className={`text-lg font-bold ${item.totalCubicMeters === 0 ? 'text-muted-foreground' : ''}`}>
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
            </CardContent>
          </Card>
        )}
      </div>

      <Tabs defaultValue="produtos" className="space-y-4">
        <TabsList>
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
          <TabsTrigger value="movimentacoes">Movimentações</TabsTrigger>
          <TabsTrigger value="inventario">Inventário</TabsTrigger>
          {isMadereira && (
            <>
              <TabsTrigger value="madeiras">Madeiras</TabsTrigger>
              <TabsTrigger value="lotes-dof">Lotes DOF</TabsTrigger>
            </>
          )}
        </TabsList>

        <TabsContent value="produtos" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Produtos Cadastrados</h2>
            <div className="flex gap-2 items-center">
              <div className="flex gap-1 border rounded-md p-1">
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="h-8"
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className="h-8"
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
              </div>
              {isMadereira && (
                <Button
                  onClick={() => {
                    console.log('[Estoque] Botão DOF clicado');
                    setDofDialogOpen(true);
                  }}
                  className="bg-barao-madeiras hover:bg-barao-madeiras/90 text-white"
                >
                  <TreePine className="h-4 w-4 mr-2" />
                  Cadastrar Carga DOF
                </Button>
              )}
              {effectiveCompanyId && (
                <StockImportExport 
                  companyId={effectiveCompanyId}
                  companyCode={companyData.companyCode}
                  products={products}
                />
              )}
            </div>
          </div>

          {/* Filtros */}
          <Card>
            <CardContent className="pt-6">
              <div className={`grid grid-cols-1 gap-4 ${isMadereira ? 'md:grid-cols-5' : 'md:grid-cols-3'}`}>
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
                  </>
                )}
              </div>
              {(search || essence || caliber || categoryFilter || unitFilter) && (
                <div className="mt-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch('');
                      setEssence('');
                      setCaliber('');
                      setCategoryFilter('');
                      setUnitFilter('');
                      setPage(1);
                    }}
                  >
                    Limpar Filtros
                  </Button>
                </div>
              )}
            </CardContent>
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
              <Button onClick={() => setIsProductFormOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Cadastrar Produto
              </Button>
            </div>
          ) : viewMode === 'list' ? (
            <>
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU</TableHead>
                      <TableHead>Nome</TableHead>
                      {isMadereira && (
                        <>
                          <TableHead>Categoria</TableHead>
                          <TableHead>Essência</TableHead>
                          <TableHead>Bitola</TableHead>
                          <TableHead>Unidade</TableHead>
                        </>
                      )}
                      <TableHead className="text-right">Estoque</TableHead>
                      <TableHead className="text-right">Mínimo</TableHead>
                      <TableHead className="text-right">Custo</TableHead>
                      <TableHead className="text-right">Venda</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-center">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => {
                      const stockInfo = getStockStatus(product.currentStock, product.minStock);
                      return (
                        <TableRow key={product.id}>
                          <TableCell className="font-mono text-sm">{product.sku}</TableCell>
                          <TableCell className="font-medium">{product.name}</TableCell>
                          {isMadereira && (
                            <>
                              <TableCell>{product.categoryName || '-'}</TableCell>
                              <TableCell>{product.woodEssence || '-'}</TableCell>
                              <TableCell>{product.woodCaliber || '-'}</TableCell>
                              <TableCell>{product.unit_of_measure || 'un'}</TableCell>
                            </>
                          )}
                          <TableCell className="text-right">
                            {product.currentStock} {product.unit_of_measure || 'un'}
                          </TableCell>
                          <TableCell className="text-right">
                            {product.minStock} {product.unit_of_measure || 'un'}
                          </TableCell>
                          <TableCell className="text-right">{formatCurrency(product.costPrice)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(product.sellPrice)}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant={stockInfo.color as any}>{stockInfo.status}</Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingProduct(product)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Card>

              {/* Paginação */}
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
                  >
                    Próxima
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((product) => {
                  const stockInfo = getStockStatus(product.currentStock, product.minStock);
                  return (
                    <Card key={product.id} className="overflow-hidden">
                      {product.imageUrl && (
                        <div 
                          className="w-full h-48 bg-muted flex items-center justify-center overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => setSelectedImage({url: product.imageUrl, name: product.name})}
                        >
                          <img 
                            src={product.imageUrl} 
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                       <CardHeader>
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-lg">{product.name}</CardTitle>
                              {product.require_dof && (
                                <Badge className="bg-barao-madeiras/10 text-barao-madeiras border-barao-madeiras">
                                  DOF
                                </Badge>
                              )}
                            </div>
                            <CardDescription>SKU: {product.sku}</CardDescription>
                          </div>
                          <Badge variant={stockInfo.color as any}>{stockInfo.status}</Badge>
                        </div>
                      </CardHeader>
                       <CardContent className="space-y-3">
                         {/* Sempre mostrar campos básicos */}
                         <div className="space-y-2">
                           {product.categoryName && (
                             <div className="flex justify-between text-sm">
                               <span className="text-muted-foreground">Categoria:</span>
                               <span className="font-medium">{product.categoryName}</span>
                             </div>
                           )}
                           {product.woodEssence && (
                             <div className="flex justify-between text-sm">
                               <span className="text-muted-foreground">Essência:</span>
                               <span className="font-medium">{product.woodEssence}</span>
                             </div>
                           )}
                           {product.woodCaliber && (
                             <div className="flex justify-between text-sm">
                               <span className="text-muted-foreground">Bitola:</span>
                               <span className="font-medium">{product.woodCaliber}</span>
                             </div>
                           )}
                           {product.unit_of_measure && (
                             <div className="flex justify-between text-sm">
                               <span className="text-muted-foreground">Unidade:</span>
                               <span className="font-medium">{product.unit_of_measure}</span>
                             </div>
                           )}
                           <div className="flex justify-between text-sm">
                             <span className="text-muted-foreground">Estoque Atual:</span>
                             <span className="font-medium">
                               {product.currentStock} {product.unit_of_measure || 'un'}
                             </span>
                           </div>
                           <div className="flex justify-between text-sm">
                             <span className="text-muted-foreground">Estoque Mínimo:</span>
                             <span className="font-medium">
                               {product.minStock} {product.unit_of_measure || 'un'}
                             </span>
                           </div>
                           <div className="flex justify-between text-sm">
                             <span className="text-muted-foreground">Preço Custo:</span>
                             <span className="font-medium">{formatCurrency(product.costPrice)}</span>
                           </div>
                           <div className="flex justify-between text-sm">
                             <span className="text-muted-foreground">Preço Venda:</span>
                             <span className="font-medium">{formatCurrency(product.sellPrice)}</span>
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
                           <div className="pt-2 border-t">
                             <WoodStockByLengthTable 
                               productId={product.id}
                               companyId={effectiveCompanyId || ''}
                               readonly={true}
                             />
                           </div>
                         )}

                         <div className="flex gap-2 mt-2">
                          <Button 
                            variant="outline" 
                            className="flex-1"
                            onClick={() => setEditingProduct(product)}
                          >
                            <Pencil className="h-4 w-4 mr-2" />
                            Editar
                          </Button>
                          <Button 
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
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
                            <Plus className="h-4 w-4 mr-2" />
                            Adicionar ao Orçamento
                          </Button>
                        </div>
                      </CardContent>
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
                  >
                    Próxima
                  </Button>
                </div>
              </div>
            </>
          )}
        </TabsContent>


        <TabsContent value="movimentacoes" className="space-y-4">
          {!isScannerOpen && !scannedQRCode && (
            <div className="flex justify-end mb-4">
              <Button onClick={() => setIsScannerOpen(true)}>
                <ScanLine className="h-4 w-4 mr-2" />
                Baixa por QR Code
              </Button>
            </div>
          )}

          {isScannerOpen && (
            <QRCodeScanner
              onScanSuccess={handleScanSuccess}
              onClose={() => setIsScannerOpen(false)}
            />
          )}

          {scannedQRCode && !isScannerOpen && (
            <StockDeductionForm
              qrCode={scannedQRCode}
              onClose={() => setScannedQRCode(null)}
              onSuccess={handleDeductionSuccess}
              companyId={effectiveCompanyId as string}
            />
          )}

          {!isScannerOpen && !scannedQRCode && (
            <div className="text-center py-12">
              <BarChart3 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma movimentação registrada</h3>
              <p className="text-muted-foreground mb-6">
                As movimentações de estoque aparecerão aqui conforme você registrar entradas e saídas
              </p>
            </div>
          )}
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
          <>
            <TabsContent value="madeiras" className="space-y-4">
              <MadeirasManager />
            </TabsContent>
            <TabsContent value="lotes-dof" className="space-y-4">
              <DofLotesPage onOpenDofDialog={() => setDofDialogOpen(true)} />
            </TabsContent>
          </>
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