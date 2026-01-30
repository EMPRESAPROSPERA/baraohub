
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { Package, DollarSign, TrendingDown, AlertTriangle, BarChart3, ChevronsUpDown } from "lucide-react";
import { StockHierarchyList } from "./StockHierarchyList";

interface StockDashboardProps {
  isLoading: boolean;
  totalProducts: number;
  productsCount: number;
  totalCostValue: number;
  totalSellValue: number;
  criticalProductsCount: number;
  movementsCount: number;
  showEssenceDashboard: boolean;
  cubicMeterData: any[];
  formatCurrency: (value: number) => string;
  companyId: string; // Added companyId
}

export function StockDashboard({
  isLoading,
  totalProducts,
  productsCount,
  totalCostValue,
  totalSellValue,
  criticalProductsCount,
  movementsCount,
  showEssenceDashboard,
  cubicMeterData,
  formatCurrency,
  companyId
}: StockDashboardProps) {

  return (
    <div className="space-y-4 w-full">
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
