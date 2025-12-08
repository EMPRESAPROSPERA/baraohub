import { PageLayout } from '@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/components/PageLayout';
import { PricingCalculator } from '@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/components/PricingCalculator';
import { CostProfilesManager } from '@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/components/CostProfilesManager';
import { PriceListsManager } from '@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/components/PriceListsManager';
import { BreakEvenAnalysis } from '@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/components/BreakEvenAnalysis';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Calculator, Settings, DollarSign, TrendingUp } from 'lucide-react';

const Precificacao = () => {
  return (
    <PageLayout title="Precificação Estratégica">
      <Tabs defaultValue="simulator" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="simulator"><Calculator className="h-4 w-4 mr-2" />Simulador</TabsTrigger>
          <TabsTrigger value="cost-profiles"><Settings className="h-4 w-4 mr-2" />Perfis</TabsTrigger>
          <TabsTrigger value="price-lists"><DollarSign className="h-4 w-4 mr-2" />Listas</TabsTrigger>
          <TabsTrigger value="break-even"><TrendingUp className="h-4 w-4 mr-2" />Break-Even</TabsTrigger>
        </TabsList>

        <TabsContent value="simulator"><PricingCalculator /></TabsContent>
        <TabsContent value="cost-profiles"><CostProfilesManager /></TabsContent>
        <TabsContent value="price-lists"><PriceListsManager /></TabsContent>
        <TabsContent value="break-even"><BreakEvenAnalysis /></TabsContent>
      </Tabs>
    </PageLayout>
  );
};

export default Precificacao;
