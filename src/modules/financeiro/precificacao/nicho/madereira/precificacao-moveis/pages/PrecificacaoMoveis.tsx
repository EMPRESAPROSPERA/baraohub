import { PageLayout } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/PageLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Calculator, Database, Wrench } from "lucide-react";
import { FurniturePricingCalculator } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/FurniturePricingCalculator";
import { MaintenanceCalculator } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/MaintenanceCalculator";
import { MaterialsManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/MaterialsManager";
import { FurnitureModelsManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/FurnitureModelsManager";
import { BOMManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/BOMManager";
import { FurnitureWorkCentersManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/FurnitureWorkCentersManager";
import { FurnitureOperationsManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/FurnitureOperationsManager";
import { FurnitureRoutingsManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/FurnitureRoutingsManager";
import { FurniturePricingPoliciesManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/FurniturePricingPoliciesManager";
import { ServiceCatalogManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/ServiceCatalogManager";
import { FurniturePriceListsManager } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-moveis/components/FurniturePriceListsManager";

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
