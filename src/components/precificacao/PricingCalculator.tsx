import { usePricingCalculation } from '@/hooks/usePricingCalculation';
import { useUserCompany } from '@/hooks/useUserCompany';
import { useFinancialExpenses } from '@/hooks/useFinancialExpenses';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Calculator, AlertTriangle, Sparkles } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { PricingGuide } from './PricingGuide';
import { PricingScenarios } from './PricingScenarios';
import { CostBreakdownChart } from './CostBreakdownChart';
import { DiscountCalculator } from './DiscountCalculator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const PricingCalculator = () => {
  const { data: userData } = useUserCompany();
  const { calculatePrice } = usePricingCalculation(userData?.companyId || '');
  const { totalMonthly: monthlyExpenses } = useFinancialExpenses(userData?.companyId || '');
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

  const [calculation, setCalculation] = useState<any>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { data: products } = useQuery({
    queryKey: ['products', userData?.companyId],
    queryFn: async () => {
      const { data } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', userData?.companyId || '')
        .eq('is_active', true);
      return data || [];
    },
    enabled: !!userData?.companyId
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
    } catch (error: any) {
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <Label>Produto</Label>
            <Select value={formData.productCode} onValueChange={(v) => setFormData({...formData, productCode: v})}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {products?.map(p => <SelectItem key={p.id} value={p.sku}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Quantidade</Label>
            <Input type="number" value={formData.quantity} onChange={(e) => setFormData({...formData, quantity: Number(e.target.value)})} />
          </div>
          <div>
            <Label>Volume Mensal Esperado</Label>
            <Input type="number" value={formData.expectedMonthlyVolume} onChange={(e) => setFormData({...formData, expectedMonthlyVolume: Number(e.target.value)})} />
          </div>
        </div>
        <Button onClick={handleCalculate} className="w-full"><Calculator className="mr-2 h-4 w-4" />Calcular</Button>
      </Card>

      {calculation && (
        <>
          <Card className="p-6">
            <h3 className="font-semibold mb-4">Resultado</h3>
            <div className="text-3xl font-bold text-green-600 mb-4">{formatCurrency(calculation.price)}</div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>Custo Direto:</span><span>{formatCurrency(calculation.directCost)}</span></div>
              <div className="flex justify-between"><span>Custos Variáveis:</span><span>{formatCurrency(calculation.varCosts)}</span></div>
              <div className="flex justify-between"><span>Custos Fixos:</span><span>{formatCurrency(calculation.fixedCostPerUnit)}</span></div>
              <div className="flex justify-between font-bold"><span>MC%:</span><span>{calculation.mcPercent.toFixed(1)}%</span></div>
              <div className="flex justify-between font-bold text-green-600"><span>Lucro Líquido:</span><span>{calculation.netProfitPercent.toFixed(1)}%</span></div>
            </div>
          </Card>

          <PricingScenarios scenarios={calculation.scenarios} />
          <CostBreakdownChart percentages={calculation.percentages} />
          <DiscountCalculator basePrice={calculation.price} minMcPercent={18} currentMcPercent={calculation.mcPercent} />
        </>
      )}
    </div>
  );
};
