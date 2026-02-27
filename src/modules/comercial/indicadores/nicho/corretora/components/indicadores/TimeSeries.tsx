/**
 * TimeSeries - Componente para exibir séries temporais de indicadores
 * Adaptado para o design system do Baron Hub
 */

import React, { useState } from 'react';
import { Area, AreaChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/core/ui/library/button';
import { Badge } from '@/core/ui/library/badge';
import { BarChart3, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TimeSeriesDataPoint {
  date: string;
  mensagens: number;
  conversas: number;
  respostas: number;
  taxa_resposta: number;
}

interface TimeSeriesProps {
  data: TimeSeriesDataPoint[];
}

export function TimeSeries({ data }: TimeSeriesProps) {
  const [chartType, setChartType] = useState<'line' | 'area'>('area');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([
    'mensagens', 
    'conversas'
  ]);

  const metrics = [
    { key: 'mensagens', label: 'Mensagens', color: '#3B82F6' }, // blue
    { key: 'conversas', label: 'Conversas', color: '#10B981' }, // green
    { key: 'respostas', label: 'Respostas', color: '#8B5CF6' }, // violet
    { key: 'taxa_resposta', label: 'Taxa Resposta (%)', color: '#F59E0B' }, // amber
  ];

  // Processar dados para exibição
  const processedData = data.map(item => ({
    ...item,
    date_formatted: format(new Date(item.date), 'dd/MM', { locale: ptBR }),
    date_full: format(new Date(item.date), 'dd/MM/yyyy', { locale: ptBR }),
  }));

  const toggleMetric = (metricKey: string) => {
    setSelectedMetrics(prev => 
      prev.includes(metricKey)
        ? prev.filter(m => m !== metricKey)
        : [...prev, metricKey]
    );
  };

  // Tooltip customizado
  const CustomTooltip = ({ active, payload, label }: unknown) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-lg">
          <div className="text-slate-300 font-medium mb-2">{label}</div>
          {payload.map((entry: unknown, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-slate-300">{entry.name}</span>
              </div>
              <span className="text-slate-400 font-medium">
                {entry.name === 'Taxa Resposta (%)' 
                  ? `${entry.value.toFixed(1)}%`
                  : entry.value.toLocaleString('pt-BR')
                }
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <TrendingUp className="w-12 h-12 mb-3 opacity-50" />
        <div className="text-sm font-medium">Dados insuficientes</div>
        <div className="text-xs mt-1">Nenhum dado temporal encontrado</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controles */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant={chartType === 'area' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setChartType('area')}
            className="h-7 px-3 text-xs"
          >
            <BarChart3 className="w-3 h-3 mr-1" />
            Área
          </Button>
          <Button
            variant={chartType === 'line' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setChartType('line')}
            className="h-7 px-3 text-xs"
          >
            <TrendingUp className="w-3 h-3 mr-1" />
            Linha
          </Button>
        </div>

        {/* Seletor de Métricas */}
        <div className="flex items-center gap-1 flex-wrap">
          {metrics.map(metric => (
            <Badge
              key={metric.key}
              variant={selectedMetrics.includes(metric.key) ? 'default' : 'outline'}
              className={`cursor-pointer h-6 px-2 text-xs transition-colors ${
                selectedMetrics.includes(metric.key)
                  ? 'bg-slate-600 text-white'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
              onClick={() => toggleMetric(metric.key)}
            >
              <div 
                className="w-2 h-2 rounded-full mr-1"
                style={{ backgroundColor: metric.color }}
              />
              {metric.label}
            </Badge>
          ))}
        </div>
      </div>

      {/* Gráfico */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === 'area' ? (
            <AreaChart data={processedData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <defs>
                {metrics.map(metric => (
                  <linearGradient key={metric.key} id={`gradient-${metric.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={metric.color} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={metric.color} stopOpacity={0.05}/>
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="date_formatted" 
                stroke="#9CA3AF"
                fontSize={12}
              />
              <YAxis 
                stroke="#9CA3AF"
                fontSize={12}
              />
              <Tooltip content={<CustomTooltip />} />
              {metrics.map(metric => (
                selectedMetrics.includes(metric.key) && (
                  <Area
                    key={metric.key}
                    type="monotone"
                    dataKey={metric.key}
                    name={metric.label}
                    stroke={metric.color}
                    fill={`url(#gradient-${metric.key})`}
                    strokeWidth={2}
                  />
                )
              ))}
            </AreaChart>
          ) : (
            <LineChart data={processedData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="date_formatted" 
                stroke="#9CA3AF"
                fontSize={12}
              />
              <YAxis 
                stroke="#9CA3AF"
                fontSize={12}
              />
              <Tooltip content={<CustomTooltip />} />
              {metrics.map(metric => (
                selectedMetrics.includes(metric.key) && (
                  <Line
                    key={metric.key}
                    type="monotone"
                    dataKey={metric.key}
                    name={metric.label}
                    stroke={metric.color}
                    strokeWidth={2}
                    dot={{ fill: metric.color, strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, stroke: metric.color, strokeWidth: 2 }}
                  />
                )
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Resumo Estatístico */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-700/50">
        {metrics.map(metric => {
          if (!selectedMetrics.includes(metric.key)) return null;
          
          const values = processedData.map(d => d[metric.key as keyof TimeSeriesDataPoint] as number);
          const total = values.reduce((sum, val) => sum + val, 0);
          const average = values.length > 0 ? total / values.length : 0;
          const max = Math.max(...values);
          
          return (
            <div key={metric.key} className="text-center">
              <div className="text-xs text-slate-400 mb-1">{metric.label}</div>
              <div className="text-sm font-medium text-slate-300">
                Média: {metric.key === 'taxa_resposta' ? `${average.toFixed(1)}%` : average.toFixed(0)}
              </div>
              <div className="text-xs text-slate-500">
                Máx: {metric.key === 'taxa_resposta' ? `${max.toFixed(1)}%` : max.toLocaleString('pt-BR')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

