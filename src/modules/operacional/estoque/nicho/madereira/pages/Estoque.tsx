import { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { 
  Plus, Boxes, LayoutDashboard, ClipboardList, TreePine, X, Package, BookOpen
} from "lucide-react";

import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import { 
  ModuleContainer, 
  ModuleHeader, 
  ModuleTabList, 
  ModuleTabTrigger, 
  ModuleSecondaryHeader, 
  ModuleSecondaryTabTrigger
} from "@/core/ui/Layout/module-ui";

import { StockDashboard } from "../components/StockDashboard";
import { StockEntryPage } from "../components/StockEntryPage";
import { StockExitPage } from "../components/StockExitPage";
import { StockMovementsPage } from "../components/StockMovementsPage";
import { WoodStockByLengthTable } from "../components/WoodStockByLengthTable";
import { DofLotesPage } from "../components/dof/DofLotesPage";
import { CreateDofLoteDialogRefactored } from "../components/dof/CreateDofLoteDialogRefactored";
import { stockRepository } from "../repositories/StockRepository";

import { Button } from "@/core/ui/library/button";
import { Tabs, TabsContent } from "@/core/ui/library/tabs";

const Estoque = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: companyData } = useCompanyScope();
  
  const [currentMainTab, setCurrentMainTab] = useState('estoque');
  const [currentStockTab, setCurrentStockTab] = useState('dof');
  const [isEntryFormOpen, setIsEntryFormOpen] = useState(false);
  const [isExitFormOpen, setIsExitFormOpen] = useState(false);
  const [dofDialogOpen, setDofDialogOpen] = useState(false);

  const effectiveCompanyId = companyData.companyId;

  // Sync Tab with URL Path
  useEffect(() => {
    const path = location.pathname;
    if (path.includes('/dashboard')) setCurrentMainTab('dashboard');
    else if (path.includes('/inventario')) setCurrentMainTab('inventario');
    else setCurrentMainTab('estoque');

    if (path.includes('/dof')) setCurrentStockTab('dof');
    else if (path.includes('/entrada')) setCurrentStockTab('entrada');
    else if (path.includes('/saida')) setCurrentStockTab('saida');
    else if (path.includes('/movimentacoes')) setCurrentStockTab('movimentacoes');
  }, [location.pathname]);

  // Dashboard Stats
  const { data: dashboardStats, isLoading } = useQuery({
    queryKey: ['stock-dashboard-stats', effectiveCompanyId],
    queryFn: async () => {
        if (!effectiveCompanyId) return null;
        return await stockRepository.getDashboardStats(effectiveCompanyId);
    },
    enabled: !!effectiveCompanyId
  });

  return (
    <ModularLayout>
      <ModuleContainer>
        <Tabs value={currentMainTab} className="flex flex-col flex-1 min-h-0 w-full">
          <ModuleHeader
            title="Gestão de Produtos"
            subtitle="Catálogo, Estoque e Movimentações"
            icon={Package}
            backLink="/home"
          >
            <ModuleTabList>
              <ModuleTabTrigger value="catalogo" onClick={() => navigate('/produtos/catalogo')} icon={BookOpen}>
                Catálogo
              </ModuleTabTrigger>
              <ModuleTabTrigger value="dashboard" onClick={() => navigate('/produtos/estoque/dashboard')} icon={LayoutDashboard}>
                Estoque
              </ModuleTabTrigger>
              <ModuleTabTrigger value="estoque" onClick={() => navigate('/produtos/estoque/dof')} icon={Boxes}>
                Movimentações
              </ModuleTabTrigger>
              <ModuleTabTrigger value="inventario" onClick={() => navigate('/produtos/estoque/inventario')} icon={ClipboardList}>
                Inventário
              </ModuleTabTrigger>
            </ModuleTabList>
          </ModuleHeader>

          <TabsContent value="dashboard" className="flex-1 space-y-4 data-[state=inactive]:hidden mt-0 overflow-y-auto">
            <StockDashboard
              isLoading={isLoading}
              totalProducts={dashboardStats?.totalProducts || 0}
              productsCount={dashboardStats?.totalProducts || 0}
              totalCostValue={dashboardStats?.totalCost || 0}
              totalSellValue={dashboardStats?.totalSell || 0}
              criticalProductsCount={dashboardStats?.criticalProducts || 0}
              movementsCount={0}
              showEssenceDashboard={true}
              cubicMeterData={[]} // Simplified for now
              formatCurrency={(v) => `R$ ${v.toFixed(2)}`}
            />
          </TabsContent>

          <TabsContent value="estoque" className="flex-1 min-h-0 flex flex-col mt-0 p-0">
            <Tabs value={currentStockTab} className="flex flex-col h-full w-full">
              <ModuleSecondaryHeader
                action={
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setDofDialogOpen(true)}
                      className="h-8 px-4 font-bold text-[11px] uppercase bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Novo DOF
                    </Button>
                    <Button
                      onClick={() => setIsEntryFormOpen(true)}
                      className="h-8 px-4 font-bold text-[11px] uppercase bg-green-600 hover:bg-green-700 text-white"
                    >
                      Entrada
                    </Button>
                  </div>
                }
              >
                <ModuleSecondaryTabTrigger value="dof" onClick={() => navigate('/produtos/estoque/dof')}>DOF / Lotes</ModuleSecondaryTabTrigger>
                <ModuleSecondaryTabTrigger value="entrada" onClick={() => navigate('/produtos/estoque/entrada')}>Entrada</ModuleSecondaryTabTrigger>
                <ModuleSecondaryTabTrigger value="saida" onClick={() => navigate('/produtos/estoque/saida')}>Saída</ModuleSecondaryTabTrigger>
                <ModuleSecondaryTabTrigger value="movimentacoes" onClick={() => navigate('/produtos/estoque/movimentacoes')}>Histórico</ModuleSecondaryTabTrigger>
              </ModuleSecondaryHeader>

              <TabsContent value="dof" className="flex-1 overflow-y-auto mt-0">
                 <DofLotesPage onOpenDofDialog={() => setDofDialogOpen(true)} />
              </TabsContent>
              
              <TabsContent value="entrada" className="flex-1 overflow-y-auto mt-0">
                  <StockEntryPage 
                    companyId={effectiveCompanyId || ''} 
                    isFormOpen={isEntryFormOpen} 
                    onFormOpenChange={setIsEntryFormOpen} 
                  />
              </TabsContent>

              <TabsContent value="saida" className="flex-1 overflow-y-auto mt-0">
                  <StockExitPage 
                    companyId={effectiveCompanyId || ''} 
                    isFormOpen={isExitFormOpen} 
                    onFormOpenChange={setIsExitFormOpen} 
                  />
              </TabsContent>

              <TabsContent value="movimentacoes" className="flex-1 overflow-y-auto mt-0">
                  <StockMovementsPage companyId={effectiveCompanyId || ''} />
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="inventario" className="flex-1 overflow-y-auto">
             <div className="flex flex-col items-center justify-center h-full p-8 text-center text-muted-foreground">
                <ClipboardList className="h-12 w-12 mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-foreground">Inventário</h3>
                <p>O sistema de inventário está sendo otimizado para o novo formato modular.</p>
             </div>
          </TabsContent>
        </Tabs>

        <CreateDofLoteDialogRefactored 
          open={dofDialogOpen} 
          onOpenChange={setDofDialogOpen}
          companyId={effectiveCompanyId || ''}
        />
      </ModuleContainer>
    </ModularLayout>
  );
};

export default Estoque;
