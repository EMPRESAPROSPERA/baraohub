import { PageLayout } from "@/components/layout/PageLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, Database, Wrench } from "lucide-react";
import { FurniturePricingCalculator } from "@/components/precificacao-moveis/FurniturePricingCalculator";
import { MaintenanceCalculator } from "@/components/precificacao-moveis/MaintenanceCalculator";
import { MaterialsManager } from "@/components/precificacao-moveis/MaterialsManager";
import { FurnitureModelsManager } from "@/components/precificacao-moveis/FurnitureModelsManager";
import { BOMManager } from "@/components/precificacao-moveis/BOMManager";
import { FurnitureWorkCentersManager } from "@/components/precificacao-moveis/FurnitureWorkCentersManager";
import { FurnitureOperationsManager } from "@/components/precificacao-moveis/FurnitureOperationsManager";
import { FurnitureRoutingsManager } from "@/components/precificacao-moveis/FurnitureRoutingsManager";
import { FurniturePricingPoliciesManager } from "@/components/precificacao-moveis/FurniturePricingPoliciesManager";
import { ServiceCatalogManager } from "@/components/precificacao-moveis/ServiceCatalogManager";
import { FurniturePriceListsManager } from "@/components/precificacao-moveis/FurniturePriceListsManager";

const PrecificacaoMoveis = () => {
  return (
    <PageLayout title="Precificação Inteligente - Móveis">
      <Tabs defaultValue="calculator" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="calculator" className="flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            Simulador Móveis
          </TabsTrigger>
          <TabsTrigger value="maintenance" className="flex items-center gap-2">
            <Wrench className="h-4 w-4" />
            Simulador Manutenção
          </TabsTrigger>
          <TabsTrigger value="cadastros" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Cadastros
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calculator" className="space-y-4">
          <FurniturePricingCalculator />
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <MaintenanceCalculator />
        </TabsContent>

        <TabsContent value="cadastros" className="space-y-4">
          <Tabs defaultValue="materials" className="w-full">
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 mb-4">
              <TabsTrigger value="materials">Materiais</TabsTrigger>
              <TabsTrigger value="models">Modelos</TabsTrigger>
              <TabsTrigger value="bom">BOM</TabsTrigger>
              <TabsTrigger value="work-centers">Centros</TabsTrigger>
              <TabsTrigger value="operations">Operações</TabsTrigger>
              <TabsTrigger value="routings">Roteiros</TabsTrigger>
              <TabsTrigger value="policies">Políticas</TabsTrigger>
              <TabsTrigger value="services">Serviços</TabsTrigger>
            </TabsList>

            <TabsContent value="materials">
              <MaterialsManager />
            </TabsContent>

            <TabsContent value="models">
              <FurnitureModelsManager />
            </TabsContent>

            <TabsContent value="bom">
              <BOMManager />
            </TabsContent>

            <TabsContent value="work-centers">
              <FurnitureWorkCentersManager />
            </TabsContent>

            <TabsContent value="operations">
              <FurnitureOperationsManager />
            </TabsContent>

            <TabsContent value="routings">
              <FurnitureRoutingsManager />
            </TabsContent>

            <TabsContent value="policies">
              <FurniturePricingPoliciesManager />
            </TabsContent>

            <TabsContent value="services">
              <ServiceCatalogManager />
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default PrecificacaoMoveis;
