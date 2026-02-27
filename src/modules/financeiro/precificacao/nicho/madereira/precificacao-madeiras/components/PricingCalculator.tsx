import { usePricingCalculation } from "@/modules/financeiro/precificacao/nicho/madereira/precificacao-madeiras/hooks/usePricingCalculation";
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useFinancialExpenses } from "@/modules/financeiro/financeiro/hooks/useFinancialExpenses";
import { Card } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { useToast } from "@/core/ui/hooks/useToast";
import { AlertTriangle, Calculator, Info, Loader2, Sparkles } from 'lucide-react';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { PricingGuide } from './PricingGuide';
import { PricingScenarios } from './PricingScenarios';
import { CostBreakdownChart } from './CostBreakdownChart';
import { DiscountCalculator } from './DiscountCalculator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const PricingCalculator = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId || '';
  const { calculatePrice } = usePricingCalculation(companyId);
  const { totalMonthly: monthlyExpenses } = useFinancialExpenses(companyId);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    productCode: '',
    quantity: 1,
    sellUnit: 'unit',
    channel: 'loja_fisica',
    targetMargin: 25,
    discount: 0,
    expectedMonthlyVolume: 100
  });

  const [calculation, setCalculation] = useState<unknown>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { data: products } = useQuery({
    queryKey: ['products', companyId],
    queryFn: async () => {
      console.log('[PricingCalculator] 🔍 Buscando produtos para company:', companyId);
      const { data } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select('*')
        .eq('hub_company_id', companyId)
        .eq('is_active', true);
      console.log('[PricingCalculator] ✅ Produtos encontrados:', data?.length || 0);
      return data || [];
    },
    enabled: !!companyId
  });

  const handleCalculate = async () => {
    try {
      const result = await calculatePrice({
        productCode: formData.productCode,
        quantity: formData.quantity,
        sellUnit: formData.sellUnit,
        channel: formData.channel,
        targetMargin: formData.targetMargin,
        discount: formData.discount,
        monthlyExpenses,
        expectedMonthlyVolume: formData.expectedMonthlyVolume
      });
      setCalculation(result);
    } catch (error: unknown) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  return (
    <div className="space-y-6">
      <PricingGuide />
      
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Simulação de Preço</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <Label>Produto *</Label>
            <Select value={formData.productCode} onValueChange={(v) => setFormData({...formData, productCode: v})}>
              <SelectTrigger><SelectValue placeholder="Selecione um produto" /></SelectTrigger>
              <SelectContent>
                {products && products.length > 0 ? (
                  products.map(p => <SelectItem key={p.id} value={p.sku}>{p.name} - {p.sku}</SelectItem>)
                ) : (
                  <SelectItem value="none" disabled>Nenhum produto cadastrado</SelectItem>
                )}
              </SelectContent>
            </Select>
            {products && products.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">⚠️ Cadastre produtos no Estoque primeiro</p>
            )}
          </div>
          <div>
            <Label>Quantidade</Label>
            <Input type="number" min="1" value={formData.quantity} onChange={(e) => setFormData({...formData, quantity: Number(e.target.value)})} />
          </div>
          <div>
            <Label>Margem de Lucro Alvo (%)</Label>
            <Input type="number" min="0" max="100" value={formData.targetMargin} onChange={(e) => setFormData({...formData, targetMargin: Number(e.target.value)})} />
            <p className="text-xs text-muted-foreground mt-1">Margem de lucro desejada sobre o preço final</p>
          </div>
          <div>
            <Label>Volume Mensal Esperado (unidades)</Label>
            <Input type="number" min="1" value={formData.expectedMonthlyVolume} onChange={(e) => setFormData({...formData, expectedMonthlyVolume: Number(e.target.value)})} />
            <p className="text-xs text-muted-foreground mt-1">Para rateio dos custos fixos</p>
          </div>
        </div>
        <Button onClick={handleCalculate} className="w-full"><Calculator className="mr-2 h-4 w-4" />Calcular</Button>
      </Card>

      {calculation && (
        <>
          <Card className="p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950 border-green-200 dark:border-green-800">
            <h3 className="font-semibold mb-4 text-lg">💰 Resultado da Precificação</h3>
            <div className="mb-6">
              <div className="text-sm text-muted-foreground mb-1">Preço de Venda Sugerido</div>
              <div className="text-4xl font-bold text-green-600 dark:text-green-400">{formatCurrency(calculation.price)}</div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="space-y-3">
                <h4 className="font-semibold text-sm border-b pb-1">Composição de Custos</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Custo Direto (Compra + Frete + Perdas):</span>
                    <span className="font-medium">{formatCurrency(calculation.directCost)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Impostos Saída:</span>
                    <span className="font-medium">{formatCurrency(calculation.taxes)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxas (Cartão/Marketplace):</span>
                    <span className="font-medium">{formatCurrency(calculation.fees)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Comissão:</span>
                    <span className="font-medium">{formatCurrency(calculation.commission)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Custos Fixos Rateados:</span>
                    <span className="font-medium">{formatCurrency(calculation.fixedCostPerUnit)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t font-bold">
                    <span>Custo Total:</span>
                    <span>{formatCurrency(calculation.totalCost)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold text-sm border-b pb-1">💎 Margem de Lucro</h4>
                <div className="space-y-2 text-sm">
                  <div className="bg-blue-50 dark:bg-blue-950 p-3 rounded-lg border border-blue-200 dark:border-blue-800">
                    <div className="text-xs text-muted-foreground mb-1">Margem de Contribuição (MC%)</div>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{calculation.mcPercent.toFixed(1)}%</div>
                    <div className="text-xs text-muted-foreground mt-1">Sobra após custos diretos e variáveis</div>
                    <div className="text-sm font-medium mt-2">{formatCurrency(calculation.mcValue)}</div>
                  </div>
                  
                  <div className="bg-green-50 dark:bg-green-950 p-3 rounded-lg border border-green-200 dark:border-green-800">
                    <div className="text-xs text-muted-foreground mb-1">Lucro Líquido</div>
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">{calculation.netProfitPercent.toFixed(1)}%</div>
                    <div className="text-xs text-muted-foreground mt-1">Lucro após TODOS os custos</div>
                    <div className="text-sm font-medium mt-2">{formatCurrency(calculation.netProfit)}</div>
                  </div>

                  <div className="text-xs text-muted-foreground pt-2 border-t">
                    <div className="flex justify-between">
                      <span>Markup:</span>
                      <span className="font-medium">{calculation.markup.toFixed(2)}x</span>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span>Preço Mínimo (MC 18%):</span>
                      <span className="font-medium">{formatCurrency(calculation.priceFloor)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Alert className="mt-4">
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                <strong>Como funciona:</strong> O preço é calculado somando todos os custos (diretos + variáveis + fixos) e aplicando a margem de lucro alvo de {formData.targetMargin}%. 
                A <strong>Margem de Contribuição (MC)</strong> mostra o quanto sobra para cobrir custos fixos e gerar lucro. 
                O <strong>Lucro Líquido</strong> é o que realmente fica após pagar todos os custos.
              </AlertDescription>
            </Alert>
          </Card>

          <PricingScenarios scenarios={calculation.scenarios} />
          <CostBreakdownChart percentages={calculation.percentages} />
          <DiscountCalculator basePrice={calculation.price} minMcPercent={18} currentMcPercent={calculation.mcPercent} />
        </>
      )}
    </div>
  );
};
