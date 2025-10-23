import { PageLayout } from "@/components/layout/PageLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, Database, DollarSign, TrendingUp } from "lucide-react";
import { PricingCalculator } from "@/components/precificacao/PricingCalculator";
import { CostProfilesManager } from "@/components/precificacao/CostProfilesManager";
import { PriceListsManager } from "@/components/precificacao/PriceListsManager";
import { FixedExpensesManager } from "@/components/precificacao/FixedExpensesManager";
import { BreakEvenAnalysis } from "@/components/precificacao/BreakEvenAnalysis";

const Precificacao = () => {
  return (
    <PageLayout title="Precificação Inteligente">
      <Tabs defaultValue="calculator" className="w-full">
        <TabsList className="grid w-full grid-cols-5 mb-6">
          <TabsTrigger value="calculator" className="flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            Simulador
          </TabsTrigger>
          <TabsTrigger value="custos" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Perfis de Custo
          </TabsTrigger>
          <TabsTrigger value="listas" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Listas de Preços
          </TabsTrigger>
          <TabsTrigger value="despesas" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Despesas Fixas
          </TabsTrigger>
          <TabsTrigger value="breakeven" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Ponto de Equilíbrio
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

        <TabsContent value="despesas" className="space-y-4">
          <FixedExpensesManager />
        </TabsContent>

        <TabsContent value="breakeven" className="space-y-4">
          <BreakEvenAnalysis />
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default Precificacao;
