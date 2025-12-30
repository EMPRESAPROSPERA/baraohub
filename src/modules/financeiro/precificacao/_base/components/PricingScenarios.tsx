import { Card } from "@/core/ui/library/card";
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';

interface PricingScenariosProps {
  scenarios?: {
    aggressive: { price: number; margin: number };
    balanced: { price: number; margin: number };
    premium: { price: number; margin: number };
  };
}

export const PricingScenarios = ({ scenarios }: PricingScenariosProps) => {
  if (!scenarios) return null;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const scenarioData = [
    {
      title: 'Agressivo',
      description: 'Alto volume, margem mínima',
      price: scenarios.aggressive.price,
      margin: scenarios.aggressive.margin,
      icon: TrendingDown,
      color: 'text-red-500',
      bgColor: 'bg-red-50 dark:bg-red-950/20',
      borderColor: 'border-red-200 dark:border-red-800'
    },
    {
      title: 'Equilibrado',
      description: 'Volume moderado, margem ideal',
      price: scenarios.balanced.price,
      margin: scenarios.balanced.margin,
      icon: Minus,
      color: 'text-blue-500',
      bgColor: 'bg-blue-50 dark:bg-blue-950/20',
      borderColor: 'border-blue-200 dark:border-blue-800'
    },
    {
      title: 'Premium',
      description: 'Baixo volume, margem alta',
      price: scenarios.premium.price,
      margin: scenarios.premium.margin,
      icon: TrendingUp,
      color: 'text-green-500',
      bgColor: 'bg-green-50 dark:bg-green-950/20',
      borderColor: 'border-green-200 dark:border-green-800'
    }
  ];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold mb-2">Cenários de Precificação</h3>
        <p className="text-sm text-muted-foreground">
          Compare diferentes estratégias de preço baseadas em volume e margem
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {scenarioData.map((scenario) => {
          const Icon = scenario.icon;
          return (
            <Card 
              key={scenario.title}
              className={`p-4 border-2 ${scenario.borderColor} ${scenario.bgColor}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-semibold text-sm">{scenario.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    {scenario.description}
                  </p>
                </div>
                <Icon className={`h-5 w-5 ${scenario.color}`} />
              </div>
              
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-muted-foreground">Preço Sugerido</p>
                  <p className="text-xl font-bold">{formatCurrency(scenario.price)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Margem Líquida</p>
                  <p className={`text-lg font-semibold ${scenario.color}`}>
                    {scenario.margin.toFixed(1)}%
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
