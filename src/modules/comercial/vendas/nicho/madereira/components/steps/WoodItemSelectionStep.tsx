
import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Box as BoxIcon, Check, ChevronDown, Edit2, Filter, Info, Package, Plus, Ruler, Search, Trash2, X } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { Label } from "@/core/ui/library/label";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/core/ui/library/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { aggregateDimensionBalances, type StockByLength } from "../hooks/useWoodStockByLength";
import { useDofBalance } from "../hooks/useDofBalance";
import { cn } from "@/core/ui/utils";
import { MasterDetailLayout } from "@/core/ui/Layout/MasterDetailLayout";
import { calculateItemM3 } from "@/core/utils/wood-calculations";
import { Switch } from "@/core/ui/library/switch";
import { CustomProductDialog } from "./CustomProductDialog";
import { DofLoteSelector } from "@/modules/operacional/estoque/nicho/madereira/components/dof/DofLoteSelector";
import { getCatalogItemValidationError, getCatalogVisibilityFilters } from "./catalogVisibility";

// Interfaces
interface WoodItem {
  productId?: string;
  productName: string;
  quantity: number;
  price: number;
  total: number;
  unit?: string;
  essence?: string;
  caliber?: string;
  width?: number;
  height?: number;
  length?: number;
  selectedLength?: number;
  line_m3?: number;
  is_custom_manual?: boolean;
  description_manual?: string;
  dof_lote_id?: string;
  dof_lote?: unknown;
  dof_number?: string | null;
  dof_color_tag?: string | null;
  categoryName?: string;
  code?: string;
  isPlaned?: boolean;
  basePrice?: number;
  planingSurchargePercent?: number;
  requestedLength?: number;
  is_wood?: boolean;
  dof_required?: boolean;
  thickness?: number;
  volume_m3?: number;
}

interface DofAllocation {
  carga_id: string;
  dof_lote_id: string;
  dof_number: string;
  color_tag: string;
  material?: string | null;
  available_quantity: number;
  available_volume_m3: number;
  allocated_quantity: number;
  allocated_volume_m3: number;
  length?: number | null;
  width?: number | null;
  thickness?: number | null;
  entry_date: string;
}

interface CatalogItem {
  id: string;
  name: string;
  sku: string;
  category_name?: string;
  essence_name?: string;
  stockQuantity: number;
  uom: string;
  unit_of_measure?: string;
  width?: number;
  thickness?: number;
  height?: number;
  available_dimensions?: number[];
  sellPrice?: number;
  sale_price?: number;
  is_wood?: boolean;
  dof_required?: boolean;
}

function parseWoodNameFallback(name?: string | null) {
  const raw = String(name || '').trim();
  const match = raw.match(/^(.*?)\s+(\d+(?:[,.]\d+)?)\s*a\s*(\d+(?:[,.]\d+)?)\s*cm\s*x\s*(\d+(?:[,.]\d+)?)\s*m/i);
  if (!match) return {};
  const material = match[1].replace(/[-–]+$/g, '').trim();
  return {
    material: material || undefined,
    width: Number(match[2].replace(',', '.')) || undefined,
    thickness: Number(match[3].replace(',', '.')) || undefined,
    length: Number(match[4].replace(',', '.')) || undefined,
  };
}

export interface ItemStepProps {
  onItemsChange: (items: unknown[]) => void;
  currentItems: unknown[];
  config?: { module_niche?: string };
}

export function WoodItemSelectionStep({ onItemsChange, currentItems, config }: ItemStepProps) {
  const { data: companyData } = useCompanyScope();
  const userCompany = companyData?.companyId || '';
  
  // -- State --
  const [activeTab, setActiveTab] = useState("catalog");
  const [productSearchFilters, setProductSearchFilters] = useState({ name: '', sku: '', category_essence: '' });
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [isDimensionSelectionOpen, setIsDimensionSelectionOpen] = useState(false);
  const [selectedDimensionalProduct, setSelectedDimensionalProduct] = useState<unknown>(null);
  const [dimensionBalances, setDimensionBalances] = useState<StockByLength[]>([]);
  const [dimensionQuantities, setDimensionQuantities] = useState<Record<number, number>>({});
  const [isDofSelectorOpen, setIsDofSelectorOpen] = useState(false);

  
  // Current Item State (Staging)
  const [currentItem, setCurrentItem] = useState<WoodItem>({
      productName: "", quantity: 1, price: 0, total: 0, unit: "un"
  });
  const [isStagingExpanded, setIsStagingExpanded] = useState(true);
  const [customProductOpen, setCustomProductOpen] = useState(false);
  const currentItemValidationError = getCatalogItemValidationError(currentItem);

  // -- Queries --
  const { data: productsData, isLoading: isLoadingProducts, error: productsError } = useQuery({
      queryKey: ['products-catalog-wood', userCompany, config?.module_niche ?? 'unknown', productSearchFilters],
      queryFn: async () => {
          const filters = {
              search: productSearchFilters.name || productSearchFilters.sku || '',
              essence: productSearchFilters.category_essence !== 'all' ? productSearchFilters.category_essence : '',
              pageSize: 50,
              ...getCatalogVisibilityFilters(config?.module_niche),
          };
          console.log("Fetching catalog items with filters:", filters, "for company:", userCompany);
          const result = await stockRepository.getCatalogItems(userCompany, filters);
          console.log("Catalog items result:", result);
          return result;
      },
      enabled: !!userCompany,
  });
  // Fonte oficial: vw_mod_stock_catalog_items (snake_case). Sem normalização agressiva.
  const products = (productsData?.items || []) as any[];

  // Saldo por comprimento exibido no diálogo (carregado ao clicar no produto).
  const stockByLength = dimensionBalances;


  const { data: dofBalance } = useDofBalance(currentItem.productId, userCompany);
  const { data: dofAvailabilityByProduct = new Map<string, { volume: number; pieces: number }>() } = useQuery({
    queryKey: ['quote-dof-availability-by-product', userCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.DOF_CARGAS_ERP)
        .select('product_id, quantity, volume_m3, remaining_quantity')
        .eq('hub_company_id', userCompany)
        .gt('remaining_quantity', 0);

      if (error) throw error;

      return (data || []).reduce((acc, item: any) => {
        if (!item.product_id) return acc;
        const totalPieces = Number(item.quantity) || 0;
        const remainingPieces = Number(item.remaining_quantity) || 0;
        const totalVolume = Number(item.volume_m3) || 0;
        const availableVolume = totalPieces > 0
          ? totalVolume * (remainingPieces / totalPieces)
          : totalVolume;
        const previous = acc.get(item.product_id) || { volume: 0, pieces: 0 };
        acc.set(item.product_id, {
          volume: previous.volume + availableVolume,
          pieces: previous.pieces + remainingPieces,
        });
        return acc;
      }, new Map<string, { volume: number; pieces: number }>());
    },
    enabled: !!userCompany,
    staleTime: 30000,
  });

  // -- Handlers --

  const handleProductClick = async (product: any) => {
     const basePrice = Number(product.sale_price ?? product.sellPrice ?? 0);
     const planingPct = Number(product.planing_surcharge_percent || 0);
     const parsedWoodName = parseWoodNameFallback(product.name);
     const widthNum = product.width != null ? Number(product.width) : parsedWoodName.width;
     const thicknessNum = product.thickness != null ? Number(product.thickness) : parsedWoodName.thickness;
     const heightNum = product.height != null ? Number(product.height) : undefined;
     const lengthNum = product.length != null ? Number(product.length) : parsedWoodName.length;
     const unit = product.uom ?? product.uom_code ?? product.unit_of_measure ?? 'un';
     const stagingItem: WoodItem = {
         productId: product.id,
         productName: product.name,
         quantity: 1,
         price: basePrice,
         basePrice,
         planingSurchargePercent: planingPct,
         isPlaned: false,
         total: basePrice,
         unit,
         code: product.sku,
         categoryName: product.category_name,
         width: widthNum,
         thickness: thicknessNum,
         height: thicknessNum ?? heightNum,
         length: lengthNum,
         selectedLength: lengthNum,
         essence: product.essence_name || product.material || parsedWoodName.material,
         is_wood: !!(product.is_wood || product.dof_required || unit === 'm3'),
         dof_required: !!product.dof_required
     } as WoodItem;

     setCurrentItem(stagingItem);

     // Fonte única dos comprimentos: vw_mod_stock_dimension_balances
     // (mesma da tela de Estoque). Sem chute por nome quando há saldo cadastrado.
     let balances: StockByLength[] = [];
     if (stagingItem.is_wood && userCompany && product.id) {
        try {
          const rows = await stockRepository.getProductDimensionBalances(userCompany, product.id);
          balances = aggregateDimensionBalances(rows);
        } catch (error) {
          console.error('[WoodItemSelectionStep] Falha ao buscar saldo por comprimento:', error);
          balances = [];
        }
     }

     if (balances.length > 0) {
         // Produto com comprimentos cadastrados: escolher o comprimento primeiro,
         // inclusive quando exige DOF (o seletor de lotes abre em seguida).
         setSelectedDimensionalProduct(product);
         setDimensionBalances(balances);
         setDimensionQuantities({});
         setIsDimensionSelectionOpen(true);
         return;
     }

     // Sem saldo por comprimento (SKU já é de um único tamanho): fluxo direto.
     if (stagingItem.dof_required) {
         setIsDofSelectorOpen(true);
     }
  };


  const addItemManual = () => {
      const qty = Number(currentItem.quantity) || 0;
      const price = Number(currentItem.price) || 0;
      const name = (currentItem.productName || '').trim();
      if (currentItemValidationError) {
          return;
      }
      const total = qty * price;
      const enriched: WoodItem = {
        ...currentItem,
        productName: name,
        quantity: qty,
        price,
        is_custom_manual: currentItem.is_custom_manual ?? !currentItem.productId,
        total,
        volume_m3: calculateItemM3({
          is_wood: currentItem.is_wood,
          uom_code: currentItem.unit,
          length: currentItem.length,
          width: currentItem.width,
          thickness: currentItem.thickness,
          height: currentItem.height,
          quantity: qty,
          selectedLength: currentItem.selectedLength,
        }),
      };
      onItemsChange([...currentItems, enriched]);
      setCurrentItem({ productName: "", quantity: 1, price: 0, total: 0, unit: "un" }); // Reset
  };

  const handleDofAllocationsSelected = (allocations: DofAllocation[]) => {
      const requestedPieces = Math.max(1, Math.round(Number(currentItem.quantity) || 1));
      const price = Number(currentItem.price) || 0;
      const name = (currentItem.productName || '').trim();
      if (!name || requestedPieces <= 0 || price <= 0 || allocations.length === 0) {
          return;
      }

      const enrichedItems = allocations.map((allocation): WoodItem => {
        const allocatedPieces = Math.max(0, Math.round(Number(allocation.allocated_quantity) || 0));
        const allocatedVolumeM3 = Number(allocation.allocated_volume_m3) || 0;
        const allocationWidth = allocation.width != null ? Number(allocation.width) : currentItem.width;
        const allocationThickness = allocation.thickness != null ? Number(allocation.thickness) : currentItem.thickness;
        const allocationLength = allocation.length != null ? Number(allocation.length) : currentItem.length;
        const allocationCaliber = allocationWidth && allocationThickness
          ? `${allocationWidth} x ${allocationThickness} cm`
          : currentItem.caliber;
        // O saldo físico da carga é controlado em peças. Uma carga legada pode
        // ainda não ter volume_m3 preenchido; isso não pode impedir a venda de
        // peças que o próprio lote declara disponíveis.
        const priceIsPerCubicMeter = ['m3', 'm³'].includes(String(currentItem.unit || '').toLowerCase());
        const total = priceIsPerCubicMeter
          ? allocatedVolumeM3 * price
          : allocatedPieces * price;
        return {
        ...currentItem,
        productName: name,
        quantity: allocatedPieces,
        price,
        is_custom_manual: false,
        total,
        unit: 'pc',
        dof_lote_id: allocation.dof_lote_id,
        dof_number: allocation.dof_number,
        dof_color_tag: allocation.color_tag,
        essence: allocation.material || currentItem.essence,
        caliber: allocationCaliber,
        dof_lote: {
          id: allocation.dof_lote_id,
          dof_number: allocation.dof_number,
          color_tag: allocation.color_tag,
          material: allocation.material || currentItem.essence || null,
          carga_id: allocation.carga_id,
          allocated_quantity: allocatedPieces,
          allocated_volume_m3: allocatedVolumeM3,
          length: allocationLength ?? null,
          width: allocationWidth ?? null,
          thickness: allocationThickness ?? null,
        },
        length: allocationLength,
        selectedLength: allocationLength ?? currentItem.selectedLength,
        width: allocationWidth,
        thickness: allocationThickness,
        height: allocationThickness ?? currentItem.height,
        volume_m3: allocatedVolumeM3,
      };
      }).filter((item) => item.quantity > 0);

      if (enrichedItems.length === 0) return;

      onItemsChange([...currentItems, ...enrichedItems]);
      setCurrentItem({ productName: "", quantity: 1, price: 0, total: 0, unit: "un" });
      setIsDofSelectorOpen(false);
  };

  const handleRemoveItem = (index: number) => {
      const newItems = [...currentItems];
      newItems.splice(index, 1);
      onItemsChange(newItems);
  };

  const confirmDimensionalSelection = () => {
      const product: any = selectedDimensionalProduct;
      if (!product) return;

      const unit = product.uom ?? product.uom_code ?? product.unit_of_measure ?? 'un';
      const finalPrice = Number(product.sale_price ?? product.sellPrice ?? 0);
      const isDof = !!product.dof_required;
      const selections: WoodItem[] = [];

      Object.entries(dimensionQuantities).forEach(([lengthStr, qty]) => {
          if (!(qty > 0)) return;
          const length = parseFloat(lengthStr);
          const balance = stockByLength.find((slot) => Math.abs(slot.length - length) < 0.001);
          const width = Number(product.width ?? balance?.width) || undefined;
          const thickness = Number(product.thickness ?? balance?.thickness) || undefined;

          const item: WoodItem = {
              productId: product.id,
              productName: product.name,
              quantity: qty,
              selectedLength: length,
              length: length,
              price: finalPrice,
              basePrice: finalPrice,
              planingSurchargePercent: Number(product.planing_surcharge_percent || 0),
              isPlaned: false,
              total: finalPrice * qty,
              unit,
              width,
              thickness,
              height: thickness ?? (Number(product.height) || undefined),
              essence: product.essence_name || product.material,
              categoryName: product.category_name,
              code: product.sku,
              is_wood: true,
              dof_required: isDof
          } as WoodItem;

          item.volume_m3 = calculateItemM3({
            is_wood: true,
            uom_code: item.unit,
            length: item.length,
            width: item.width,
            thickness: item.thickness,
            height: item.height,
            quantity: item.quantity,
            selectedLength: item.selectedLength,
          });

          if (['m3', 'm³'].includes(String(unit).toLowerCase())) {
              item.total = (item.volume_m3 || 0) * finalPrice;
          }

          selections.push(item);
      });

      if (selections.length === 0) {
          return;
      }

      setIsDimensionSelectionOpen(false);

      if (isDof) {
          // Produto com DOF: o comprimento escolhido vira o item em edição e o
          // seletor de lotes abre em seguida para alocar as peças.
          setCurrentItem(selections[0]);
          setSelectedDimensionalProduct(null);
          setDimensionQuantities({});
          setIsDofSelectorOpen(true);
          return;
      }

      onItemsChange([...currentItems, ...selections]);
      setCurrentItem({ productName: "", quantity: 1, price: 0, total: 0, unit: "un" });
      setSelectedDimensionalProduct(null);
      setDimensionQuantities({});
  };


  // Helper function to render DOF status badge
  const renderDofStatusBadge = () => {
    if (!currentItem.dof_required || !dofBalance) {
      return null;
    }

    const dofOk = dofBalance.total_remaining > 0;

    return (
      <Badge variant={dofOk ? "default" : "destructive"} className="ml-2">
        {dofOk ? (
          <span className="flex items-center gap-1">
            <Check className="h-3 w-3" />
            DOF OK
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <Info className="h-3 w-3" />
            Saldo DOF Insuficiente
          </span>
        )}
      </Badge>
    );
  };

  return (
    <>
        <MasterDetailLayout
            variant="detached"
            leftPanel={
                <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-1 flex-col h-full min-h-0">
                    <TabsList className="hidden">
                        <TabsTrigger value="catalog">Catálogo</TabsTrigger>
                        <TabsTrigger value="manual">Manual</TabsTrigger>
                    </TabsList>

                 <TabsContent value="catalog" className="flex-1 data-[state=active]:flex flex-col min-h-0 h-full m-0 p-0">
                    <div className="flex items-center justify-between py-2 px-4 border-b bg-muted/40 shadow-sm h-10 shrink-0">
                        <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                            <BoxIcon className="h-4 w-4" />Catálogo
                        </h3>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                className="h-6 text-xs text-muted-foreground hover:text-primary rounded-md px-2 hover:bg-muted"
                                onClick={() => setCustomProductOpen(true)}
                            >
                                <BoxIcon className="mr-1.5 h-3.5 w-3.5" />Item Personalizado
                            </Button>
                        </div>
                    </div>

                    <div className="p-3 space-y-3 bg-background border-b shadow-[0_2px_4px_-2px_rgba(0,0,0,0.05)] relative z-0 shrink-0">
                        <div className="flex gap-2 items-center">
                            <div className="relative flex-1">
                                <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                                <Input 
                                    placeholder="Digite o nome do produto..." 
                                    className="h-9 pl-8 bg-muted/30 focus-visible:bg-background transition-all font-medium text-xs border border-input" 
                                    value={productSearchFilters.name}
                                    onChange={e => setProductSearchFilters(prev => ({...prev, name: e.target.value}))}
                                />
                            </div>
                            <Button variant="outline" className="h-9 w-9 shrink-0 border-2 rounded-xl" title="Filtros Avançados">
                                <Filter className="h-4 w-4" />
                            </Button>
                            <Button className="h-9 w-9 shrink-0 bg-gradient-to-r from-primary to-primary-gradient text-white shadow-md hover:shadow-lg rounded-xl relative overflow-hidden group" title="Buscar">
                                <Search className="h-4 w-4" />
                                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-background/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-out" />
                            </Button>
                        </div>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto p-1.5 bg-background/50 dark:bg-muted/5 space-y-1.5 custom-scrollbar">
                        {isLoadingProducts && (
                            <div className="p-4 text-center text-muted-foreground">
                                <p className="text-sm">Carregando catálogo...</p>
                            </div>
                        )}
                        {productsError && (
                            <div className="p-4 text-center text-destructive">
                                <p className="text-sm">Erro ao carregar catálogo: {(productsError as Error)?.message}</p>
                            </div>
                        )}
                        {!isLoadingProducts && products.length === 0 && (
                            <div className="p-4 text-center text-muted-foreground">
                                <p className="text-sm">Nenhum produto encontrado no catálogo</p>
                            </div>
                        )}
                        {products.map((product: any) => {
                          const widthNum = product.width != null ? Number(product.width) : undefined;
                          const thicknessNum = product.thickness != null ? Number(product.thickness) : undefined;
                          const heightNum = product.height != null ? Number(product.height) : undefined;
                          const priceNum = Number(product.sale_price ?? product.sellPrice ?? 0);
                          const catalogStockQty = Number(product.stock_quantity ?? product.effective_stock_quantity ?? 0);
                          const dofStockQty = product.dof_required
                            ? Number(dofAvailabilityByProduct.get(product.id)?.pieces || 0)
                            : 0;
                          const stockQty = product.dof_required ? dofStockQty : catalogStockQty;
                          const unit = product.uom ?? product.uom_code ?? '';
                          const stockUnit = product.dof_required ? 'pc' : unit;
                          return (
                            <div key={product.id}
                                 className="group flex items-stretch border rounded-[4px] cursor-pointer transition-all hover:shadow-sm relative overflow-hidden bg-background border-border/60 hover:border-primary/40 hover:bg-muted/30"
                                 onClick={() => handleProductClick(product)}
                            >
                              <div className="flex-1 min-w-0 p-2 flex flex-col justify-center pl-3">
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                      <span className="font-bold text-xs truncate leading-none text-foreground">{product.name}</span>
                                  </div>
                                  <div className="mb-1 text-[10px] text-muted-foreground italic flex items-center gap-1">
                                      {product.essence_name || 'Geral'}
                                  </div>

                                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
                                      <span className={cn(
                                          "font-medium font-mono flex items-center justify-between min-w-[80px]",
                                          stockQty > 0 ? "text-green-600" : "text-red-500"
                                      )}>
                                          <BoxIcon className={cn("h-3 w-3 flex-shrink-0", stockQty <= 0 && "opacity-50")} />
                                          {stockQty > 0 ? (
                                              <span className="flex items-center">
                                                  {stockQty}
                                                  <span className="ml-1 text-[9px] uppercase">{stockUnit}</span>
                                              </span>
                                          ) : (
                                              <span className="text-[9px]">Sem Estoque</span>
                                          )}
                                      </span>
                                      <span className="w-px h-3 bg-border" />

                                      {widthNum != null && (
                                          <>
                                              <span className="font-medium text-foreground/80 flex items-center gap-1 bg-muted/30 px-1 rounded-sm">
                                                  <span className="uppercase text-[9px] font-bold text-muted-foreground mr-0.5">Dim:</span>
                                                  {widthNum.toFixed(2)}
                                                  <span className="text-[8px] mx-0.5">x</span>
                                                  {thicknessNum != null ? thicknessNum.toFixed(2) : (heightNum != null ? heightNum.toFixed(2) : '??')}
                                                  <span className="text-[9px] ml-0.5 text-muted-foreground">cm</span>
                                              </span>
                                              <span className="w-px h-3 bg-border" />
                                          </>
                                      )}

                                      <span className="font-mono opacity-80">{product.sku}</span>
                                  </div>

                                  {Array.isArray(product.available_dimensions) && product.available_dimensions.length > 0 && (
                                      <div className="flex flex-wrap gap-1 mt-1.5 pt-1.5 border-t border-border/40">
                                          <span className="text-[9px] text-muted-foreground font-medium mr-1">Comp no Estoque:</span>
                                          {product.available_dimensions.slice(0, 5).map((len: number, lidx: number) => (
                                              <div key={lidx} className="inline-flex items-center rounded-full border py-0.5 font-semibold transition-colors text-[9px] h-3.5 px-1 bg-muted/50 font-mono text-muted-foreground border-border/60">
                                                  {Number(len).toFixed(2)}m
                                              </div>
                                          ))}
                                          {product.available_dimensions.length > 5 && (
                                              <span className="text-[8px] text-muted-foreground">+{product.available_dimensions.length - 5}</span>
                                          )}
                                      </div>
                                  )}
                              </div>

                              <div className="flex flex-col justify-center items-end px-3 bg-muted/10 border-l border-dashed border-border/60 min-w-[100px]">
                                  <div className="text-xs font-bold text-primary whitespace-nowrap font-mono text-right w-full">
                                      R$ {priceNum.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
                                  </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                 </TabsContent>

                <TabsContent value="manual" className="m-0 p-0 data-[state=active]:flex flex-col h-full min-h-0 flex-1">
                    <div className="flex items-center justify-between py-2 px-4 border-b bg-muted/40 shadow-sm h-10 shrink-0">
                        <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                            <BoxIcon className="h-4 w-4" />Item Personalizado
                        </h3>
                        <Button
                            variant="ghost"
                            className="h-6 text-xs text-muted-foreground hover:text-primary rounded-md px-2 hover:bg-muted"
                            onClick={() => setActiveTab("catalog")}
                        >
                            ← Voltar ao Catálogo
                        </Button>
                    </div>
                    <div className="p-6 space-y-4 flex-1 overflow-y-auto">
                     <div className="space-y-2">
                         <Label>Descrição do Item</Label>
                         <Input 
                            value={currentItem.productName} 
                            onChange={e => setCurrentItem({...currentItem, productName: e.target.value})}
                         />
                     </div>
                     <div className="grid grid-cols-2 gap-4">
                         <div className="space-y-2">
                             <Label>Quantidade</Label>
                             <Input type="number"
                                value={currentItem.quantity} 
                                onChange={e => setCurrentItem({...currentItem, quantity: Number(e.target.value)})}
                             />
                         </div>
                         <div className="space-y-2">
                             <Label>Preço Unit.</Label>
                             <Input type="number"
                                value={currentItem.price} 
                                onChange={e => setCurrentItem({...currentItem, price: Number(e.target.value)})}
                             />
                         </div>
                     </div>
                      <Button className="w-full" onClick={addItemManual}>
                          <Plus className="mr-2 h-4 w-4" /> Adicionar Item Manual
                      </Button>
                    </div>
                </TabsContent>
            </Tabs>
            }
            rightPanel={
                <>
                {/* 1. STAGING AREA (Adicionar Item) */}
                <div className={cn(
                    "flex flex-col shrink-0 border-b bg-background/50 transition-all duration-300 ease-in-out overflow-y-auto",
                    currentItem.productName ? "h-auto max-h-[75%]" : "h-[100px]"
                )}>
                    <div className="py-2 px-4 border-b bg-muted/40 flex justify-between items-center h-10 shadow-sm shrink-0">
                        <h3 className="font-bold flex items-center gap-2 text-sm text-muted-foreground">
                            <BoxIcon className="h-4 w-4" />Adicionar Item ao Orçamento
                        </h3>
                        {currentItem.productName && (
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 text-xs text-muted-foreground hover:bg-muted"
                                onClick={() => setCurrentItem({ productName: "", quantity: 1, price: 0, total: 0, unit: "un" })}
                            >
                                Limpar Seleção
                            </Button>
                        )}
                    </div>

                    {!currentItem.productName ? (
                        <div className="flex flex-col items-center justify-center flex-1 gap-1.5 text-muted-foreground/40 py-2 animate-in fade-in duration-300">
                            <Package className="h-6 w-6 stroke-[1.5]" />
                            <p className="font-bold text-[10px] uppercase tracking-widest">Aguardando Seleção</p>
                        </div>
                    ) : (
                        <div className="w-full space-y-2 animate-in fade-in duration-300">
                            <div className="w-full bg-background overflow-hidden transition-all duration-300">
                                <div className="flex items-center gap-2 p-2 pr-2">
                                     <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className={cn(
                                            "h-8 w-8 rounded-full shrink-0 text-muted-foreground transition-transform duration-300",
                                            !isStagingExpanded && "-rotate-90"
                                        )}
                                        onClick={() => setIsStagingExpanded(!isStagingExpanded)}
                                     >
                                        <ChevronDown className="h-4 w-4" />
                                     </Button>
                                     <div className="flex-1 min-w-0 cursor-pointer select-none" onClick={() => setIsStagingExpanded(!isStagingExpanded)}>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-foreground truncate">{currentItem.productName}</span>
                                        </div>
                                     </div>
                                     <div className="w-2"></div>
                                     
                                     <div className="flex items-center gap-2 bg-muted/30 rounded-lg p-1 border border-transparent hover:border-border/50 transition-colors">
                                        <div className="flex items-center bg-background rounded-md border h-8 shadow-sm">
                                            <Input 
                                                type="number" 
                                                aria-label="Quantidade do item"
                                                className="w-12 h-full border-0 bg-transparent text-center font-bold text-sm p-0 focus-visible:ring-0 [&::-webkit-inner-spin-button]:hidden appearance-none" 
                                                value={currentItem.quantity}
                                                onChange={e => setCurrentItem(prev => ({ ...prev, quantity: Number(e.target.value) }))}
                                            />
                                            <span className="text-[10px] text-muted-foreground font-medium pr-2 border-l pl-1 h-4 flex items-center">{currentItem.unit}</span>
                                        </div>

                                        <div className="flex items-center bg-background rounded-md border h-8 shadow-sm">
                                            <span className="pl-2 text-[10px] text-muted-foreground">R$</span>
                                            <Input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                aria-label="Preço unitário"
                                                className="w-20 h-full border-0 bg-transparent text-right font-bold text-sm px-1 focus-visible:ring-0"
                                                value={currentItem.price}
                                                onChange={e => {
                                                  const price = Number(e.target.value);
                                                  setCurrentItem(prev => ({
                                                    ...prev,
                                                    price,
                                                    basePrice: price,
                                                    total: price * prev.quantity,
                                                  }));
                                                }}
                                            />
                                        </div>
                                        
                                        <div className="text-right min-w-[70px] hidden sm:block">
                                            <div className="text-[10px] text-muted-foreground leading-none">Total</div>
                                            <div className="font-bold text-sm text-primary leading-tight">
                                                {(currentItem.quantity * currentItem.price).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                            </div>
                                        </div>

                                        <Button 
                                            className="bg-gradient-to-r from-primary to-primary-gradient hover:shadow-lg h-8 w-8 rounded-lg shadow-sm text-white shrink-0 p-0"
                                            onClick={addItemManual}
                                            disabled={Boolean(currentItemValidationError)}
                                            aria-label="Adicionar item ao orçamento"
                                        >
                                            <Plus className="h-5 w-5" />
                                        </Button>
                                     </div>
                                </div>

                                {currentItemValidationError && (
                                  <p className="px-3 pb-2 text-xs font-medium text-destructive" role="alert">
                                    {currentItemValidationError}
                                  </p>
                                )}

                            {/* Staging Details (SKU, Prices, etc) */}
                            <div className={cn(
                                "bg-muted/10 border-t border-dashed p-2 space-y-2 animate-in slide-in-from-top-1 rounded-b-md transition-all duration-300 overflow-hidden",
                                isStagingExpanded ? "h-auto opacity-100" : "h-0 py-0 opacity-0 border-none"
                            )}>
                                <div className="flex flex-wrap gap-1.5 items-center pb-1.5 border-b border-border/50">
                                    <div className="inline-flex items-center rounded-full border py-0.5 font-semibold text-[9px] font-mono tracking-wide px-1.5 bg-secondary text-secondary-foreground">
                                        {currentItem.code || 'NO-SKU'}
                                    </div>
                                    <div className="flex items-center gap-1 ml-auto">
                                        <div className="inline-flex items-center rounded-full border py-0.5 bg-background h-4 text-[9px] text-muted-foreground border-dashed px-1.5">
                                            {currentItem.unit}
                                        </div>
                                        <div className="inline-flex items-center rounded-full border py-0.5 bg-primary/10 text-primary border-primary/20 h-4 text-[9px] font-bold px-1.5">
                                            R$ {currentItem.price.toFixed(2)}
                                        </div>
                                    </div>
                                </div>

                                <div className={cn(
                                  "grid gap-2",
                                  currentItem.dof_required ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2"
                                )}>
                                    <div className="space-y-1.5">
                                        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                            <Info className="h-2.5 w-2.5" /> Especificações
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">
                                            {currentItem.categoryName} {currentItem.width ? `| ${currentItem.width}x${currentItem.height}` : ''}
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                            <Check className="h-2.5 w-2.5" /> Configuração
                                        </div>
                                        <div className="bg-background rounded-md border p-2 space-y-2 h-full flex flex-col justify-center">
                                            {(currentItem.planingSurchargePercent ?? 0) > 0 && (
                                              <div className="flex items-center justify-between gap-2 py-0.5">
                                                <span className="text-[10px] text-muted-foreground">
                                                  Aparelhado <span className="font-mono">(+{currentItem.planingSurchargePercent}%)</span>
                                                </span>
                                                <Switch
                                                  checked={!!currentItem.isPlaned}
                                                  onCheckedChange={(checked) => {
                                                    setCurrentItem(prev => {
                                                      const base = prev.basePrice ?? prev.price;
                                                      const pct = prev.planingSurchargePercent ?? 0;
                                                      const newPrice = checked ? base * (1 + pct / 100) : base;
                                                      return {
                                                        ...prev,
                                                        isPlaned: checked,
                                                        price: Number(newPrice.toFixed(2)),
                                                        total: Number((newPrice * prev.quantity).toFixed(2)),
                                                      };
                                                    });
                                                  }}
                                                />
                                              </div>
                                            )}
                                            {currentItem.is_wood && (
                                              <div className="flex items-center justify-between gap-2 py-0.5">
                                                <span className="text-[10px] text-muted-foreground">Volume (m³)</span>
                                                <span className="text-[10px] font-mono font-bold text-primary">
                                                  {calculateItemM3({
                                                    is_wood: currentItem.is_wood,
                                                    uom_code: currentItem.unit,
                                                    length: currentItem.length,
                                                    width: currentItem.width,
                                                    thickness: currentItem.thickness,
                                                    height: currentItem.height,
                                                    quantity: currentItem.quantity,
                                                    selectedLength: currentItem.selectedLength,
                                                  }).toFixed(3)}
                                                </span>
                                              </div>
                                            )}
                                            {!currentItem.is_wood && (currentItem.planingSurchargePercent ?? 0) === 0 && (
                                              <div className="flex items-center justify-center gap-2 py-1 opacity-60">
                                                <Check className="h-4 w-4 text-primary/50" />
                                                <span className="text-[10px] text-muted-foreground">Item pronto</span>
                                              </div>
                                            )}
                                        </div>
                                    </div>
                                    {currentItem.dof_required && (
                                        <div className="space-y-1.5">
                                            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                                🌲 DOF
                                            </div>
                                            <div className="bg-background rounded-md border p-2 space-y-1.5 h-full flex flex-col justify-center">
                                                <div className="text-[9px] text-muted-foreground">
                                                    <span className="font-medium">Disponível:</span>{' '}
                                                    {dofBalance?.total_remaining_pieces || 0} peça(s)
                                                    {(dofBalance?.total_remaining || 0) > 0 && ` / ${dofBalance.total_remaining.toFixed(3)} m³`}
                                                </div>
                                                {dofBalance && (
                                                  <div className="flex items-center gap-1">
                                                    {dofBalance.total_remaining_pieces > 0 ? (
                                                      <Badge variant="outline" className="h-5 text-[8px] bg-green-50 text-green-700 border-green-200">
                                                        <Check className="h-2.5 w-2.5 mr-0.5" /> DOF OK
                                                      </Badge>
                                                    ) : (
                                                      <Badge variant="destructive" className="h-5 text-[8px]">
                                                        <Info className="h-2.5 w-2.5 mr-0.5" /> Insuficiente
                                                      </Badge>
                                                    )}
                                                  </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                    )}
                </div>

                {/* 2. ITEMS LIST SECTION */}
                <div className="flex-1 overflow-hidden flex flex-col min-h-0 bg-background relative transition-all duration-300">
                    <div className="py-2 px-3 border-b bg-muted/20 flex justify-between items-center h-8 flex-shrink-0">
                        <h3 className="font-semibold text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                            <BoxIcon className="h-3 w-3" /> Itens do Orçamento ({currentItems.length})
                        </h3>
                    </div>

                    <div className="flex-1 overflow-y-auto p-0 scrollbar-thin">
                        <div className="divide-y relative">
                            {currentItems.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center p-4 text-center text-muted-foreground/60 text-xs text-[10px] min-h-[100px]">
                                    <BoxIcon className="h-6 w-6 mb-1 opacity-20" />
                                    <p>Sem itens adicionados.</p>
                                </div>
                            ) : (
                                currentItems.map((item, idx) => (
                                    <div key={idx} className="p-2 hover:bg-muted/10 flex gap-3 group relative items-center">
                                        <div className="mt-0 h-5 w-5 flex items-center justify-center bg-muted/30 rounded text-[10px] font-mono text-muted-foreground flex-shrink-0">
                                            {idx + 1}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="font-medium text-xs truncate text-[11px]" title={item.productName}>
                                                {item.productName}
                                            </div>
                                            <div className="text-[10px] text-muted-foreground flex gap-2 mt-0.5 flex-wrap">
                                                <span className="font-mono bg-muted/50 px-1 rounded">{item.quantity} {item.unit}</span>
                                                <span>x R$ {item.price.toFixed(2)}</span>
                                                {item.selectedLength && (
                                                    <span className="font-mono text-primary/70">{item.selectedLength.toFixed(2)}m</span>
                                                )}
                                                {item.essence && (
                                                    <span className="font-mono text-emerald-700">{item.essence}</span>
                                                )}
                                                {(item.width || item.thickness || item.height) && (
                                                    <span className="font-mono text-primary/70">
                                                        {[item.width, item.thickness ?? item.height].filter(Boolean).join(' x ')} cm
                                                    </span>
                                                )}
                                                {item.dof_required && (
                                                    <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                                                        🌲 {item.dof_number || 'Requer DOF'}{item.dof_color_tag ? ` / ${item.dof_color_tag}` : ''}
                                                    </span>
                                                )}
                                                {item.volume_m3 && (
                                                    <span className="font-mono text-primary/70">{item.volume_m3.toFixed(3)} m³</span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="text-right flex items-center gap-4 pr-3">
                                            <div className="font-bold text-sm text-primary">
                                                R$ {item.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                            </div>
                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-6 w-6 text-primary rounded-xl"
                                                    onClick={() => {
                                                        setCurrentItem({
                                                            ...item,
                                                            total: item.total
                                                        });
                                                        handleRemoveItem(idx);
                                                    }}
                                                >
                                                    <Edit2 className="h-3 w-3" />
                                                </Button>
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-6 w-6 text-red-600 rounded-xl"
                                                    onClick={() => handleRemoveItem(idx)}
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="p-2 border-t bg-muted/10 flex-shrink-0">
                        <div className="flex justify-between items-center text-sm font-bold">
                            <span>Total Geral</span>
                            <span className="text-lg text-primary font-mono">
                                R$ {currentItems.reduce((acc, i) => acc + i.total, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                    </div>
                </div>
                </>
            }
        />

        {/* DIMENSION DIALOG (The "Lego" part for Wood) */}
        <Dialog open={isDimensionSelectionOpen} onOpenChange={setIsDimensionSelectionOpen}>
            <DialogContent className="max-w-2xl bg-background border shadow-xl">
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                    <Ruler className="h-5 w-5 text-primary" />
                    Selecione as Dimensões: {selectedDimensionalProduct?.name}
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                    {(selectedDimensionalProduct as any)?.dof_required
                      ? 'Selecione o comprimento e a quantidade. Em seguida, o lote DOF será alocado.'
                      : 'Selecione a quantidade para cada comprimento disponível em estoque.'}

                </DialogDescription>
                
                <div className="max-h-[400px] overflow-y-auto border rounded-xl bg-muted/5 custom-scrollbar">
                    <Table>
                        <TableHeader className="bg-muted/50 sticky top-0 z-10">
                            <TableRow>
                                <TableHead className="w-1/3 text-[10px] uppercase font-bold tracking-wider">Comprimento (m)</TableHead>
                                <TableHead className="w-1/3 text-[10px] uppercase font-bold tracking-wider">Saldo Atual</TableHead>
                                <TableHead className="w-1/3 text-[10px] uppercase font-bold tracking-wider">Quantidade</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {stockByLength.map((slot: unknown) => (
                                <TableRow key={slot.length} className="hover:bg-primary/5 transition-colors group">
                                    <TableCell className="font-mono font-medium text-sm">{slot.length.toFixed(2)}m</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="font-mono bg-background">
                                            {slot.quantity} un
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="relative w-24">
                                            <Input 
                                                type="number" 
                                                min="0"
                                                className="h-9 font-bold text-center border-2 focus-visible:ring-primary/20"
                                                placeholder="0"
                                                value={dimensionQuantities[slot.length] || ''}
                                                onChange={(e) => setDimensionQuantities(prev => ({
                                                    ...prev,
                                                    [slot.length]: Number(e.target.value)
                                                }))}
                                            />
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {stockByLength.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center py-12 text-muted-foreground italic bg-background/50">
                                        <BoxIcon className="mx-auto h-8 w-8 mb-2 opacity-20" />
                                        Nenhum saldo por dimensão encontrado.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
                
                <DialogFooter className="gap-2 sm:gap-0 bg-muted/20 -mx-6 -mb-6 p-4 border-t">
                     <Button variant="ghost" onClick={() => setIsDimensionSelectionOpen(false)} className="rounded-xl">Cancelar</Button>
                     <Button 
                        onClick={confirmDimensionalSelection} 
                        className="bg-gradient-to-r from-primary to-primary-gradient text-white shadow-lg hover:shadow-primary/20 rounded-xl px-8"
                     >
                        Confirmar Seleção
                     </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <CustomProductDialog
          open={customProductOpen}
          onOpenChange={setCustomProductOpen}
          hubCompanyId={userCompany}
          onCreated={(item: any) => {
            // Item personalizado cai em staging/currentItem para permitir
            // edição de preço/quantidade antes do botão "+" adicionar à lista.
            const qty = Number(item?.quantity ?? 1) || 1;
            const price = Number(item?.price ?? 0) || 0;
            setCurrentItem({
              ...item,
              quantity: qty,
              price,
              total: qty * price,
              unit: item?.unit ?? 'un',
              is_custom_manual: true,
            } as WoodItem);
            setActiveTab('manual');
          }}
        />

        {currentItem.productId && currentItem.dof_required && (
          <DofLoteSelector
            productId={currentItem.productId}
            open={isDofSelectorOpen}
            onOpenChange={setIsDofSelectorOpen}
            onSelect={handleDofAllocationsSelected}
            requiredQuantity={Number(currentItem.quantity) || 1}
            unit="pc"
            existingDofLoteId={currentItem.dof_lote_id}
            existingQuantity={currentItem.quantity}
            selectedLength={currentItem.selectedLength ?? currentItem.length}
            selectedWidth={currentItem.width}
            selectedThickness={currentItem.thickness}
          />

        )}
    </>
  );
}
