/**
 * Card de Métrica Financeira - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Skeleton } from "@/core/ui/library/skeleton";
import { DollarSign, Target, TrendingDown, TrendingUp } from "lucide-react";

interface FinancialMetricCardProps {
  title: string;
  value: number;
  previousValue?: number;
  format?: 'currency' | 'number' | 'percentage';
  loading?: boolean;
  icon?: 'trending-up' | 'trending-down' | 'dollar' | 'target';
  variant?: 'default' | 'success' | 'danger' | 'warning';
}

const iconMap = {
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
  'dollar': DollarSign,
  'target': Target,
};

const variantStyles = {
  default: 'border-[--color-border] bg-[--color-card]',
  success: 'border-[--color-success] bg-[--color-success]/10',
  danger: 'border-[--color-destructive] bg-[--color-destructive]/10',
  warning: 'border-[--color-warning] bg-[--color-warning]/10',
};

export const FinancialMetricCard = ({ 
  title, 
  value, 
  previousValue, 
  format = 'currency', 
  loading, 
  icon = 'dollar',
  variant = 'default'
}: FinancialMetricCardProps) => {
  const IconComponent = iconMap[icon];
  
  const formatValue = (val: number) => {
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL'
        }).format(val);
      case 'percentage':
        return `${val.toFixed(1)}%`;
      default:
        return val.toLocaleString('pt-BR');
    }
  };

  const calculateChange = () => {
    if (!previousValue || previousValue === 0) return null;
    const change = ((value - previousValue) / previousValue) * 100;
    return change;
  };

  const change = calculateChange();

  if (loading) {
    return (
      <Card className={`hover:shadow-md transition-shadow ${variantStyles[variant]}`}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-4" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-3 w-20" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`hover:shadow-md transition-shadow ${variantStyles[variant]}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-[--color-muted-foreground]">
          {title}
        </CardTitle>
        <IconComponent className="h-4 w-4 text-[--color-muted-foreground]" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold mb-1 text-[--color-foreground]">
          {formatValue(value)}
        </div>
        {change !== null && (
          <p className={`text-xs flex items-center ${
            change >= 0 ? 'text-[--color-success]' : 'text-[--color-destructive]'
          }`}>
            {change >= 0 ? (
              <TrendingUp className="h-3 w-3 mr-1" />
            ) : (
              <TrendingDown className="h-3 w-3 mr-1" />
            )}
            {Math.abs(change).toFixed(1)}% vs mês anterior
          </p>
        )}
      </CardContent>
    </Card>
  );
};

