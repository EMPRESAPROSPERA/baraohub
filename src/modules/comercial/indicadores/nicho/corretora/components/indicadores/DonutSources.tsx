/**
 * DonutSources - Componente para exibir gráfico de donut de fontes de lead
 * Adaptado para o design system do Baron Hub
 */

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface SourceData {
  name: string;
  value: number;
  color?: string;
}

interface DonutSourcesProps {
  data: SourceData[];
}

export function DonutSources({ data }: DonutSourcesProps) {
  // Cores padrão para diferentes tipos de fonte
  const getDefaultColors = () => [
    '#10B981', // green-500 - WhatsApp
    '#3B82F6', // blue-500 - Site
    '#8B5CF6', // violet-500 - Orgânico
    '#F59E0B', // amber-500 - Pago
    '#EF4444', // red-500 - Indicação
    '#6B7280', // gray-500 - Outros
    '#EC4899', // pink-500 - Social
    '#14B8A6', // teal-500 - Email
  ];

  const colors = getDefaultColors();

  // Adicionar cores aos dados se não existirem
  const dataWithColors = data.map((item, index) => ({
    ...item,
    color: item.color || colors[index % colors.length]
  }));

  // Verificar se há dados suficientes
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-slate-400">
        <div className="w-16 h-16 rounded-full border-4 border-slate-600 border-dashed mb-3" />
        <div className="text-sm font-medium">Dados insuficientes</div>
        <div className="text-xs mt-1">Nenhuma fonte de lead encontrada</div>
      </div>
    );
  }

  if (data.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-slate-400">
        <div className="w-16 h-16 rounded-full border-4 border-slate-600 border-dashed mb-3" />
        <div className="text-sm font-medium">Dados insuficientes</div>
        <div className="text-xs mt-1">Mínimo 2 fontes para exibir gráfico</div>
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);

  // Componente customizado para tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const percentage = ((data.value / total) * 100).toFixed(1);
      
      return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-lg">
          <div className="text-slate-300 font-medium">{data.name}</div>
          <div className="text-slate-400 text-sm">
            {data.value.toLocaleString('pt-BR')} leads ({percentage}%)
          </div>
        </div>
      );
    }
    return null;
  };

  // Componente customizado para legenda
  const CustomLegend = ({ payload }: any) => {
    return (
      <div className="mt-4 space-y-1">
        {payload.map((entry: any, index: number) => {
          const percentage = ((entry.payload.value / total) * 100).toFixed(1);
          return (
            <div key={index} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-slate-300">{entry.value}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <span>{entry.payload.value}</span>
                <span>({percentage}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full h-64 relative">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={dataWithColors}
            cx="50%"
            cy="45%"
            innerRadius={45}
            outerRadius={75}
            paddingAngle={2}
            dataKey="value"
          >
            {dataWithColors.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.color}
                stroke={entry.color}
                strokeWidth={2}
                className="hover:opacity-80 transition-opacity cursor-pointer"
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            content={<CustomLegend />}
            verticalAlign="bottom"
            height={80}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Valor total no centro */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <div className="text-2xl font-bold text-purple-300">
            {total.toLocaleString('pt-BR')}
          </div>
          <div className="text-xs text-slate-400">
            Total
          </div>
        </div>
      </div>
    </div>
  );
}

