import { useEffect, useMemo, useState } from 'react';
import { ArrowRightLeft, Box as BoxIcon, Check, ChevronRight, Edit, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Label } from '@/core/ui/library/label';
import { Card } from '@/core/ui/library/card';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Badge } from '@/core/ui/library/badge';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { cn } from '@/core/ui/utils';
import { toast } from "sonner";
import { MasterDetailPanel } from '@/core/ui/Layout/module-ui';

export interface StockPieceDistribution {
  product_id: string;
  product_name: string;
  sku?: string;
  length: number; 
  width: number;
  thickness: number;
  quantity: number;
  processing_type: string;
  dimension_schema?: string;
  unit_price?: number; 
}

interface StockDistributionSectionProps {
  companyId: string;
  maxVolume: number;
  madeiraId?: string;
  initialData?: StockPieceDistribution[];
  pricePerCubicMeter?: number;
  onDistributionChange: (distribution: StockPieceDistribution[]) => void;
  onValidationChange?: (isValid: boolean) => void;
  onTotalVolumeChange?: (volume: number) => void;
  className?: string;
}

export function StockDistributionSection({ 
  companyId, 
  maxVolume,
  madeiraId,
  initialData,
  pricePerCubicMeter,
  onDistributionChange,
  onValidationChange,
  onTotalVolumeChange,
  className
}: StockDistributionSectionProps) {
  // Helpers
  const cleanName = (name: string) => name.replace(/\s+/g, ' ').trim();
  const formatProductDimensions = (product: unknown) => {
       if (!product) return { formatted: '', raw: { w:0, t:0, l:0 } };
       return {
           formatted: `${product.height}x${product.width}${product.length > 0 ? `x${product.length}` : ''}`,
           raw: { w: product.width, t: product.height, l: product.length }
       };
  };

  const [pieces, setPieces] = useState<StockPieceDistribution[]>(initialData || []);
  const [unitMode, setUnitMode] = useState<'cm' | 'm'>('cm');
  
  // Staging State
  const [selectedProduct, setSelectedProduct] = useState<unknown>(null);
  const [stagingItem, setStagingItem] = useState<Partial<StockPieceDistribution>>({
      quantity: 1,
      processing_type: 'madeira_serrada',
      length: 0,
      width: 0,
      thickness: 0
  });

  // Search State
  const [searchTerm, setSearchTerm] = useState('');

  // Update pieces if initialData changes
  useEffect(() => {
     if (initialData && initialData.length > 0 && pieces.length === 0) {
         setPieces(initialData);
     }
  }, [initialData]);

  const toggleUnitMode = () => setUnitMode(prev => prev === 'cm' ? 'm' : 'cm');

  // Buscar produtos
  const { data: products = [], isLoading: isLoadingProducts } = useQuery({
    queryKey: ['products-for-distribution', companyId, madeiraId],
    queryFn: async () => {
        if (!madeiraId) return [];

        const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS)
        .select(`
            id, 
            name, 
            sku,
            width, 
            height, 
            length, 
            sale_price
        `)
        .eq('species_id', madeiraId)
        .eq('is_active', true);

        if (error) throw error;
        return data || [];
    },
    enabled: !!madeiraId
  });

  const filteredProducts = useMemo(() => {
    return products.filter(p => 
        p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.sku?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [products, searchTerm]);

  const getDimensionConfig = (schema: string = 'general') => {
    switch (schema) {
      case 'madeira_serrada':
      case 'madereira':
        return {
          labels: { width: 'Largura', thickness: 'Espessura', length: 'Comprimento' },
          units: unitMode
        };
      default:
        return {
          labels: { width: 'Largura', thickness: 'Altura', length: 'Comprimento' },
          units: unitMode
        };
    }
  };

  const getDisplayValue = (cmValue: number | undefined) => {
    if (cmValue === undefined) return '';
    return unitMode === 'm' ? (cmValue / 100).toFixed(2) : cmValue.toString();
  };

  const handleAddToDistribution = () => {
    if (!stagingItem.product_id || !stagingItem.quantity) {
        toast.error("Selecione um produto e informe a quantidade.");
        return;
    }

    const { formatted } = formatProductDimensions(selectedProduct);
    
    const newPiece: StockPieceDistribution = {
      product_id: stagingItem.product_id as string,
      product_name: stagingItem.product_name || selectedProduct?.name || "Produto",
      sku: stagingItem.sku || selectedProduct?.sku,
      width: stagingItem.width || 0,
      thickness: stagingItem.thickness || 0,
      length: stagingItem.length || 0,
      quantity: stagingItem.quantity || 1,
      processing_type: stagingItem.processing_type || 'madeira_serrada',
      unit_price: (((stagingItem.width || 0) / 100 * (stagingItem.thickness || 0) / 100 * (stagingItem.length || 0) / 100) * (pricePerCubicMeter || 0))
    };

    setPieces([...pieces, newPiece]);
    
    // Smooth reset but keep processing type and unit mode
    setSelectedProduct(null);
    setStagingItem({
       quantity: 1,
       processing_type: stagingItem.processing_type,
       length: 0,
       width: 0,
       thickness: 0
    });
  };

  const handleEditPiece = (index: number) => {
      const pieceToEdit = pieces[index];
      const product = products.find(p => p.id === pieceToEdit.product_id);
  
      if (product) {
          setSelectedProduct(product);
          setStagingItem({
              product_id: pieceToEdit.product_id,
              product_name: pieceToEdit.product_name,
              sku: pieceToEdit.sku,
              length: pieceToEdit.length,
              width: pieceToEdit.width,
              thickness: pieceToEdit.thickness,
              quantity: pieceToEdit.quantity,
              processing_type: pieceToEdit.processing_type
          });
          removePiece(index);
          toast.info("Item carregado para edição.");
      } else {
          toast.error("Produto original não encontrado no catálogo atual.");
      }
  };

  const removePiece = (index: number) => {
    const newPieces = [...pieces];
    newPieces.splice(index, 1);
    setPieces(newPieces);
  };

  const updatePiece = (index: number, field: keyof StockPieceDistribution, value: unknown) => {
    const newPieces = [...pieces];
    const piece = newPieces[index];
    (piece as unknown)[field] = value;
    setPieces(newPieces);
  };

  // Calculate Totals
  const totalVolume = pieces.reduce((acc, piece) => {
    const w = (piece.width || 0) / 100;
    const h = (piece.thickness || 0) / 100;
    const l = (piece.length || 0) / 100;
    return acc + ((w * h * l) * (piece.quantity || 0));
  }, 0);

  const totalLinearMeters = pieces.reduce((acc, piece) => {
    return acc + ((piece.length || 0) / 100 * (piece.quantity || 0));
  }, 0);

  const totalPrice = totalVolume * (pricePerCubicMeter || 0);

  // Stats for the metrics box
  const progressPercent = maxVolume > 0 ? Math.min((totalVolume / maxVolume) * 100, 100) : 0;
  const difference = totalVolume - maxVolume;
  const absDifference = Math.abs(difference);

  // Validation
  const tolerance = maxVolume * 0.10;
  const minVolume = maxVolume - tolerance;
  const maxVolumeLimit = maxVolume + tolerance;
  const isWithinTolerance = totalVolume >= minVolume && totalVolume <= maxVolumeLimit;
  const isAboveMaximum = totalVolume > maxVolumeLimit;

  // Sync
  useEffect(() => {
    onDistributionChange(pieces);
    onValidationChange?.(isWithinTolerance);
    onTotalVolumeChange?.(totalVolume);
  }, [pieces, isWithinTolerance, totalVolume]);

  const hasRequiredFilters = !!madeiraId;

  return (
    <MasterDetailPanel
      masterTitle="Catálogo"
      masterIcon={Search}
      masterWidth="w-full md:w-[35%] lg:w-[30%]"
      searchPlaceholder="Buscar por nome ou SKU..."
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      masterActions={
        <Badge variant="outline" className="text-[10px] font-bold bg-background/50 h-5 border-dashed">
            {products.length} itens
        </Badge>
      }
      masterContent={
        <div className="space-y-1.5">
            {isLoadingProducts && (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
                     <div className="h-6 w-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                     <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Carregando</span>
                </div>
            )}
            {!isLoadingProducts && filteredProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground/40 gap-3 border-2 border-dashed rounded-lg mx-2 border-muted">
                     <BoxIcon className="h-8 w-8 stroke-[1.5]" />
                     <p className="text-[11px] font-medium text-center px-4">Nenhum produto encontrado para esta essência.</p>
                </div>
            )}
            {filteredProducts.map(product => (
                <Button
                    type="button"
                    key={product.id}
                    variant="ghost"
                    className={cn(
                        "w-full h-auto flex flex-col items-start gap-1.5 p-3 text-left transition-all border border-transparent hover:bg-white dark:hover:bg-stone-900 hover:border-emerald-100 dark:hover:border-stone-800 hover:shadow-sm group relative",
                        selectedProduct?.id === product.id && "bg-emerald-50/50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 shadow-sm"
                    )}
                    onClick={() => {
                        setSelectedProduct(product);
                        setStagingItem({
                            product_id: product.id,
                            product_name: product.name,
                            sku: product.sku,
                            width: product.width || 0,
                            thickness: product.height || 0,
                            length: product.length || 0, 
                            quantity: 1,
                            processing_type: 'madeira_serrada'
                        });
                    }}
                >
                    <div className="flex items-center justify-between w-full">
                        <span className="font-bold text-xs uppercase text-stone-700 dark:text-stone-300 group-hover:text-primary dark:group-hover:text-primary-foreground">
                            {product.name}
                        </span>
                        <Badge variant="outline" className="text-[9px] h-4 px-1 py-0 font-mono bg-muted-foreground/5 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                            {product.sku || 'S-SKU'}
                        </Badge>
                    </div>
                    
                    <div className="flex items-center gap-2 text-[10px] font-semibold text-muted-foreground/80">
                        <span className="flex items-center gap-1 bg-muted/30 px-1.5 py-0.5 rounded leading-none dark:bg-stone-800/50">
                            {product.height}x{product.width}{product.length > 0 ? `x${product.length}` : ''}
                        </span>
                        <ArrowRightLeft className="h-2.5 w-2.5 opacity-40" />
                        <span className="text-primary/70">{product.sale_price ? (product.sale_price).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'R$ 0,00'}</span>
                    </div>
                    
                    {selectedProduct?.id === product.id && (
                        <div className="absolute right-2 bottom-2 h-4 w-4 bg-emerald-500 rounded-full flex items-center justify-center text-white animate-in zoom-in">
                            <Check className="h-2.5 w-2.5" />
                        </div>
                    )}
                </Button>
            ))}
        </div>
      }
      detailTitle="Área de Distribuição"
      detailIcon={Plus}
      detailActions={
        <div className="flex items-center bg-muted/30 p-0.5 rounded-lg border">
            <Button 
                type="button"
                variant={unitMode === 'cm' ? 'secondary' : 'ghost'} 
                size="sm" 
                className="h-6 text-[10px] px-2 font-bold uppercase rounded-md shadow-none"
                onClick={() => setUnitMode('cm')}
            >
                CM
            </Button>
            <Button 
                type="button"
                variant={unitMode === 'm' ? 'secondary' : 'ghost'} 
                size="sm" 
                className="h-6 text-[10px] px-2 font-bold uppercase rounded-md shadow-none"
                onClick={() => setUnitMode('m')}
            >
                M
            </Button>
        </div>
      }
      detailFooter={
        <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-y-2">
                {/* Left side: Main Volume + Key Metrics */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <div className="flex items-baseline gap-1.5">
                        <span className={cn(
                            "text-lg font-black tabular-nums tracking-tight transition-colors",
                            isAboveMaximum ? "text-destructive dark:text-red-400" : isWithinTolerance ? "text-green-600 dark:text-green-400" : "text-stone-900 dark:text-stone-100"
                        )} >
                            {totalVolume.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
                        </span>
                        <span className="text-[10px] font-bold text-muted-foreground">m³</span>
                        <span className="text-[9px] text-muted-foreground/60 font-medium whitespace-nowrap">
                            de {maxVolume.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} m³
                        </span>
                    </div>

                    {/* Vertical Divider (Desktop only) */}
                    <div className="hidden sm:block h-4 w-px bg-stone-200 dark:bg-stone-700" />

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                            <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-tighter opacity-70">Lineares:</span>
                            <span className="text-xs font-bold tabular-nums text-stone-700 dark:text-stone-300">
                                {totalLinearMeters.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}m
                            </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-tighter opacity-70">Total:</span>
                            <span className="text-xs font-bold tabular-nums text-stone-700 dark:text-stone-100">
                                {totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                            </span>
                        </div>
                    </div>
                </div>
                
                {/* Right side: Difference + Status */}
                <div className="flex items-center gap-2 shrink-0">
                    <div className={cn(
                        "flex items-baseline gap-1 px-2.5 py-1 rounded-xl border shadow-sm transition-all bg-card/50 dark:bg-stone-900/50",
                        isWithinTolerance 
                            ? "border-stone-200 dark:border-stone-700" 
                            : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/30"
                    )}>
                        <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-tighter opacity-70">Dif:</span>
                        <span className={cn(
                            "text-xs font-black tabular-nums",
                            isWithinTolerance 
                                ? (difference > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-green-600 dark:text-green-400")
                                : "text-destructive dark:text-red-400"
                        )}>
                            {difference > 0 ? '+' : ''}{difference.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}
                        </span>
                        <span className="text-[9px] text-muted-foreground font-bold">m³</span>
                    </div>

                    <div className={cn(
                        "inline-flex items-center h-8 rounded-xl border text-[10px] font-black uppercase tracking-wider px-3 shadow-sm shrink-0",
                        isAboveMaximum 
                          ? "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50" 
                          : isWithinTolerance 
                              ? "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-900/50"
                              : "bg-stone-50 dark:bg-stone-900/30 text-stone-700 dark:text-stone-400 border-stone-200 dark:border-stone-800"
                    )}>
                        {isWithinTolerance ? (
                            <>
                                <Check className="h-2 w-2 mr-1 stroke-[3]" /> OK
                            </>
                        ) : isAboveMaximum ? (
                            <>
                                <Plus className="h-2 w-2 mr-1 stroke-[3]" /> EXC
                            </>
                        ) : (
                            <>
                                <Search className="h-2 w-2 mr-1 stroke-[3]" /> PEND
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Progress bar and Percent */}
            <div className="flex items-center gap-3">
                <div className="relative h-1.5 flex-1 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                          "h-full rounded-full transition-all duration-700 ease-out relative",
                          isAboveMaximum ? "bg-destructive" : isWithinTolerance ? "bg-green-500" : "bg-emerald-500/60"
                      )} 
                      style={{ width: `${progressPercent}%` }}
                    >
                        <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                    </div>
                </div>
                <div className="flex items-baseline gap-1 shrink-0">
                    <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-tight">Progresso:</span>
                    <span className="text-xs font-black text-stone-700 dark:text-stone-200 tabular-nums">
                        {progressPercent.toFixed(0)}%
                    </span>
                 </div>
             </div>
        </div>
      }
      className={className}
    >
        <div className="space-y-6">
            {/* STAGING FORM */}
            <div className="relative">
                {!selectedProduct ? (
                    <div className="py-12 border-2 border-dashed rounded-xl flex flex-col items-center justify-center text-muted-foreground gap-3 bg-muted/10 animate-in fade-in zoom-in duration-300 dark:border-stone-800">
                        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                            <Plus className="h-5 w-5 opacity-50" />
                        </div>
                        <p className="text-sm font-bold text-stone-500 dark:text-stone-400">Selecione um produto do catálogo ao lado</p>
                        <p className="text-xs opacity-60">Escolha um item para configurar as dimensões da carga</p>
                    </div>
                ) : (
                    <Card className="p-4 space-y-4 shadow-md border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/20 animate-in slide-in-from-right-4">
                        <div className="flex flex-wrap items-center justify-between pb-3 border-b border-emerald-200 dark:border-emerald-800 gap-4">
                            <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                                    <BoxIcon className="h-5 w-5" />
                                </div>
                                <div className="flex flex-col">
                                    <div className="flex items-center gap-3">
                                        <span className="text-lg font-black text-stone-900 dark:text-stone-50 uppercase tracking-tight">{selectedProduct.name}</span>
                                        <div className="w-px h-4 bg-emerald-200 dark:bg-emerald-800" />
                                        <span className="text-xs font-mono font-bold text-emerald-600/80 dark:text-emerald-400/80">{selectedProduct.sku}</span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="w-full md:w-auto min-w-[200px]">
                                <Select
                                    value={stagingItem.processing_type}
                                    onValueChange={(value) => setStagingItem(prev => ({ ...prev, processing_type: value }))}
                                >
                                    <SelectTrigger className="h-9 border-2 border-emerald-200 dark:border-emerald-800 bg-background px-3 text-[11px] font-bold transition-all hover:border-emerald-400 focus:ring-emerald-200/50 rounded-xl shadow-sm">
                                        <SelectValue placeholder="Tipo de Processamento" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="madeira_serrada">Madeira Serrada</SelectItem>
                                        <SelectItem value="madeira_beneficiada">Madeira Beneficiada</SelectItem>
                                        <SelectItem value="produto_acabado">Produto Acabado</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            {(['width', 'thickness', 'length'] as const).map(key => {
                                const dimLabel = key === 'width' ? 'Largura' : key === 'thickness' ? 'Espessura/Altura' : 'Comprimento';
                                const isLocked = key !== 'length' && selectedProduct && selectedProduct[key === 'thickness' ? 'height' : key] > 0;
                                
                                return (
                                    <div key={key}>
                                        <Label className="text-sm font-medium flex items-center gap-1 text-stone-700 mb-2">
                                            {dimLabel} <span className="text-emerald-500/80 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider">({unitMode})</span> <span className="text-destructive">*</span>
                                        </Label>
                                        <div className="relative">
                                            <Input 
                                                type="number" 
                                                disabled={isLocked}
                                                className={cn(
                                                    "h-10 w-full rounded-md border px-3 py-2 text-base md:text-sm transition-all duration-200 pr-10",
                                                    isLocked 
                                                        ? "bg-muted cursor-not-allowed font-medium text-foreground border-input" 
                                                        : "bg-background font-bold border-emerald-200 focus-visible:border-emerald-400"
                                                )}
                                                value={getDisplayValue(stagingItem[key] as number)}
                                                onFocus={(e) => {
                                                    if (key === 'length' && stagingItem.length === 0) {
                                                        e.target.select();
                                                    }
                                                }}
                                                onChange={e => {
                                                    const val = parseFloat(e.target.value) || 0;
                                                    const cmVal = unitMode === 'm' ? val * 100 : val;
                                                    setStagingItem(prev => ({ ...prev, [key]: cmVal }));
                                                }}
                                                step={unitMode === 'm' ? "0.01" : "1"}
                                            />
                                            <span className="absolute right-3 top-2.5 text-sm text-muted-foreground font-medium pointer-events-none">{unitMode}</span>
                                        </div>
                                    </div>
                                );
                            })}
                            
                            <div>
                                <Label className="text-sm font-medium flex items-center gap-1 text-stone-700 dark:text-stone-300 mb-2">Quantidade <span className="text-destructive">*</span></Label>
                                <Input 
                                    type="number" 
                                    className="h-10 text-sm font-bold border-emerald-200 dark:border-emerald-900 bg-background dark:bg-stone-900 focus-visible:border-emerald-400 transition-all"
                                    value={stagingItem.quantity}
                                    onChange={e => setStagingItem(prev => ({ ...prev, quantity: parseInt(e.target.value) || 0 }))}
                                />
                            </div>
                        </div>
                        
                        <div className="mt-4 flex flex-col md:flex-row items-stretch gap-4">
                            <div className="flex-1 flex flex-wrap justify-between items-center bg-stone-50 dark:bg-stone-900/50 border border-stone-100 dark:border-stone-800 rounded-xl px-4 py-2 text-[11px] text-stone-600 dark:text-stone-400 gap-y-2 shadow-sm">
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-1.5">
                                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                        <span>Vol. Total: <strong className="text-emerald-700 dark:text-emerald-400">{((stagingItem.width || 0) / 100 * (stagingItem.thickness || 0) / 100 * (stagingItem.length || 0) / 100 * (stagingItem.quantity || 0)).toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} m³</strong></span>
                                    </div>
                                    <div className="w-[1px] h-3 bg-stone-200 dark:bg-stone-700" />
                                    <div className="flex items-center gap-1.5">
                                        <span>Lineares: <strong className="text-stone-800 dark:text-stone-200">{((stagingItem.length || 0) / 100 * (stagingItem.quantity || 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m</strong></span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 ml-auto">
                                    <div className="flex items-center gap-1.5">
                                        <span>Unit.: <strong className="text-stone-700 dark:text-stone-300">{(((stagingItem.width || 0) / 100 * (stagingItem.thickness || 0) / 100 * (stagingItem.length || 0) / 100) * (pricePerCubicMeter || 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong></span>
                                    </div>
                                    <div className="w-[1px] h-3 bg-stone-200 dark:bg-stone-700" />
                                    <div className="flex items-center gap-1.5 bg-green-50 dark:bg-green-900/20 px-2 py-0.5 rounded border border-green-100 dark:border-green-900/30">
                                        <span>Total: <strong className="text-green-700 dark:text-green-400">{(((stagingItem.width || 0) / 100 * (stagingItem.thickness || 0) / 100 * (stagingItem.length || 0) / 100 * (stagingItem.quantity || 0)) * (pricePerCubicMeter || 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</strong></span>
                                    </div>
                                </div>
                            </div>

                            <Button 
                                type="button"
                                className="self-stretch h-auto min-h-[44px] w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg px-6 rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] shrink-0" 
                                onClick={handleAddToDistribution}
                            >
                                <Plus className="h-4 w-4 mr-1.5" /> Adicionar à Distribuição
                            </Button>
                        </div>
                    </Card>
                )}
            </div>

            {/* PIECES LIST */}
            <div className="space-y-3">
                {pieces.length === 0 && !selectedProduct && (
                    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground/40 gap-3 border-2 border-dashed rounded-xl border-muted">
                        <Plus className="h-10 w-10 opacity-20" />
                        <p className="text-[11px] font-bold uppercase tracking-widest text-center px-8">Inicie a distribuição selecionando um produto.</p>
                    </div>
                )}
                
                {pieces.map((piece, index) => {
                    const volume = (piece.width / 100) * (piece.thickness / 100) * (piece.length / 100) * piece.quantity;
                    const totalValue = volume * (pricePerCubicMeter || 0);

                    return (
                        <div key={index} className="group flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl border border-border/40 hover:border-emerald-500/30 bg-card hover:shadow-md transition-all text-xs gap-3 sm:gap-4">
                            <div className="flex items-center gap-3 w-full sm:w-[30%]">
                                <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0 border">
                                    {index + 1}
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <span className="font-bold text-foreground truncate">{piece.product_name}</span>
                                    <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground flex-wrap">
                                        <span className="font-mono text-primary/70 font-semibold">{piece.sku || 'S-SKU'}</span>
                                        <span className="opacity-50">•</span>
                                        <span className="uppercase tracking-tight px-1 bg-muted/50 rounded">{piece.processing_type?.replace('_', ' ')}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-4 text-[11px] grow justify-start sm:justify-center">
                                <div className="flex flex-col items-start sm:items-center px-0 sm:px-6 border-l-0 sm:border-l sm:border-r border-border/50 min-w-[120px]">
                                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tight mb-0.5">Dimensões ({unitMode})</span>
                                    <span className="font-bold font-mono text-foreground">
                                        {getDisplayValue(piece.thickness)} x {getDisplayValue(piece.width)} x {getDisplayValue(piece.length)}
                                    </span>
                                </div>
                                <div className="flex flex-col items-start sm:items-center">
                                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tight mb-0.5">Qtd</span>
                                    <span className="font-bold text-foreground bg-muted/50 px-2 rounded">{piece.quantity}</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/20">
                                <div className="flex flex-col items-start sm:items-end gap-0.5 mr-2">
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[9px] text-muted-foreground font-bold uppercase">Vol:</span>
                                        <span className="font-bold tabular-nums text-foreground text-[10px]">{volume.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} m³</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[9px] text-muted-foreground font-bold uppercase">Total:</span>
                                        <span className="font-bold tabular-nums text-emerald-600 text-[10px]">{totalValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-1 pl-2 border-l border-border/50">
                                    <Button 
                                        type="button"
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-8 w-8 text-primary/70 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                                        onClick={() => handleEditPiece(index)}
                                    >
                                        <Edit className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button 
                                        type="button"
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-8 w-8 text-destructive/40 hover:text-destructive hover:bg-destructive/5 rounded-lg transition-colors"
                                        onClick={() => removePiece(index)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    </MasterDetailPanel>
  );
}
