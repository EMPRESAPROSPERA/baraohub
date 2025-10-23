import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calculator, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useCompanyScope } from "@/hooks/useCompanyScope";
import { usePricingCalculation } from "@/hooks/usePricingCalculation";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const PricingCalculator = () => {
  const { data: companyData } = useCompanyScope();
  const { toast } = useToast();
  const { calculation, calculatePrice } = usePricingCalculation(companyData?.companyId || '');
  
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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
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

            {calculation.mcPercent < 18 && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Atenção: A margem de contribuição está abaixo do mínimo recomendado de 18%
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};