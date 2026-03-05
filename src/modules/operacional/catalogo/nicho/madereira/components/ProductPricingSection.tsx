import { useEffect, useState } from "react";
import { Label } from "@/core/ui/library/label";
import { Input } from "@/core/ui/library/input";
import { cn } from "@/core/ui/utils";
import { Box as BoxIcon, Calculator, DollarSign } from "lucide-react";

interface ProductPricingSectionProps {
  // Dimensions
  width: number; // cm
  thickness: number; // cm
  length: number; // meters
  
  // Pricing
  costPrice: number;
  sellPrice: number;
  
  // Mode/State
  unitOfMeasure: string;
  
  // Callbacks
  onPriceChange: (field: 'costPrice' | 'sellPrice', value: number) => void;
  onMarginChange?: (margin: number) => void;
}

export function ProductPricingSection({
  width,
  thickness,
  length,
  costPrice,
  sellPrice,
  unitOfMeasure,
  onPriceChange,
}: ProductPricingSectionProps) {
  // Local state for "Per m3" calculation view
  // We don't necessarily store this, but we show it for reference/calculation
  
  const [costPerM3, setCostPerM3] = useState(0);
  const [sellPerM3, setSellPerM3] = useState(0);
  
  // Volume in m3 for ONE unit
  // Width/Thickness are usually in CM. Length in METERS.
  // Volume = (W/100) * (T/100) * L
  const volumeM3 = (width / 100) * (thickness / 100) * length;
  
  // Effect: Update per-m3 values when unit prices or dimensions change
  useEffect(() => {
    if (volumeM3 > 0) {
      setCostPerM3(costPrice / volumeM3);
      setSellPerM3(sellPrice / volumeM3);
    } else {
      setCostPerM3(0);
      setSellPerM3(0);
    }
  }, [costPrice, sellPrice, volumeM3]);

  // Handlers for "Per m3" inputs - allows reverse calculation
  const handleCostM3Change = (val: number) => {
    setCostPerM3(val);
    if (volumeM3 > 0) {
      onPriceChange('costPrice', Number((val * volumeM3).toFixed(2)));
    }
  };

  const handleSellM3Change = (val: number) => {
    setSellPerM3(val);
    if (volumeM3 > 0) {
      onPriceChange('sellPrice', Number((val * volumeM3).toFixed(2)));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border/50">
         <div className="h-6 w-0.5 bg-green-500/40 rounded-full"></div>
         <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground/80">Precificação Estruturada</h3>
      </div>

      {/* Info Card similar to StockDistribution logic */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-3 bg-muted/20 border border-border/40 rounded-lg">
         <div className="flex items-center gap-3">
             <div className="h-8 w-8 rounded-lg bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400">
                 <BoxIcon className="h-4 w-4" />
             </div>
             <div className="flex flex-col">
                 <span className="text-[10px] font-bold uppercase text-muted-foreground">Volume Unitário</span>
                 <span className="text-sm font-bold font-mono text-foreground">
                   {volumeM3.toFixed(4)} <span className="text-xs text-muted-foreground">m³</span>
                 </span>
             </div>
         </div>
         
         <div className="h-8 w-px bg-border/50 hidden sm:block"></div>

         <div className="flex items-center gap-3">
             <div className="h-8 w-8 rounded-lg bg-green-100 dark:bg-green-900/20 flex items-center justify-center text-green-600 dark:text-green-400">
                 <DollarSign className="h-4 w-4" />
             </div>
             <div className="flex flex-col">
                 <span className="text-[10px] font-bold uppercase text-muted-foreground">Margem Atual</span>
                 <span className={cn(
                    "text-sm font-bold font-mono",
                    sellPrice > costPrice ? "text-green-600" : "text-destructive"
                 )}>
                   {costPrice > 0 ? (((sellPrice - costPrice) / costPrice) * 100).toFixed(1) : "0.0"}%
                 </span>
             </div>
         </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cost Column */}
          <div className="space-y-3">
              <Label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                 Custo
                 <span className="text-[9px] font-normal lowercase bg-muted px-1.5 rounded text-foreground/70">Entrada</span>
              </Label>
              
              <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Custo Unitário (R$)</Label>
                      <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">R$</span>
                          <Input 
                              type="number"
                              step="0.01"
                              className="h-8 pl-7 text-xs font-bold"
                              value={costPrice || ''}
                              onChange={e => onPriceChange('costPrice', parseFloat(e.target.value) || 0)}
                          />
                      </div>
                  </div>
                  <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground flex items-center gap-1">
                         <Calculator className="h-3 w-3" />
                         Por m³ (Ref)
                      </Label>
                      <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">R$</span>
                          <Input 
                              type="number"
                              step="0.01"
                              className="h-8 pl-7 text-xs font-mono bg-muted/30"
                              value={costPerM3.toFixed(2)}
                              onChange={e => handleCostM3Change(parseFloat(e.target.value) || 0)}
                              placeholder="Auto"
                          />
                      </div>
                  </div>
              </div>
          </div>

          {/* Sell Column */}
          <div className="space-y-3">
              <Label className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                 Venda
                 <span className="text-[9px] font-normal lowercase bg-emerald-50 dark:bg-emerald-900/20 px-1.5 rounded text-emerald-700 dark:text-emerald-300">Saída</span>
              </Label>
              
              <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground">Venda Unitário (R$)</Label>
                      <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-emerald-600 font-bold">R$</span>
                          <Input 
                              type="number"
                              step="0.01"
                              className="h-8 pl-7 text-xs font-bold text-emerald-700 dark:text-emerald-400 border-emerald-200 focus-visible:border-emerald-500"
                              value={sellPrice || ''}
                              onChange={e => onPriceChange('sellPrice', parseFloat(e.target.value) || 0)}
                          />
                      </div>
                  </div>
                  <div className="space-y-1">
                      <Label className="text-[10px] text-muted-foreground flex items-center gap-1">
                         <Calculator className="h-3 w-3" />
                         Por m³ (Ref)
                      </Label>
                      <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">R$</span>
                          <Input 
                              type="number"
                              step="0.01"
                              className="h-8 pl-7 text-xs font-mono bg-muted/30"
                              value={sellPerM3.toFixed(2)}
                              onChange={e => handleSellM3Change(parseFloat(e.target.value) || 0)}
                              placeholder="Auto"
                          />
                      </div>
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
}
