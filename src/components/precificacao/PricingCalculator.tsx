import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calculator } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const PricingCalculator = () => {
  const [results, setResults] = useState<any>(null);

  const handleCalculate = () => {
    // TODO: Implementar lógica de cálculo
    setResults({
      price: 1500,
      directCost: 900,
      varCosts: 300,
      mcValue: 300,
      mcPercent: 20,
      markup: 1.67,
      priceFloor: 1200,
    });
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
            <Select>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o produto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="deck">Deck Ipê 20x90mm</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Unidade de Venda</Label>
              <Select defaultValue="m2">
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
              <Input type="number" defaultValue="100" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Margem Alvo (%)</Label>
            <Input type="number" defaultValue="25" step="0.1" />
          </div>

          <div className="space-y-2">
            <Label>Desconto (%)</Label>
            <Input type="number" defaultValue="0" step="0.1" />
          </div>

          <Button onClick={handleCalculate} className="w-full bg-green-600 hover:bg-green-700">
            <Calculator className="h-4 w-4 mr-2" />
            Calcular Preço
          </Button>
        </CardContent>
      </Card>

      {results && (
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
                  R$ {results.price.toFixed(2)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Custo Direto</p>
                <p className="text-xl font-semibold">
                  R$ {results.directCost.toFixed(2)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Custos Variáveis</p>
                <p className="text-xl font-semibold">
                  R$ {results.varCosts.toFixed(2)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Margem Contribuição</p>
                <Badge variant={results.mcPercent >= 18 ? "default" : "destructive"} className="text-lg">
                  {results.mcPercent}%
                </Badge>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">MC Valor</p>
                <p className="text-xl font-semibold">
                  R$ {results.mcValue.toFixed(2)}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Markup</p>
                <p className="text-xl font-semibold">
                  {results.markup.toFixed(2)}x
                </p>
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Preço Mínimo</span>
                <span className="text-lg font-bold text-destructive">
                  R$ {results.priceFloor.toFixed(2)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
