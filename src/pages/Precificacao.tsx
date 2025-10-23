import { PageLayout } from "@/components/layout/PageLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, Database } from "lucide-react";
import { PricingCalculator } from "@/components/precificacao/PricingCalculator";
import { SpeciesManager } from "@/components/precificacao/SpeciesManager";
import { GradesManager } from "@/components/precificacao/GradesManager";
import { PricingProductsManager } from "@/components/precificacao/PricingProductsManager";
import { CostProfilesManager } from "@/components/precificacao/CostProfilesManager";
import { WorkCentersManager } from "@/components/precificacao/WorkCentersManager";
import { OperationsManager } from "@/components/precificacao/OperationsManager";
import { RoutingsManager } from "@/components/precificacao/RoutingsManager";
import { PriceListsManager } from "@/components/precificacao/PriceListsManager";

const Precificacao = () => {
  return (
    <PageLayout title="Precificação Inteligente">
      <Tabs defaultValue="calculator" className="w-full">
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-4 mb-6">
          <TabsTrigger value="calculator" className="flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            Simulador
          </TabsTrigger>
          <TabsTrigger value="custos" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Custos
          </TabsTrigger>
          <TabsTrigger value="listas" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Listas de Preços
          </TabsTrigger>
          <TabsTrigger value="cadastros" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Cadastros Base
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calculator" className="space-y-4">
          <PricingCalculator />
        </TabsContent>

        <TabsContent value="custos" className="space-y-4">
          <CostProfilesManager />
        </TabsContent>

        <TabsContent value="listas" className="space-y-4">
          <PriceListsManager />
        </TabsContent>

        <TabsContent value="cadastros" className="space-y-4">
          <Tabs defaultValue="species" className="w-full">
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 mb-4">
              <TabsTrigger value="species">Espécies</TabsTrigger>
              <TabsTrigger value="grades">Grades</TabsTrigger>
              <TabsTrigger value="products">Produtos</TabsTrigger>
              <TabsTrigger value="costs">Custos</TabsTrigger>
              <TabsTrigger value="work-centers">Centros</TabsTrigger>
              <TabsTrigger value="operations">Operações</TabsTrigger>
              <TabsTrigger value="routings">Roteiros</TabsTrigger>
            </TabsList>

            <TabsContent value="species">
              <SpeciesManager />
            </TabsContent>

            <TabsContent value="grades">
              <GradesManager />
            </TabsContent>

            <TabsContent value="products">
              <PricingProductsManager />
            </TabsContent>

            <TabsContent value="costs">
              <CostProfilesManager />
            </TabsContent>

            <TabsContent value="work-centers">
              <WorkCentersManager />
            </TabsContent>

            <TabsContent value="operations">
              <OperationsManager />
            </TabsContent>

            <TabsContent value="routings">
              <RoutingsManager />
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default Precificacao;
