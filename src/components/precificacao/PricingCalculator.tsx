import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calculator, AlertCircle, Sparkles, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useCompanyScope } from "@/hooks/useCompanyScope";
import { usePricingCalculation } from "@/hooks/usePricingCalculation";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PricingGuide } from "./PricingGuide";

export const PricingCalculator = () => {
  const { data: companyData } = useCompanyScope();
  const { toast } = useToast();
  const { calculation, calculatePrice } = usePricingCalculation(companyData?.companyId || '');
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const [formData, setFormData] = useState({
    productId: '',
    quantity: 1,
    sellUnit: 'm2',
    channel: 'balcao',
    targetMargin: 25,
    discount: 0
  });

  // Buscar produtos
  const { data: products } = useQuery({
    queryKey: ['products', companyData?.companyId],
    queryFn: async () => {
      if (!companyData?.companyId) return [];
      
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', companyData.companyId)
        .eq('is_active', true)
        .order('name');
      
      if (error) throw error;
      return data;
    },
    enabled: !!companyData?.companyId
  });

  const handleCalculate = async () => {
    if (!formData.productId) {
      toast({
        title: "Erro",
        description: "Selecione um produto para calcular",
        variant: "destructive"
      });
      return;
    }

    try {
      setAiAnalysis(null);
      await calculatePrice({
        productId: formData.productId,
        quantity: formData.quantity,
        sellUnit: formData.sellUnit,
        channel: formData.channel,
        targetMargin: formData.targetMargin,
        discount: formData.discount
      });

      toast({
        title: "Cálculo realizado",
        description: "Preço calculado com sucesso"
      });
    } catch (error: any) {
      toast({
        title: "Erro no cálculo",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleAIAnalysis = async () => {
    if (!calculation) {
      toast({
        title: "Erro",
        description: "Calcule o preço primeiro para obter análise de IA",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      const selectedProduct = products?.find(p => p.id === formData.productId);
      
      const { data, error } = await supabase.functions.invoke('pricing-ai-analysis', {
        body: { 
          calculation,
          productName: selectedProduct?.name || 'Produto',
          channel: formData.channel
        }
      });

      if (error) throw error;

      setAiAnalysis(data.analysis);
      toast({
        title: "Análise concluída",
        description: "IA analisou sua precificação"
      });
    } catch (error: any) {
      toast({
        title: "Erro na análise",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <PricingGuide />
      
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-green-200 dark:border-green-900">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-green-600" />
            Simulador de Preço
          </CardTitle>
          <CardDescription>
            Calcule o preço de venda baseado em custos e margens
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Produto</Label>
            <Select
              value={formData.productId}
              onValueChange={(value) => setFormData({ ...formData, productId: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o produto" />
              </SelectTrigger>
              <SelectContent>
                {products?.map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name} - {product.sku}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Unidade de Venda</Label>
              <Select
                value={formData.sellUnit}
                onValueChange={(value) => setFormData({ ...formData, sellUnit: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="m3">m³</SelectItem>
                  <SelectItem value="m2">m²</SelectItem>
                  <SelectItem value="ml">ml</SelectItem>
                  <SelectItem value="pc">Peça</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Quantidade</Label>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) || 1 })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Canal de Venda</Label>
            <Select
              value={formData.channel}
              onValueChange={(value) => setFormData({ ...formData, channel: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="balcao">Balcão</SelectItem>
                <SelectItem value="marketplace">Marketplace</SelectItem>
                <SelectItem value="delivery">Delivery</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Margem Alvo (%)</Label>
            <Input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={formData.targetMargin}
              onChange={(e) => setFormData({ ...formData, targetMargin: parseFloat(e.target.value) || 25 })}
            />
          </div>

          <div className="space-y-2">
            <Label>Desconto (%)</Label>
            <Input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={formData.discount}
              onChange={(e) => setFormData({ ...formData, discount: parseFloat(e.target.value) || 0 })}
            />
          </div>

          <Button onClick={handleCalculate} className="w-full bg-green-600 hover:bg-green-700">
            <Calculator className="h-4 w-4 mr-2" />
            Calcular Preço
          </Button>
        </CardContent>
      </Card>

      {calculation && (
        <Card className="border-green-200 dark:border-green-900">
          <CardHeader>
            <CardTitle>Resultados</CardTitle>
            <CardDescription>Indicadores de precificação</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Preço Sugerido</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(calculation.price)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Custo Direto</p>
                <p className="text-xl font-semibold">
                  {formatCurrency(calculation.directCost)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Custos Variáveis</p>
                <p className="text-xl font-semibold">
                  {formatCurrency(calculation.varCosts)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Margem Contribuição</p>
                <Badge 
                  variant={calculation.mcPercent >= 18 ? "default" : "destructive"} 
                  className="text-lg"
                >
                  {calculation.mcPercent.toFixed(2)}%
                </Badge>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">MC Valor</p>
                <p className="text-xl font-semibold">
                  {formatCurrency(calculation.mcValue)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Markup</p>
                <p className="text-xl font-semibold">
                  {calculation.markup.toFixed(2)}x
                </p>
              </div>
            </div>

            <div className="pt-4 border-t space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Impostos</span>
                <span className="text-sm font-medium">
                  {formatCurrency(calculation.taxes)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Taxas</span>
                <span className="text-sm font-medium">
                  {formatCurrency(calculation.fees)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Comissão</span>
                <span className="text-sm font-medium">
                  {formatCurrency(calculation.commission)}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Preço Mínimo (MC 18%)</span>
                <span className="text-lg font-bold text-destructive">
                  {formatCurrency(calculation.priceFloor)}
                </span>
              </div>
            </div>

            {calculation && (
              <>
                <Alert variant={calculation.mcPercent < 18 ? "destructive" : "default"}>
                  <AlertDescription>
                    {calculation.mcPercent < 18 
                      ? `⚠️ ATENÇÃO: MC de ${calculation.mcPercent.toFixed(1)}% está abaixo do mínimo recomendado de 18%`
                      : `✅ MC de ${calculation.mcPercent.toFixed(1)}% está dentro do esperado`
                    }
                  </AlertDescription>
                </Alert>

                <Card>
                  <CardHeader>
                    <CardTitle>Representatividade em Relação ao Faturamento</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Custo Direto</span>
                        <span className="font-semibold">{calculation.percentages.directCostPercent.toFixed(2)}%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Impostos sobre Vendas</span>
                        <span className="font-semibold">{calculation.percentages.taxesPercent.toFixed(2)}%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Taxas (Cartão/Marketplace)</span>
                        <span className="font-semibold">{calculation.percentages.feesPercent.toFixed(2)}%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Comissão</span>
                        <span className="font-semibold">{calculation.percentages.commissionPercent.toFixed(2)}%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Logística de Saída</span>
                        <span className="font-semibold">{calculation.percentages.logisticsPercent.toFixed(2)}%</span>
                      </div>
                      <div className="h-px bg-border my-2" />
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-primary">Margem de Contribuição</span>
                        <span className="font-bold text-primary text-lg">{calculation.percentages.mcPercent.toFixed(2)}%</span>
                      </div>
                      <Alert>
                        <AlertDescription className="text-xs">
                          A Margem de Contribuição ({calculation.percentages.mcPercent.toFixed(2)}%) é o que sobra 
                          para cobrir despesas fixas e gerar lucro. Ela representa quanto cada venda contribui para 
                          pagar aluguel, salários e outros custos fixos.
                        </AlertDescription>
                      </Alert>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            <Button 
              onClick={handleAIAnalysis} 
              disabled={isAnalyzing}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analisando...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Análise Inteligente de IA
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {aiAnalysis && (
        <Card className="md:col-span-2 border-purple-200 dark:border-purple-900 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950 dark:to-blue-950">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-purple-700 dark:text-purple-300">
              <Sparkles className="h-5 w-5" />
              Análise Inteligente de Precificação
            </CardTitle>
            <CardDescription>Insights gerados por IA para otimizar sua precificação</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <p className="whitespace-pre-wrap text-foreground">{aiAnalysis}</p>
            </div>
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  );
};