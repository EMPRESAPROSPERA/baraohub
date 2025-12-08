import { Card } from "@/core/ui/library/card";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Info } from 'lucide-react';

export const PricingGuide = () => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Precificação Estratégica Completa</h3>
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Sistema integrado que considera custos diretos, variáveis e fixos (do financeiro) 
          para precificação estratégica com análise de IA.
        </AlertDescription>
      </Alert>
    </Card>
  );
};
