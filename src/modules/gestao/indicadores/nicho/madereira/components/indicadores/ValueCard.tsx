import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from "@/core/ui/utils";

interface ValueCardProps {
  title: string;
  value: number; // Valor monet�rio em centavos
  count: number; // Quantidade de itens
  trend?: {
    value: number;
    direction: 'up' | 'down' | 'neutral';
    previousValue?: number;
    previousCount?: number;
  };
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

export function ValueCard({
  title,
  value,
  count,
  trend,
  icon,
  onClick,
  className,
  variant = 'default'
}: ValueCardProps) {
  
  const formatCurrency = (val: number): string => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(val / 100); // Convertendo centavos para reais
  };

  const formatCount = (val: number): string => {
    return val.toLocaleString('pt-BR');
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'success':
        return {
          card: 'bg-green-50/80 dark:bg-green-900/20 border-green-200/50 dark:border-green-700/50 hover:bg-green-100/80 dark:hover:bg-green-900/30',
          title: 'text-green-700 dark:text-green-300',
          value: 'text-green-800 dark:text-green-200',
          count: 'text-green-700 dark:text-green-300',
          icon: 'text-green-600 dark:text-green-400'
        };
      case 'warning':
        return {
          card: 'bg-yellow-50/80 dark:bg-yellow-900/20 border-yellow-200/50 dark:border-yellow-700/50 hover:bg-yellow-100/80 dark:hover:bg-yellow-900/30',
          title: 'text-yellow-700 dark:text-yellow-300',
          value: 'text-yellow-800 dark:text-yellow-200',
          count: 'text-yellow-700 dark:text-yellow-300',
          icon: 'text-yellow-600 dark:text-yellow-400'
        };
      case 'danger':
        return {
          card: 'bg-red-50/80 dark:bg-red-900/20 border-red-200/50 dark:border-red-700/50 hover:bg-red-100/80 dark:hover:bg-red-900/30',
          title: 'text-red-700 dark:text-red-300',
          value: 'text-red-800 dark:text-red-200',
          count: 'text-red-700 dark:text-red-300',
          icon: 'text-red-600 dark:text-red-400'
        };
      case 'default':
      default:
        return {
          card: 'bg-white/80 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/70',
          title: 'text-muted-foreground dark:text-muted-foreground/80 dark:text-slate-300',
          value: 'text-indigo-600 dark:text-indigo-300',
          count: 'text-indigo-500 dark:text-indigo-400',
          icon: 'text-indigo-500 dark:text-indigo-400'
        };
    }
  };

  const styles = getVariantStyles();

  const getTrendIcon = () => {
    if (!trend) return null;
    
    switch (trend.direction) {
      case 'up':
        return <TrendingUp className="w-4 h-4 text-green-400" />;
      case 'down':
        return <TrendingDown className="w-4 h-4 text-red-400" />;
      case 'neutral':
      default:
        return <Minus className="w-4 h-4 text-slate-400" />;
    }
  };

  const getTrendColor = () => {
    if (!trend) return 'text-slate-400';
    
    switch (trend.direction) {
      case 'up':
        return 'text-green-400';
      case 'down':
        return 'text-red-400';
      case 'neutral':
      default:
        return 'text-slate-400';
    }
  };

  const getAbbreviatedValue = (val: number): { value: string; suffix: string } => {
    if (val >= 1000000) {
      return {
        value: (val / 1000000).toFixed(1),
        suffix: 'M'
      };
    } else if (val >= 1000) {
      return {
        value: (val / 1000).toFixed(1),
        suffix: 'K'
      };
    }
    return {
      value: (val / 100).toFixed(0),
      suffix: ''
    };
  };

  const abbreviated = getAbbreviatedValue(value);

  return (
    <Card 
      className={cn(
        styles.card,
        'transition-all duration-200 cursor-pointer transform hover:scale-105 hover:shadow-lg',
        className
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <CardTitle className={cn(styles.title, "text-xs font-semibold tracking-wide uppercase")}>
            {title}
          </CardTitle>
          {icon && (
            <div className={styles.icon}>
              {icon}
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        {/* Valor Principal */}
        <div className="mb-2">
          <div className={cn(styles.value, "text-4xl font-bold leading-tight")}>
            R$ {abbreviated.value}
            {abbreviated.suffix && (
              <span className="text-lg ml-1">{abbreviated.suffix}</span>
            )}
          </div>
          
          {/* Contagem */}
          <div className={cn(styles.count, "text-sm font-medium mt-1")}>
            {formatCount(count)} item{count !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Linha divis�ria sutil */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-300 dark:via-slate-600 to-transparent mb-3" />

        {/* Informa��es adicionais */}
        <div className="space-y-2">
          {/* Valor completo para refer�ncia */}
          {value >= 100000 && (
            <div className="text-xs text-muted-foreground dark:text-muted-foreground/70 dark:text-muted-foreground dark:text-muted-foreground/70">
              Total: {formatCurrency(value)}
            </div>
          )}

          {/* Trend */}
          {trend && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                {getTrendIcon()}
                <span className={cn(getTrendColor(), "text-xs font-medium")}>
                  {trend.direction === 'neutral' ? '0%' : `${Math.abs(trend.value)}%`}
                </span>
              </div>
              
              {/* Valores anteriores */}
              {(trend.previousValue !== undefined || trend.previousCount !== undefined) && (
                <div className="text-xs text-muted-foreground dark:text-muted-foreground/70 dark:text-muted-foreground dark:text-muted-foreground/70">
                  {trend.previousCount !== undefined && (
                    <span>Ant: {formatCount(trend.previousCount)}</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Ticket m�dio */}
          {count > 0 && (
            <div className="flex justify-between items-center text-xs">
              <span className="text-muted-foreground dark:text-muted-foreground/70 dark:text-slate-400">Ticket m�dio:</span>
              <span className={styles.count}>
                {formatCurrency(value / count)}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
