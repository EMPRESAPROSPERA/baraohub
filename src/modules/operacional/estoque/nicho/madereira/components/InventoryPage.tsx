
import React, { Fragment, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/core/ui/library/table";

import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Badge } from "@/core/ui/library/badge";
import {
  AlertTriangle, Box, CheckCircle2, ChevronDown, ChevronRight, ClipboardList, Filter, History, LayoutGrid, RefreshCw, Ruler, Save, Search
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/core/ui/utils";
import { useCatalogItems } from '@/modules/operacional/catalogo/nicho/madereira/hooks/useCatalogItems';
import { ModuleDataToolbar, ModuleTableColumn } from "@/core/ui/Layout/module-ui";

import { stockRepository } from '@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository';
import { useInventoryCycles } from '@/modules/operacional/estoque/nicho/madereira/hooks/useInventoryCycles';
import { useInventoryCount } from '@/modules/operacional/estoque/nicho/madereira/hooks/useInventoryCount';
import { InventoryDivergenceReport } from './InventoryDivergenceReport';
import { InventoryHistoryList } from './InventoryHistoryList';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Progress } from "@/core/ui/library/progress";

interface InventoryPageProps {
  companyId: string;
}

interface DimensionalStock {
  product_id: string;
  length: number;
  width: number;
  thickness: number;
  quantity: number;
}

interface InventoryItemState {
  realQuantity: string; // Keep as string for input handling
  hasChanged: boolean;
  status: 'idle' | 'saving' | 'success' | 'error';
}

export const InventoryPage = ({ companyId }: InventoryPageProps) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  
  // Story 3.1: Inventory Cycles
  const { activeCycle, openCycle, finishCounting, isLoading: isLoadingCycles } = useInventoryCycles(companyId);

  const handleFinishCounting = () => {
    if (confirm('Tem certeza que deseja finalizar a contagem? Isso irá gerar o relatório de divergências.')) {
        finishCounting.mutate(activeCycle!.id);
    }
  };

  const handleOpenInventory = () => {
    if (confirm('Tem certeza que deseja abrir um novo ciclo de inventário? Isso irá gerar uma lista de contagem com base no saldo atual.')) {
      openCycle.mutate();
    }
  };
  
  // Local state for inputs to allow editing before saving
  const [inputStates, setInputStates] = useState<Record<string, InventoryItemState>>({});

  // 1. Fetch Products
  const { data: catalogData, isLoading: isLoadingCatalog } = useCatalogItems(companyId, { 
    pageSize: 1000
  });

  const products = useMemo(() => {
    if (!catalogData?.items) return [];
    return catalogData.items.filter(p => 
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku?.toLowerCase().includes(search.toLowerCase())
    );
  }, [catalogData?.items, search]);

  // Isolated component for Counting Interface
const InventoryCountInterface = ({ companyId, cycleId, productFilter }: { companyId: string; cycleId: string; productFilter: string }) => {
    const { items, isLoading, updateQuantity } = useInventoryCount(companyId, cycleId);
    
    const filteredItems = useMemo(() => {
        if (!productFilter) return items;
        const lowerFilter = productFilter.toLowerCase();
        return items.filter(item => 
            item.product?.name.toLowerCase().includes(lowerFilter) || 
            item.product?.sku?.toLowerCase().includes(lowerFilter)
        );
    }, [items, productFilter]);

    // Progress metrics
    const totalItems = items.length;
    const countedItems = items.filter(i => i.counted_quantity !== null).length;
    const progress = totalItems > 0 ? (countedItems / totalItems) * 100 : 0;

    return (
        <div className="flex flex-col h-full">
            {/* Progress Header */}
            <div className="bg-muted/10 border-b p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-muted-foreground">Progresso da Contagem</span>
                    <span className="font-bold text-foreground">{countedItems} de {totalItems} produtos ({Math.round(progress)}%)</span>
                </div>
                <Progress value={progress} className="h-2" />
            </div>

            {/* List */}
            <div className="flex-1 min-h-0 overflow-auto p-4">
                 <div className="border rounded-md bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40 hover:bg-muted/40">
                                <TableHead className="w-[100px]">SKU</TableHead>
                                <TableHead>Produto</TableHead>
                                <TableHead className="w-[150px] text-right">Contagem</TableHead>
                                <TableHead className="w-[40px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 opacity-50" />
                                    Carregando itens do ciclo...
                                </TableCell>
                            </TableRow>
                        ) : filteredItems.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                                    Nenhum item encontrado.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredItems.map(item => (
                                <CountItemRow key={item.id} item={item} onUpdate={(val) => updateQuantity.mutate({ itemId: item.id, quantity: val })} />
                            ))
                        )}
                        </TableBody>
                    </Table>
                 </div>
            </div>
        </div>
    );
};

const CountItemRow = ({ item, onUpdate }: { item: unknown; onUpdate: (val: number | null) => void }) => {
    const [localValue, setLocalValue] = useState(item.counted_quantity?.toString() || '');
    const isCounted = item.counted_quantity !== null;

    // Update local state when prop changes (external update)
    // But only if not focused (to avoid typing interference - handled by key prop if needed, but let's keep simple)
    // Actually, relying on local state for input is standard.

    const handleBlur = () => {
        const val = localValue === '' ? null : parseFloat(localValue);
        if (val !== item.counted_quantity) {
             onUpdate(val);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            (e.target as HTMLInputElement).blur();
        }
    };

    return (
        <TableRow className={cn(isCounted && "bg-emerald-50/50 dark:bg-emerald-900/10")}>
            <TableCell>
                <code className="text-xs bg-muted/50 px-1 py-0.5 rounded text-muted-foreground border border-border/50">
                    {item.product?.sku}
                </code>
            </TableCell>
            <TableCell>
                 <div className="flex flex-col">
                    <span className="text-sm font-medium">{item.product?.name}</span>
                </div>
            </TableCell>
            <TableCell className="text-right">
                <Input 
                    type="number" 
                    className={cn(
                        "text-right font-mono transition-all",
                        isCounted 
                           ? "border-emerald-500/50 focus-visible:ring-emerald-500/20 bg-emerald-500/5 text-emerald-900 dark:text-emerald-100" 
                           : "opacity-80"
                    )}
                    placeholder="0.00"
                    value={localValue}
                    onChange={(e) => setLocalValue(e.target.value)}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                />
            </TableCell>
            <TableCell>
                {isCounted && <CheckCircle2 className="h-4 w-4 text-emerald-500 animate-in zoom-in" />}
            </TableCell>
        </TableRow>
    );
};
  // 2. Fetch Dimensional Balances
  const { data: dimensionalBalances, isLoading: isLoadingDimensions } = useQuery({
    queryKey: ['dimensional-balances', companyId],
    queryFn: () => stockRepository.getAllBalances(companyId),
    enabled: !!companyId
  });

  // Group dimensions by product
  const dimensionsByProduct = useMemo(() => {
    const map: Record<string, DimensionalStock[]> = {};
    if (!dimensionalBalances) return map;
    
    dimensionalBalances.forEach(dim => {
      if (!map[dim.product_id]) map[dim.product_id] = [];
      map[dim.product_id].push(dim);
    });
    return map;
  }, [dimensionalBalances]);

  // 2.5 Fetch DOF Breakdown
  const { data: dofBreakdown = [] } = useQuery({
      queryKey: ['dof-breakdown', companyId],
      queryFn: () => stockRepository.getCompanyDofBreakdown(companyId),
      enabled: !!companyId
  });

  // 3. Mutation for Adjustment
  const adjustInventory = useMutation({
    mutationFn: async (payload: { 
      productId: string; 
      newQuantity: number; 
      dimensions?: { length: number; width: number; thickness: number };
      dofId?: string;
    }) => {
      // Calling the repository method
      const data = await stockRepository.adjustStock(
        payload.productId,
        payload.newQuantity,
        payload.dimensions,
        'Inventário (Ajuste Manual)',
        companyId, // Passing companyId
        payload.dofId
      );

      return data;
    },
    onSuccess: (_, variables) => {
      const key = getKey(variables.productId, variables.dimensions, variables.dofId);
      setInputStates(prev => ({
        ...prev,
        [key]: { ...prev[key], status: 'success', hasChanged: false }
      }));

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['dimensional-balances'] });
      queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] }); // Update history too
      queryClient.invalidateQueries({ queryKey: ['dof-breakdown'] }); // Update DOF breakdown

      toast.success("Estoque ajustado com sucesso!");
      
      // Reset status after a delay
      setTimeout(() => {
        setInputStates(prev => ({
          ...prev,
          [key]: { ...prev[key], status: 'idle' }
        }));
      }, 2000);
    },
    onError: (_, variables) => {
       const key = getKey(variables.productId, variables.dimensions, variables.dofId);
       setInputStates(prev => ({
        ...prev,
        [key]: { ...prev[key], status: 'error' }
      }));
      toast.error("Erro ao ajustar estoque.");
    }
  });

  // Helper to generate unique keys for inputs
  const getKey = (productId: string, dim?: { length: number, width: number, thickness: number }, dofId?: string) => {
    let key = productId;
    if (dim) {
        key += `-${dim.length}-${dim.width}-${dim.thickness}`;
    }
    if (dofId) {
        key += `-${dofId}`;
    }
    return key;
  };

  const handleInputChange = (productId: string, value: string, currentQty: number, dim?: { length: number, width: number, thickness: number }, dofId?: string) => {
    const key = getKey(productId, dim, dofId);
    const numValue = parseFloat(value);
    const hasChanged = !isNaN(numValue) && numValue !== currentQty;

    setInputStates(prev => ({
      ...prev,
      [key]: {
        realQuantity: value,
        hasChanged,
        status: 'idle'
      }
    }));
  };

  const handleSave = (productId: string, currentQty: number, dim?: { length: number, width: number, thickness: number }, dofId?: string) => {
    const key = getKey(productId, dim, dofId);
    const state = inputStates[key];
    if (!state || !state.hasChanged) return;

    const newQty = parseFloat(state.realQuantity);
    if (isNaN(newQty)) return;

    // Set saving state
    setInputStates(prev => ({
      ...prev,
      [key]: { ...prev[key], status: 'saving' }
    }));

    adjustInventory.mutate({
      productId,
      newQuantity: newQty,
      dimensions: dim,
      dofId
    });
  };

  const toggleExpand = (productId: string) => {
    setExpandedRows(prev => ({
      ...prev,
      [productId]: !prev[productId]
    }));
  };

  // Logic to determine if a product has dimensions (is Wood)
  const hasDimensions = (productId: string) => {
    return (dimensionsByProduct[productId]?.length || 0) > 0;
  };

  const isLoading = isLoadingCatalog || isLoadingDimensions;

  const refreshData = () => {
    queryClient.invalidateQueries({ queryKey: ['dimensional-balances'] });
    queryClient.invalidateQueries({ queryKey: ['catalog-items'] });
  };

  return (
    <div className="flex flex-col h-full w-full bg-background">
      <ModuleDataToolbar
        title="Inventário de Estoque"
        icon={ClipboardList}
        search={
            <Input
              placeholder="Buscar produtos (Nome, SKU, Material)..."
              className="pl-8 h-8 text-xs w-[300px] lg:w-[400px]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
        }
        actions={
            <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={refreshData} className="h-8">
                    <RefreshCw className={cn("h-3.5 w-3.5 mr-2", isLoading && "animate-spin")} />
                    Atualizar
                </Button>
                
                {!activeCycle ? (
                    <Button 
                        size="sm" 
                        onClick={handleOpenInventory} 
                        disabled={openCycle.isPending}
                        className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        {openCycle.isPending ? <RefreshCw className="h-3.5 w-3.5 animate-spin mr-2" /> : <ClipboardList className="h-3.5 w-3.5 mr-2" />}
                        Abrir Inventário
                    </Button>
                ) : activeCycle.status === 'open' ? (
                   <Button 
                        size="sm" 
                        onClick={handleFinishCounting}
                        disabled={finishCounting.isPending}
                        className="h-8 bg-amber-600 hover:bg-amber-700 text-white"
                    >
                        {finishCounting.isPending ? <RefreshCw className="h-3.5 w-3.5 animate-spin mr-2" /> : <CheckCircle2 className="h-3.5 w-3.5 mr-2" />}
                        Finalizar Contagem
                    </Button>
                ) : (
                    <Button variant="secondary" size="sm" className="h-8 cursor-default opacity-80" disabled>
                        <AlertTriangle className="h-3.5 w-3.5 mr-2 text-amber-500" />
                        Em Análise
                    </Button>
                )}
            </div>
        }
      />



      {activeCycle && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border-b border-emerald-200 dark:border-emerald-800 p-3 px-6 flex items-center justify-between animate-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
                <div className="bg-emerald-100 dark:bg-emerald-900/50 p-1.5 rounded-full">
                    <ClipboardList className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">Ciclo de Inventário Aberto</h3>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300">
                        Iniciado em {format(new Date(activeCycle.opened_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-2">
                 <Badge variant="outline" className="bg-white/50 border-emerald-300 text-emerald-700">
                    Status: {activeCycle.status === 'open' ? 'Aberto' : activeCycle.status}
                 </Badge>
            </div>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-auto bg-background">
        <Tabs defaultValue="current" className="h-full flex flex-col">
            <div className="px-4 pt-2 border-b bg-muted/20">
                <TabsList className="h-9">
                    <TabsTrigger value="current" className="text-xs">Saldo Atual & Ajustes</TabsTrigger>
                    {activeCycle && (
                        <TabsTrigger value="cycle_action" className="text-xs gap-2">
                            {activeCycle.status === 'open' ? (
                                <>
                                    <ClipboardList className="h-3 w-3" />
                                    Contagem Física
                                </>
                            ) : (
                                <>
                                    <AlertTriangle className="h-3 w-3" />
                                    Relatório de Divergências
                                </>
                            )}
                        </TabsTrigger>
                    )}
                    <TabsTrigger value="history" className="text-xs gap-2">
                        <History className="h-3 w-3" />
                        Histórico
                    </TabsTrigger>
                </TabsList>
            </div>

            <TabsContent value="current" className="flex-1 min-h-0 overflow-auto m-0 p-0">
                <div className="min-w-[1000px] p-4">
                    <div className="rounded-md border bg-card shadow-sm">
                    {/* Existing Table Content */}
                        <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40 hover:bg-muted/40">
                            <TableHead className="w-[40px]"></TableHead>
                            <TableHead className="w-[100px]">SKU</TableHead>
                            <TableHead className="min-w-[200px]">Produto</TableHead>
                            <TableHead className="w-[100px]">Material</TableHead>
                            <TableHead className="w-[120px]">Essência</TableHead>
                            <TableHead className="w-[80px]">Bitola</TableHead>
                            <TableHead className="text-right w-[100px]">Sistema</TableHead>
                            <TableHead className="w-[140px] text-right">Contagem</TableHead>
                            <TableHead className="w-[50px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 opacity-50" />
                                    Carregando dados...
                                </TableCell>
                            </TableRow>
                            ) : products.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                                    Nenhum produto encontrado.
                                </TableCell>
                            </TableRow>
                            ) : (
                                products.map((product) => {
                                    const isDimensional = hasDimensions(product.id);
                                    const isExpanded = expandedRows[product.id];
                                    const dimensions = dimensionsByProduct[product.id] || [];
                                    
                                    const mainKey = getKey(product.id);
                                    const mainState = inputStates[mainKey] || { realQuantity: '', hasChanged: false, status: 'idle' };
                                    const currentMainQty = product.stock_quantity || 0;
                                    
                                    const inputQty = parseFloat(mainState.realQuantity);
                                    const delta = !isNaN(inputQty) ? inputQty - currentMainQty : 0;

                                    return (
                                        <Fragment key={product.id}>
                                            <TableRow className={cn(isExpanded && "bg-muted/30 border-b-0")}>
                                                <TableCell>
                                                    {isDimensional ? (
                                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-primary/10" onClick={() => toggleExpand(product.id)}>
                                                            {isExpanded ? <ChevronDown className="h-4 w-4 text-primary" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                                                        </Button>
                                                    ) : null}
                                                </TableCell>
                                                <TableCell>
                                                    <code className="text-xs bg-muted/50 px-1 py-0.5 rounded text-muted-foreground border border-border/50">{product.sku}</code>
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-medium">{product.name}</span>
                                                        {isDimensional && <span className="text-[10px] text-muted-foreground uppercase tracking-tight font-semibold flex items-center gap-1"><Badge variant="outline" className="h-4 px-1 text-[9px] border-primary/20 text-primary">Dimensional</Badge></span>}
                                                    </div>
                                                </TableCell>
                                                
                                                {/* New Columns */}
                                                <TableCell>
                                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                        <Box className="h-3 w-3 opacity-50" />
                                                        <span className="truncate max-w-[90px]" title={(product as unknown).material_name || '-'}>
                                                            {(product as unknown).material_name || '-'}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                        <LayoutGrid className="h-3 w-3 opacity-50" />
                                                        <span className="truncate max-w-[110px]" title={(product as unknown).essence_name || '-'}>
                                                            {(product as unknown).essence_name || '-'}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                        <Ruler className="h-3 w-3 opacity-50" />
                                                        <span>{(product as unknown).wood_caliber || (product as unknown).woodCaliber || '-'}</span>
                                                    </div>
                                                </TableCell>

                                                <TableCell className="text-right">
                                                    {isDimensional ? (
                                                        <span className="text-muted-foreground text-xs italic opacity-70">Variable</span>
                                                    ) : (
                                                        <Badge variant="secondary" className="font-mono">{currentMainQty}</Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {!isDimensional && (
                                                        <div className="flex items-center justify-end gap-2">
                                                            {mainState.status === 'saving' && <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />}
                                                            {mainState.status === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                                                            {mainState.status === 'error' && <AlertTriangle className="h-4 w-4 text-destructive" />}
                                                            <Input 
                                                                className={cn(
                                                                    "h-8 w-24 text-right font-mono text-sm transition-colors",
                                                                    delta !== 0 
                                                                        ? "border-amber-500/50 focus-visible:ring-amber-500/20 bg-amber-500/5 text-amber-900 dark:text-amber-100 placeholder:text-amber-300" 
                                                                        : ""
                                                                )}
                                                                type="number"
                                                                placeholder={currentMainQty.toString()}
                                                                value={mainState.realQuantity}
                                                                onChange={(e) => handleInputChange(product.id, e.target.value, currentMainQty)}
                                                                disabled={mainState.status === 'saving'}
                                                            />
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    {!isDimensional && mainState.hasChanged && (
                                                        <Button 
                                                            size="sm" 
                                                            onClick={() => handleSave(product.id)}
                                                            disabled={mainState.status === 'saving'}
                                                            className={cn("h-8 w-8 p-0 animate-in zoom-in-50 duration-200", delta !== 0 && "bg-amber-600 hover:bg-amber-700 text-white")}
                                                        >
                                                            <Save className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                            
                                            {/* Dimensional Variations Sub-rows */}
                                            {isDimensional && isExpanded && (
                                                <TableRow className="bg-muted/10 hover:bg-muted/10">
                                                    <TableCell colSpan={9} className="p-0 border-t border-border/50">
                                                        <div className="py-2 pl-4 md:pl-12 pr-4 bg-gradient-to-r from-muted/30 to-transparent">
                                                            <div className="border border-border/60 rounded-md overflow-hidden bg-background/50 shadow-sm">
                                                            
                                                                <div className="p-3 border-b bg-muted/20 flex flex-col gap-2">
                                                                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                                                                        <Ruler className="h-3 w-3" /> Detalhamento Dimensional
                                                                    </h4>
                                                                </div>

                                                                <div className="divide-y divide-border/40">
                                                                    {dimensions.map((dim, idx) => {
                                                                        const dimKey = getKey(product.id, dim);
                                                                        const dimState = inputStates[dimKey] || { realQuantity: '', hasChanged: false, status: 'idle' };
                                                                        const currentDimQty = dim.quantity || 0;
                                                                        
                                                                        const dimInputQty = parseFloat(dimState.realQuantity);
                                                                        const dimDelta = !isNaN(dimInputQty) ? dimInputQty - currentDimQty : 0;

                                                                        // Helper to find DOFs for this dimension
                                                                        const dofsForDim = dofBreakdown.filter(d => 
                                                                            d.product_id === product.id &&
                                                                            Number(d.length) === Number(dim.length) &&
                                                                            Number(d.width) === Number(dim.width) &&
                                                                            Number(d.thickness) === Number(dim.thickness)
                                                                        );

                                                                        return (
                                                                            <div key={`${product.id}-dim-${idx}`} className="p-3 hover:bg-muted/40 transition-colors">
                                                                                {/* Dimension Header & Main Controls */}
                                                                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
                                                                                    <div className="flex items-center gap-3">
                                                                                        <Badge variant="outline" className="font-mono text-sm bg-background">
                                                                                            {dim.length}m x {dim.width}cm x {dim.thickness}cm
                                                                                        </Badge>
                                                                                        <span className="text-sm text-muted-foreground">
                                                                                            Saldo Total: <strong className="text-foreground">{currentDimQty}</strong>
                                                                                        </span>
                                                                                    </div>

                                                                                    <div className="flex items-center gap-2 self-end md:self-auto">
                                                                                        <div className="flex items-center gap-2">
                                                                                            {dimState.status === 'saving' && <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />}
                                                                                            {dimState.status === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                                                                                            {dimState.status === 'error' && <AlertTriangle className="h-4 w-4 text-destructive" />}
                                                                                            <Input 
                                                                                                className={cn(
                                                                                                    "h-8 w-28 text-right font-mono text-sm transition-colors",
                                                                                                    dimDelta !== 0 && "border-amber-500/50 focus-visible:ring-amber-500/20 bg-amber-500/5 text-amber-900 dark:text-amber-100"
                                                                                                )}
                                                                                                type="number"
                                                                                                placeholder={currentDimQty.toString()}
                                                                                                value={dimState.realQuantity}
                                                                                                onChange={(e) => handleInputChange(product.id, e.target.value, currentDimQty, dim)}
                                                                                                disabled={dimState.status === 'saving'}
                                                                                            />
                                                                                        </div>
                                                                                        {dimState.hasChanged && (
                                                                                            <Button 
                                                                                                size="sm" 
                                                                                                onClick={() => handleSave(product.id, currentDimQty, dim)}
                                                                                                disabled={dimState.status === 'saving'}
                                                                                                className={cn("h-8 px-3 shadow-sm transition-all animate-in zoom-in-95", dimDelta !== 0 && "bg-amber-600 hover:bg-amber-700 text-white")}
                                                                                            >
                                                                                                <Save className="h-3.5 w-3.5 mr-1.5" /> Salvar
                                                                                            </Button>
                                                                                        )}
                                                                                    </div>
                                                                                </div>

                                                                                {/* Nested DOF List */}
                                                                                {dofsForDim.length > 0 ? (
                                                                                    <div className="mt-2 ml-1 pl-4 border-l-2 border-border/40 space-y-1">
                                                                                        <p className="text-[10px] uppercase font-bold text-muted-foreground/60 mb-1.5 flex items-center gap-1">
                                                                                            <ClipboardList className="h-3 w-3" /> Origem / DOFs (Ajuste Individual)
                                                                                        </p>
                                                                                        <div className="space-y-2">
                                                                                            {dofsForDim.map((dof, idx2) => {
                                                                                                // DOF State Management
                                                                                                const dofKey = getKey(product.id, dim, dof.dof_id);
                                                                                                const dofState = inputStates[dofKey] || { realQuantity: '', hasChanged: false, status: 'idle' };
                                                                                                const currentDofQty = Number(dof.quantity);
                                                                                                const dofInputQty = parseFloat(dofState.realQuantity);
                                                                                                const dofDelta = !isNaN(dofInputQty) ? dofInputQty - currentDofQty : 0;

                                                                                                return (
                                                                                                    <div key={`${idx2}-${dof.dof_id}`} className="text-xs flex items-center justify-between bg-muted/20 rounded px-2 py-1.5 border border-transparent hover:border-border/50 transition-colors group">
                                                                                                        <div className="flex items-center gap-3">
                                                                                                            <span className="font-medium text-foreground/80">{dof.dof_number}</span>
                                                                                                            <Badge variant="secondary" className="h-5 text-[10px] font-mono bg-background/50 text-muted-foreground">Original: {currentDofQty}</Badge>
                                                                                                        </div>
                                                                                                        
                                                                                                        <div className="flex items-center gap-2">
                                                                                                            {dofState.status === 'saving' && <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />}
                                                                                                            {dofState.status === 'success' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                                                                                                            {dofState.status === 'error' && <AlertTriangle className="h-3.5 w-3.5 text-destructive" />}

                                                                                                            <Input 
                                                                                                                className={cn(
                                                                                                                    "h-7 w-20 text-right font-mono text-xs transition-colors",
                                                                                                                    dofDelta !== 0 && "border-amber-500/50 focus-visible:ring-amber-500/20 bg-amber-500/5 text-amber-900 dark:text-amber-100"
                                                                                                                )}
                                                                                                                type="number"
                                                                                                                placeholder={currentDofQty.toString()}
                                                                                                                value={dofState.realQuantity}
                                                                                                                onChange={(e) => handleInputChange(product.id, e.target.value, currentDofQty, dim, dof.dof_id)}
                                                                                                                disabled={dofState.status === 'saving'}
                                                                                                            />
                                                                                                            
                                                                                                            {dofState.hasChanged && (
                                                                                                                <Button 
                                                                                                                    size="icon" 
                                                                                                                    variant="ghost"
                                                                                                                    onClick={() => handleSave(product.id, currentDofQty, dim, dof.dof_id)}
                                                                                                                    disabled={dofState.status === 'saving'}
                                                                                                                    className={cn("h-7 w-7 hover:bg-amber-100 dark:hover:bg-amber-900/20", dofDelta !== 0 && "text-amber-600")}
                                                                                                                    title="Salvar ajuste deste DOF"
                                                                                                                >
                                                                                                                    <Save className="h-3.5 w-3.5" />
                                                                                                                </Button>
                                                                                                            )}
                                                                                                        </div>
                                                                                                    </div>
                                                                                                );
                                                                                            })}
                                                                                        </div>
                                                                                    </div>
                                                                                ) : (
                                                                                    <div className="mt-2 text-xs text-muted-foreground/50 italic ml-1 pl-4 border-l-2 border-transparent">
                                                                                        Sem registro de DOF para este saldo.
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        );
                                                                    })}

                                                                    {dimensions.length === 0 && (
                                                                        <div className="p-8 text-center text-muted-foreground">
                                                                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-muted/50 mb-3">
                                                                                <Ruler className="h-6 w-6 opacity-40" />
                                                                            </div>
                                                                            <p className="text-sm">Nenhuma variação dimensional registrada.</p>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </Fragment>
                                    );
                                })
                            )}
                        </TableBody>
                        </Table>
                    </div>
                </div>
            </TabsContent>

            {/* Story 3.2 & 3.3: Cycle Action Tab (Counting or Divergence) */}
            {activeCycle && (
                <TabsContent value="cycle_action" className="flex-1 min-h-0 overflow-auto m-0 p-0 flex flex-col">
                    {activeCycle.status === 'open' ? (
                        <InventoryCountInterface companyId={companyId} cycleId={activeCycle.id} productFilter={search} />
                    ) : (
                        <InventoryDivergenceReport companyId={companyId} cycleId={activeCycle.id} />
                    )}
                </TabsContent>
            )}

            <TabsContent value="history" className="flex-1 min-h-0 overflow-auto m-0 p-4">
                <InventoryHistoryList companyId={companyId} />
            </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};
