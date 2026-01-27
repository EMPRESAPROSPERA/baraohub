import { useState, useMemo } from "react";
import { Card } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/core/ui/library/collapsible";
import { Package, DollarSign, TrendingDown, AlertTriangle, BarChart3, ChevronsUpDown } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/core/ui/library/table";
import { EssenceDetailsSheet } from "./EssenceDetailsSheet";

import { useSidebar } from "@/core/ui/library/sidebar";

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
  products: any[];
  onEditProduct: (product: any) => void;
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
  products = [],
  onEditProduct
}: StockDashboardProps) {
  const { open: isSidebarOpen } = useSidebar();
  const [selectedEssenceId, setSelectedEssenceId] = useState<string | null>(null);

  const selectedEssenceData = useMemo(() => {
    if (!selectedEssenceId) return null;
    const essence = cubicMeterData.find(e => e.id === selectedEssenceId);
    if (!essence) return null;
    
    // Filter products for this essence
    const essenceProducts = products.filter(p => p.madeira_id === selectedEssenceId);
    
    return {
      ...essence,
      products: essenceProducts
    };
  }, [selectedEssenceId, cubicMeterData, products]);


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

        {/* Seção de Metros Cúbicos por Essência - TABELA */}
        {showEssenceDashboard && (
          <div className="mt-8 pt-6 border-t border-border/50">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                 <h3 className="text-lg font-bold text-foreground tracking-tight">Estoque por Essência</h3>
                 <p className="text-sm text-muted-foreground">Visão consolidada por tipo de madeira</p>
              </div>
            </div>

            {cubicMeterData.length === 0 ? (
              <div className="text-center py-12 bg-muted/20 rounded-xl border border-dashed border-border/60">
                <Package className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-20" />
                <p className="text-sm text-muted-foreground font-medium">Nenhuma essência cadastrada</p>
              </div>
            ) : (
                <div className="border border-border/40 rounded-lg overflow-hidden bg-background">
                    <Table>
                        <TableHeader className="bg-background/95 backdrop-blur-sm sticky top-0 z-10">
                            <TableRow className="hover:bg-transparent border-b border-border/40">
                                <TableHead className="w-[300px] font-bold text-[10px] uppercase tracking-wider text-muted-foreground h-10">Essência</TableHead>
                                <TableHead className="font-bold text-[10px] uppercase tracking-wider text-muted-foreground h-10">Nome Científico</TableHead>
                                <TableHead className="text-center font-bold text-[10px] uppercase tracking-wider text-muted-foreground h-10">Total Peças</TableHead>
                                <TableHead className="text-right font-bold text-[10px] uppercase tracking-wider text-muted-foreground h-10 pr-6">Volume Total (m³)</TableHead>
                                <TableHead className="w-[100px] text-center font-bold text-[10px] uppercase tracking-wider text-muted-foreground h-10 sticky right-0 bg-background z-20 shadow-[-12px_0_12px_-4px_rgba(0,0,0,0.05)]">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {cubicMeterData.map((item) => (
                                <TableRow 
                                    key={item.id}
                                    className="group hover:bg-muted/30 odd:bg-muted/5 transition-colors border-b last:border-0 cursor-pointer"
                                    onClick={() => setSelectedEssenceId(item.id)}
                                >
                                    <TableCell className="font-medium">
                                        {item.essence}
                                    </TableCell>
                                    <TableCell className="text-muted-foreground italic text-xs">
                                        {item.scientificName || '-'}
                                    </TableCell>
                                    <TableCell className="text-center">
                                       <Badge variant="secondary" className="font-mono text-[10px]">
                                         {item.totalPieces} un
                                       </Badge>
                                    </TableCell>
                                    <TableCell className="text-right pr-6">
                                        <div className="flex items-baseline justify-end gap-1">
                                            <span className="font-bold text-foreground">{item.totalCubicMeters.toFixed(3)}</span>
                                            <span className="text-xs text-muted-foreground">m³</span>
                                        </div>
                                    </TableCell>
                                     <TableCell className="text-center sticky right-0 bg-background group-hover:bg-muted/30 transition-colors z-20 shadow-[-12px_0_12px_-4px_rgba(0,0,0,0.05)] border-l border-border/40 p-2">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 w-8 p-0 rounded-full hover:bg-primary/10 hover:text-primary transition-colors"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedEssenceId(item.id);
                                            }}
                                        >
                                            <BarChart3 className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
