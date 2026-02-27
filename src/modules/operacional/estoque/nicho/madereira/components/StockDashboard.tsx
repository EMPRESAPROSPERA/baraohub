
import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { AlertTriangle, BarChart3, ChevronsUpDown, DollarSign, Package, TrendingDown } from "lucide-react";
import { StockHierarchyList } from "./StockHierarchyList";
import { stockRepository } from "@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository";
import { formatCurrency } from "@/core/utils/formatters";

interface StockDashboardProps {
  companyId: string;
}

export function StockDashboard({ companyId }: StockDashboardProps) {
  
  // -- Data Fetching --
  const { data: stats, isLoading } = useQuery({
      queryKey: ['stock-dashboard-stats', companyId],
      queryFn: () => stockRepository.getDashboardStats(companyId),
      enabled: !!companyId,
      staleTime: 1000 * 60 * 5 // 5 minutes
  });

  // Placeholder for Essence Data (Future Implementation)
  const showEssenceDashboard = false;
  const cubicMeterData: unknown[] = [];

  const totalProducts = stats?.totalProducts || 0;
  const totalCostValue = stats?.totalCost || 0;
  const totalSellValue = stats?.totalSell || 0;
  const criticalProductsCount = stats?.criticalProducts || 0;
  
  // Placeholder for current week movements (needs repo method)
  const movementsCount = 0; 
  const productsCount = totalProducts; // Simplified for now

  return (
    <div className="space-y-4 w-full animate-in fade-in duration-500">
      {/* KPIs Summary - Design Unificado e Responsivo */}
      <Card className="p-3 md:p-4 mp-glass-card border-none shadow-xl overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5 pointer-events-none" />
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 relative z-10">
          <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 rounded-xl bg-background/40 backdrop-blur-sm border border-border/40 mp-hover-lift transition-all duration-300">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/20 text-primary flex-shrink-0 shadow-[0_0_15px_rgba(164,140,240,0.2)]">
              <Package className="h-4 w-4 md:h-5 md:w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] md:text-xs font-bold text-muted-foreground mb-0.5 truncate uppercase tracking-tight">Total Produtos</p>
              <p className="text-base md:text-lg font-black text-foreground tracking-tighter">
                {isLoading ? '...' : totalProducts}
              </p>
              <p className="text-[9px] md:text-[10px] text-muted-foreground/70 mt-0.5 truncate font-medium">
                {isLoading ? 'Carregando...' : `Exibindo ${productsCount} de ${totalProducts}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 rounded-xl bg-background/40 backdrop-blur-sm border border-border/40 mp-hover-lift transition-all duration-300">
            <div className="p-1.5 md:p-2 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex-shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
              <DollarSign className="h-4 w-4 md:h-5 md:w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] md:text-xs font-bold text-muted-foreground mb-0.5 truncate uppercase tracking-tight">Valor Estoque (Custo)</p>
              <p className="text-base md:text-lg font-black text-foreground tracking-tighter">
                {formatCurrency(totalCostValue)}
              </p>
              <p className="text-[9px] md:text-[10px] text-muted-foreground/70 mt-0.5 truncate font-medium">
                Custo total do estoque
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 rounded-xl bg-background/40 backdrop-blur-sm border border-border/40 mp-hover-lift transition-all duration-300">
            <div className="p-1.5 md:p-2 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex-shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              <TrendingDown className="h-4 w-4 md:h-5 md:w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] md:text-xs font-bold text-muted-foreground mb-0.5 truncate uppercase tracking-tight">Valor Estoque (Venda)</p>
              <p className="text-base md:text-lg font-black text-foreground tracking-tighter">
                {formatCurrency(totalSellValue)}
              </p>
              <p className="text-[9px] md:text-[10px] text-muted-foreground/70 mt-0.5 truncate font-medium">
                Valor de venda do estoque
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 rounded-xl bg-red-500/5 backdrop-blur-sm border border-red-500/20 mp-hover-lift transition-all duration-300 group/critical">
            <div className="p-1.5 md:p-2 rounded-lg bg-red-500/20 text-red-600 dark:text-red-400 flex-shrink-0 shadow-[0_0_15px_rgba(239,68,68,0.2)] group-hover/critical:scale-110 transition-transform">
              <AlertTriangle className="h-4 w-4 md:h-5 md:w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] md:text-xs font-bold text-muted-foreground mb-0.5 truncate uppercase tracking-tight">Estoque Crítico</p>
              <p className="text-base md:text-lg font-black text-red-600 dark:text-red-400 tracking-tighter">
                {criticalProductsCount}
              </p>
              <p className="text-[9px] md:text-[10px] text-red-600/70 mt-0.5 truncate font-bold">
                Ação Necessária
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 rounded-xl bg-background/40 backdrop-blur-sm border border-border/40 mp-hover-lift transition-all duration-300">
            <div className="p-1.5 md:p-2 rounded-lg bg-primary/20 text-primary flex-shrink-0 shadow-[0_0_15px_rgba(164,140,240,0.2)]">
              <BarChart3 className="h-4 w-4 md:h-5 md:w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] md:text-xs font-bold text-muted-foreground mb-0.5 truncate uppercase tracking-tight">Movimentações</p>
              <p className="text-base md:text-lg font-black text-foreground tracking-tighter">
                {movementsCount}
              </p>
              <p className="text-[9px] md:text-[10px] text-muted-foreground/70 mt-0.5 truncate font-medium">
                Esta semana (Simulado)
              </p>
            </div>
          </div>
        </div>

        {/* CUBIC METER & ESSENCE SECTION */}
        {showEssenceDashboard && (
          <div className="mt-4 pt-4 border-t border-border/50">
             {/* ... existing logic for essence ... */}
             <div className="text-sm text-muted-foreground">Funcionalidade em migração...</div>
          </div>
        )}
      </Card>

      {/* Hierarchical Stock List */}
      <Card className="p-4 mp-glass-card border-none shadow-xl w-full">
          <div className="mb-4">
              <h3 className="text-lg font-bold text-foreground tracking-tight">Detalhamento de Estoque por Bitola</h3>
              <p className="text-sm text-muted-foreground">Visão hierárquica de produtos e comprimentos disponíveis</p>
          </div>
          <StockHierarchyList companyId={companyId} />
      </Card>
    </div>
  );
}
