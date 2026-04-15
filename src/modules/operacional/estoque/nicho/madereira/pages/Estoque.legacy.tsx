import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { 
  BookOpen, Boxes, ClipboardList, LayoutDashboard, Package, Plus, TreePine, X
} from "lucide-react";

import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { ModularLayout } from "@/core/ui/Layout/ModularLayout";
import { 
  ModuleContainer, 
  ModuleHeader, 
  ModuleSecondaryHeader, 
  ModuleSecondaryTabTrigger, 
  ModuleTabList, 
  ModuleTabTrigger,
  ModuleTableProvider,
  ModuleTabsContent
} from "@/core/ui/Layout/module-ui";

import { StockDashboard } from "../components/StockDashboard";
import { StockEntryPage } from "../components/StockEntryPage";
import { StockExitPage } from "../components/StockExitPage";
import { StockMovementsPage } from "../components/StockMovementsPage";
import { InventoryPage } from "../components/InventoryPage";

import { DofLotesPage } from "../components/dof/DofLotesPage";
import { CreateDofLoteDialogRefactored } from "../components/dof/CreateDofLoteDialogRefactored";
import { CreateStockEntryDialog } from "../components/CreateStockEntryDialog";
import { CreateStockExitDialog } from "../components/CreateStockExitDialog";
import { useStock } from "../hooks/useStock";
import { useRealtimeSync } from "@/core/hooks/useRealtimeSync";

import { Button } from "@/core/ui/library/button";
import { Tabs, TabsContent } from "@/core/ui/library/tabs";

const Estoque = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: companyData } = useCompanyScope();
  const effectiveCompanyId = companyData?.companyId;

  // Habilitar sincronização em tempo real para movimentações
  useRealtimeSync({
    schema: 'mod_stock',
    table: 'stock_movements',
    queryKey: ['stock-movements'],
    enabled: !!effectiveCompanyId
  });

  const { useStats } = useStock(effectiveCompanyId);
  const { data: dashboardStats, isLoading } = useStats();
  
  const [currentMainTab, setCurrentMainTab] = useState('estoque');
  const [currentStockTab, setCurrentStockTab] = useState('dof');
  const [isEntryFormOpen, setIsEntryFormOpen] = useState(false);
  const [isExitFormOpen, setIsExitFormOpen] = useState(false);
  const [dofDialogOpen, setDofDialogOpen] = useState(false);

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

  return (
    <ModuleTableProvider>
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

          <TabsContent value="dashboard" className="flex-1 space-y-4 data-[state=inactive]:hidden mt-0 overflow-y-auto w-full">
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
              companyId={effectiveCompanyId || ''}
            />
          </TabsContent>

          <TabsContent value="estoque" className="flex-1 min-h-0 flex flex-col mt-0 p-0 w-full data-[state=inactive]:hidden">
            <Tabs value={currentStockTab} className="flex flex-col h-full w-full">
              <ModuleSecondaryHeader
                action={
                  <div className="flex gap-2">
                    {currentStockTab === 'dof' && (
                      <Button
                        onClick={() => setDofDialogOpen(true)}
                        className="h-8 px-4 font-bold text-[11px] uppercase bg-primary hover:bg-primary/90 text-white gap-2"
                      >
                        <Plus className="h-3 w-3" /> Novo DOF
                      </Button>
                    )}
                    {currentStockTab === 'entrada' && (
                      <Button
                        onClick={() => setIsEntryFormOpen(true)}
                        className="h-8 px-4 font-bold text-[11px] uppercase bg-green-600 hover:bg-green-700 text-white gap-2"
                      >
                        <Plus className="h-3 w-3" /> Nova Entrada
                      </Button>
                    )}
                    {currentStockTab === 'saida' && (
                      <Button
                        onClick={() => setIsExitFormOpen(true)}
                        className="h-8 px-4 font-bold text-[11px] uppercase bg-red-600 hover:bg-red-700 text-white gap-2"
                      >
                        <Plus className="h-3 w-3" /> Nova Saída
                      </Button>
                    )}
                  </div>
                }
              >
                <ModuleSecondaryTabTrigger value="dof" onClick={() => navigate('/produtos/estoque/dof')}>DOF / Lotes</ModuleSecondaryTabTrigger>
                <ModuleSecondaryTabTrigger value="entrada" onClick={() => navigate('/produtos/estoque/entrada')}>Entrada</ModuleSecondaryTabTrigger>
                <ModuleSecondaryTabTrigger value="saida" onClick={() => navigate('/produtos/estoque/saida')}>Saída</ModuleSecondaryTabTrigger>
                <ModuleSecondaryTabTrigger value="movimentacoes" onClick={() => navigate('/produtos/estoque/movimentacoes')}>Histórico</ModuleSecondaryTabTrigger>
              </ModuleSecondaryHeader>

              <ModuleTabsContent value="dof">
                 <DofLotesPage onOpenDofDialog={() => setDofDialogOpen(true)} />
              </ModuleTabsContent>
              
              <ModuleTabsContent value="entrada">
                  <StockEntryPage 
                    companyId={effectiveCompanyId || ''} 
                  />
              </ModuleTabsContent>

              <ModuleTabsContent value="saida">
                  <StockExitPage 
                    companyId={effectiveCompanyId || ''} 
                  />
              </ModuleTabsContent>

              <ModuleTabsContent value="movimentacoes">
                  <StockMovementsPage companyId={effectiveCompanyId || ''} />
              </ModuleTabsContent>
            </Tabs>
          </TabsContent>

            <TabsContent value="inventario" className="flex-1 overflow-y-auto data-[state=inactive]:hidden">
              <InventoryPage companyId={effectiveCompanyId || ''} />
            </TabsContent>
        </Tabs>

        <CreateDofLoteDialogRefactored 
          open={dofDialogOpen} 
          onOpenChange={setDofDialogOpen}
          companyId={effectiveCompanyId || ''}
        />

        <CreateStockEntryDialog
          open={isEntryFormOpen}
          onOpenChange={setIsEntryFormOpen}
          companyId={effectiveCompanyId || ''}
        />

        <CreateStockExitDialog
          open={isExitFormOpen}
          onOpenChange={setIsExitFormOpen}
          companyId={effectiveCompanyId || ''}
        />
      </ModuleContainer>
      </ModularLayout>
    </ModuleTableProvider>
  );
};

export default Estoque;
