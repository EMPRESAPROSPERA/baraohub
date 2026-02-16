
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ModuleRegistry } from "@/core/registry/ModuleRegistry";
import { ModuleConfig } from "@/core/registry/ModuleConfig";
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
  ModuleSecondaryTabTrigger,
  ModuleTabsContent,
  ModuleTableProvider
} from "@/core/ui/Layout/module-ui";
import { Button } from "@/core/ui/library/button";
import { Tabs, TabsContent } from "@/core/ui/library/tabs";

interface GenericStockModuleProps {
  config: ModuleConfig;
}

export function GenericStockModule({ config }: GenericStockModuleProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: companyData } = useCompanyScope();
  const effectiveCompanyId = companyData?.companyId || '';

  const stockTabs = config.stock_module.tabs.filter(t => t.enabled !== false);
  
  // Determine active tab from URL or Default
  const getActiveTabFromUrl = () => {
      const path = location.pathname;
      // Simple heuristic: check if path ends with tab id or contains it
      const found = stockTabs.find(t => path.includes(t.id));
      return found ? found.id : stockTabs[0]?.id || 'dashboard';
  };

  const [activeTab, setActiveTab] = useState(getActiveTabFromUrl());

  useEffect(() => {
      setActiveTab(getActiveTabFromUrl());
  }, [location.pathname]);

  const handleTabChange = (value: string) => {
      // Navigate to the route associated with this tab
      // Assuming route convention: /produtos/estoque/:tabId
      navigate(`/produtos/estoque/${value}`);
  };

  return (
    <ModuleTableProvider>
      <ModularLayout>
      <ModuleContainer>
        <Tabs value={activeTab} onValueChange={handleTabChange} className="flex flex-col flex-1 min-h-0 w-full">
          <ModuleHeader
            title="Gestão de Produtos"
            subtitle="Catálogo, Estoque e Movimentações"
            icon={Package}
            backLink="/home"
          >
            <ModuleTabList>
               {stockTabs.map(tab => {
                   // Icon resolution logic (could be improved)
                   const Icon = tab.icon === 'LayoutDashboard' ? LayoutDashboard : 
                                tab.icon === 'Boxes' ? Boxes : 
                                tab.icon === 'ClipboardList' ? ClipboardList : 
                                tab.icon === 'TreePine' ? TreePine : Package;

                   return (
                       <ModuleTabTrigger key={tab.id} value={tab.id} icon={Icon}>
                           {tab.label}
                       </ModuleTabTrigger>
                   );
               })}
            </ModuleTabList>
          </ModuleHeader>

          {stockTabs.map(tab => {
              const Component = ModuleRegistry.getComponent(tab.type);
              
              if (!Component) return null;

              return (
                  <TabsContent key={tab.id} value={tab.id} className="flex-1 min-h-0 flex flex-col mt-0 p-0 w-full data-[state=inactive]:hidden text-red-600">
                      <Component companyId={effectiveCompanyId} />
                  </TabsContent>
              );
          })}
        </Tabs>
      </ModuleContainer>
      </ModularLayout>
    </ModuleTableProvider>
  );
}
