
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { Package, DollarSign, TrendingDown, AlertTriangle, BarChart3, ChevronsUpDown } from "lucide-react";

interface StockDashboardProps {
  isSidebarOpen: boolean;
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
}

export function StockDashboard({
  isSidebarOpen,
  isLoading,
  totalProducts,
  productsCount,
  totalCostValue,
  totalSellValue,
  criticalProductsCount,
  movementsCount,
  showEssenceDashboard,
  cubicMeterData,
  formatCurrency
}: StockDashboardProps) {

  return (
    <div className="space-y-4">
      {/* KPIs Summary - Design Unificado e Responsivo */}
      <Card className={`${isSidebarOpen ? 'p-3 md:p-4' : 'p-4'} bg-gradient-to-br from-background to-muted/20 border-2`}>
        <div className={`grid gap-3 ${
          isSidebarOpen 
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5' 
            : 'grid-cols-1 md:grid-cols-5'
        }`}>
          <div className={`flex items-center ${isSidebarOpen ? 'gap-2 md:gap-3 p-2 md:p-3' : 'gap-3 p-3'} rounded-lg bg-background/50 border border-border/50 hover:bg-background/80 transition-colors`}>
            <div className={`${isSidebarOpen ? 'p-1.5 md:p-2' : 'p-2'} rounded-lg bg-primary/10 text-primary flex-shrink-0`}>
              <Package className={isSidebarOpen ? 'h-4 w-4 md:h-5 md:w-5' : 'h-5 w-5'} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`${isSidebarOpen ? 'text-[10px] md:text-xs' : 'text-xs'} font-medium text-muted-foreground mb-0.5 truncate`}>Total Produtos</p>
              <p className={`${isSidebarOpen ? 'text-base md:text-lg' : 'text-lg'} font-bold text-foreground`}>
                {isLoading ? '...' : totalProducts}
              </p>
              <p className={`${isSidebarOpen ? 'text-[9px] md:text-[10px]' : 'text-[10px]'} text-muted-foreground mt-0.5 truncate`}>
                {isLoading ? 'Carregando...' : `Exibindo ${productsCount} de ${totalProducts}`}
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
                {criticalProductsCount}
              </p>
              <p className={`${isSidebarOpen ? 'text-[9px] md:text-[10px]' : 'text-[10px]'} text-muted-foreground mt-0.5 truncate`}>
                Produtos abaixo do mínimo
              </p>
            </div>
          </div>

          <div className={`flex items-center ${isSidebarOpen ? 'gap-2 md:gap-3 p-2 md:p-3' : 'gap-3 p-3'} rounded-lg bg-background/50 border border-border/50 hover:bg-background/80 transition-colors`}>
            <div className={`${isSidebarOpen ? 'p-1.5 md:p-2' : 'p-2'} rounded-lg bg-primary/10 text-primary flex-shrink-0`}>
              <BarChart3 className={isSidebarOpen ? 'h-4 w-4 md:h-5 md:w-5' : 'h-5 w-5'} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`${isSidebarOpen ? 'text-[10px] md:text-xs' : 'text-xs'} font-medium text-muted-foreground mb-0.5 truncate`}>Movimentações</p>
              <p className={`${isSidebarOpen ? 'text-base md:text-lg' : 'text-lg'} font-bold text-foreground`}>
                {movementsCount}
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
    </div>
  );
}
