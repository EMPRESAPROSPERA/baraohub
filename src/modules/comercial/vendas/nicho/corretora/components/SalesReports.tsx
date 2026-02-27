/**
 * Relatórios de Vendas - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Badge } from '@/core/ui/library/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FileText, TrendingUp, Users } from 'lucide-react';
import { useSalesGoals } from '../hooks/useSalesGoals';
import { formatCurrency } from '../utils/formatters';

export const SalesReports = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('current-month');
  const { data: goals } = useSalesGoals('current');

  // Meta atual
  const currentGoal = goals?.[0];
  const goalProgress = currentGoal ? (currentGoal.current_value / currentGoal.target_value) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[--color-foreground]">Relatórios de Vendas</h1>
          <p className="text-[--color-muted-foreground]">Análise completa do desempenho do funil</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="current-month">Mês Atual</SelectItem>
              <SelectItem value="last-month">Mês Passado</SelectItem>
              <SelectItem value="current-quarter">Trimestre Atual</SelectItem>
              <SelectItem value="current-year">Ano Atual</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[--color-foreground]">Total de Leads</CardTitle>
            <Users className="h-4 w-4 text-[--color-muted-foreground]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[--color-foreground]">0</div>
            <p className="text-xs text-[--color-muted-foreground]">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              Dados serão carregados
            </p>
          </CardContent>
        </Card>

        <Card className="bg-[--color-card] border-[--color-border]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-[--color-foreground]">Valor Total</CardTitle>
            <FileText className="h-4 w-4 text-[--color-muted-foreground]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[--color-foreground]">{formatCurrency(0)}</div>
            <p className="text-xs text-[--color-muted-foreground]">
              Dados serão carregados
            </p>
          </CardContent>
        </Card>

        {currentGoal && (
          <Card className="bg-[--color-card] border-[--color-border]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-[--color-foreground]">Meta Atual</CardTitle>
              <Badge className={goalProgress >= 100 ? 'bg-[--color-success]' : 'bg-[--color-warning]'}>
                {goalProgress.toFixed(1)}%
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[--color-foreground]">
                {formatCurrency(currentGoal.current_value)}
              </div>
              <p className="text-xs text-[--color-muted-foreground]">
                de {formatCurrency(currentGoal.target_value)}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Gráficos placeholder */}
      <Card className="bg-[--color-card] border-[--color-border]">
        <CardHeader>
          <CardTitle className="text-[--color-foreground]">Gráficos de Desempenho</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-[--color-muted-foreground]">
            Gráficos serão implementados aqui
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

