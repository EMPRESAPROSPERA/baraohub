/**
 * KpiCard - Componente para exibir um KPI com valor, trend e ícone
 * Adaptado para o design system do Baron Hub
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from "@/core/ui/utils";

interface KpiCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  trend?: {
    value: number;
    direction: 'up' | 'down' | 'neutral';
    previousValue?: number;
  };
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger';
  format?: 'number' | 'duration' | 'percentage';
  children?: React.ReactNode;
}

export function KpiCard({
  title,
  value,
  subtitle,
  trend,
  icon,
  onClick,
  className,
  variant = 'default',
  format = 'number',
  children
}: KpiCardProps) {
  
  const formatValue = (val: number | string): string => {
    if (typeof val === 'string') return val;
    
    switch (format) {
      case 'duration':
        if (val < 60) return `${val}s`;
        const minutes = Math.floor(val / 60);
        const seconds = val % 60;
        if (minutes >= 60) {
          const hours = Math.floor(minutes / 60);
          const mins = minutes % 60;
          return `${hours}h ${mins}m`;
        }
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
      case 'percentage':
        return `${val.toFixed(1)}%`;
      case 'number':
      default:
        return val.toLocaleString('pt-BR');
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'success':
        return {
          card: 'bg-green-50/80 dark:bg-green-900/20 border-green-200/50 dark:border-green-700/50 hover:bg-green-100/80 dark:hover:bg-green-900/30',
          title: 'text-green-700 dark:text-green-300',
          value: 'text-green-800 dark:text-green-200',
          icon: 'text-green-600 dark:text-green-400'
        };
      case 'warning':
        return {
          card: 'bg-yellow-50/80 dark:bg-yellow-900/20 border-yellow-200/50 dark:border-yellow-700/50 hover:bg-yellow-100/80 dark:hover:bg-yellow-900/30',
          title: 'text-yellow-700 dark:text-yellow-300',
          value: 'text-yellow-800 dark:text-yellow-200',
          icon: 'text-yellow-600 dark:text-yellow-400'
        };
      case 'danger':
        return {
          card: 'bg-red-50/80 dark:bg-red-900/20 border-red-200/50 dark:border-red-700/50 hover:bg-red-100/80 dark:hover:bg-red-900/30',
          title: 'text-red-700 dark:text-red-300',
          value: 'text-red-800 dark:text-red-200',
          icon: 'text-red-600 dark:text-red-400'
        };
      case 'default':
      default:
        return {
          card: 'bg-white/80 dark:bg-slate-800/50 border-slate-200/50 dark:border-slate-700/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/70',
          title: 'text-slate-600 dark:text-slate-300',
          value: 'text-blue-600 dark:text-purple-300',
          icon: 'text-blue-500 dark:text-purple-400'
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
        <div className={cn(styles.value, "text-4xl font-bold mb-2 leading-tight")}>
          {formatValue(value)}
          {format === 'duration' && typeof value === 'number' && value >= 3600 && (
            <span className="text-lg ml-1">h</span>
          )}
        </div>

        {/* Linha divisória sutil */}
        <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-300 dark:via-slate-600 to-transparent mb-3" />

        {/* Trend e Subtitle */}
        <div className="flex items-center justify-between text-sm">
          {subtitle && (
            <span className="text-slate-500 dark:text-slate-400 text-xs">
              {subtitle}
            </span>
          )}
          
          {trend && (
            <div className="flex items-center gap-1">
              {getTrendIcon()}
              <span className={cn(getTrendColor(), "text-xs font-medium")}>
                {trend.direction === 'neutral' ? '0%' : `${Math.abs(trend.value)}%`}
              </span>
            </div>
          )}
        </div>

        {/* Conteúdo adicional (ex: breakdown de canais) */}
        {children && (
          <div className="mt-3 pt-3 border-t border-slate-200/50 dark:border-slate-700/50">
            {children}
          </div>
        )}

        {/* Indicador de valor anterior */}
        {trend?.previousValue !== undefined && (
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-500">
            Anterior: {formatValue(trend.previousValue)}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
