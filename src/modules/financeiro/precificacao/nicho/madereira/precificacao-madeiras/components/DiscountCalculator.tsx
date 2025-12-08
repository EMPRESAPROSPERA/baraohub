import { useState } from 'react';
import { Card } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Button } from "@/core/ui/library/button";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Calculator, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface DiscountCalculatorProps {
  basePrice: number;
  minMcPercent: number;
  currentMcPercent: number;
}

export const DiscountCalculator = ({ 
  basePrice, 
  minMcPercent, 
  currentMcPercent 
}: DiscountCalculatorProps) => {
  const [discountPercent, setDiscountPercent] = useState<string>('');
  const [result, setResult] = useState<{
    newPrice: number;
    newMcPercent: number;
    isSafe: boolean;
  } | null>(null);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const calculateDiscount = () => {
    const discount = parseFloat(discountPercent) || 0;
    if (discount < 0 || discount > 100) return;

    const newPrice = basePrice * (1 - discount / 100);
    const newMcPercent = currentMcPercent - discount;
    const isSafe = newMcPercent >= minMcPercent;

    setResult({
      newPrice,
      newMcPercent,
      isSafe
    });
  };

  const maxSafeDiscount = currentMcPercent - minMcPercent;

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Calculator className="h-5 w-5" />
        <h3 className="text-lg font-semibold">Calculadora de Desconto</h3>
      </div>

      <div className="space-y-4">
        <div>
          <Label htmlFor="discount">Desconto Desejado (%)</Label>
          <Input
            id="discount"
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={discountPercent}
            onChange={(e) => setDiscountPercent(e.target.value)}
            placeholder="Ex: 10"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Desconto máximo seguro: <span className="font-semibold">{maxSafeDiscount.toFixed(1)}%</span>
          </p>
        </div>

        <Button onClick={calculateDiscount} className="w-full">
          Calcular Impacto
        </Button>

        {result && (
          <div className="space-y-3 pt-2">
            <Alert className={result.isSafe ? 'border-green-500' : 'border-red-500'}>
              <div className="flex items-start gap-2">
                {result.isSafe ? (
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5" />
                )}
                <div className="flex-1">
                  <AlertDescription>
                    {result.isSafe ? (
                      <span className="text-green-700 dark:text-green-400">
                        ✅ Desconto seguro! Margem ainda acima do mínimo.
                      </span>
                    ) : (
                      <span className="text-red-700 dark:text-red-400">
                        ⚠️ Atenção! Margem abaixo do mínimo recomendado.
                      </span>
                    )}
                  </AlertDescription>
                </div>
              </div>
            </Alert>

            <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
              <div>
                <p className="text-xs text-muted-foreground">Novo Preço</p>
                <p className="text-lg font-bold">{formatCurrency(result.newPrice)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Nova Margem</p>
                <p className={`text-lg font-bold ${result.isSafe ? 'text-green-600' : 'text-red-600'}`}>
                  {result.newMcPercent.toFixed(1)}%
                </p>
              </div>
            </div>

            {!result.isSafe && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  Este desconto resultará em uma margem de {result.newMcPercent.toFixed(1)}%, 
                  abaixo do mínimo recomendado de {minMcPercent.toFixed(1)}%. 
                  Considere negociar volume ou condições de pagamento.
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
