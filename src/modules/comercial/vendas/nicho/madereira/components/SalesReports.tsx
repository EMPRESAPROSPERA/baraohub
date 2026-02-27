
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Badge } from "@/core/ui/library/badge";
import { Button } from "@/core/ui/library/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Calendar, FileText, Target, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { useNegocios } from '@/modules/comercial/crm/nicho/madereira/hooks/useNegocios';
import { useAvailableFunnels } from '@/modules/comercial/crm/nicho/madereira/hooks/useAvailableFunnels';
import { useSalesGoals } from '../hooks/useSalesGoals';
import { formatCurrency } from "@/core/ui/utils";

export const SalesReports = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('current-month');
  const [selectedFunnel, setSelectedFunnel] = useState('all');
  
  const { data: deals } = useNegocios();
  const { data: funnels } = useAvailableFunnels();
  const { data: goals } = useSalesGoals('current');

  // Calcular KPIs
  const totalLeads = deals?.length || 0;
  const totalValue = deals?.reduce((sum, deal) => sum + (deal.value || 0), 0) || 0;
  const avgDealValue = totalLeads > 0 ? totalValue / totalLeads : 0;
  
  // Dados por etapa
  const stageData = deals?.reduce((acc, deal) => {
    const stage = deal.stage || 'Sem etapa';
    if (!acc[stage]) {
      acc[stage] = { name: stage, count: 0, value: 0 };
    }
    acc[stage].count++;
    acc[stage].value += deal.value || 0;
    return acc;
  }, {} as Record<string, { name: string; count: number; value: number }>) || {};

  const stageChartData = Object.values(stageData) as Array<{name: string; count: number; value: number}>;

  // Dados por funil
  const funnelData = deals?.reduce((acc, deal) => {
    const funnelName = funnels?.find(f => f.id === deal.funnel_id)?.name || 'Sem funil';
    if (!acc[funnelName]) {
      acc[funnelName] = { name: funnelName, count: 0, value: 0 };
    }
    acc[funnelName].count++;
    acc[funnelName].value += deal.value || 0;
    return acc;
  }, {} as Record<string, { name: string; count: number; value: number }>) || {};

  const funnelChartData = Object.values(funnelData);

  // Cores para os gr�ficos
  const COLORS = ['#8B5CF6', '#A78BFA', '#C4B5FD', '#DDD6FE', '#EDE9FE', '#F3F4F6'];

  // Meta atual
  const currentGoal = goals?.[0];
  const goalProgress = currentGoal ? (currentGoal.current_value / currentGoal.target_value) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground dark:text-foreground">Relat�rios de Vendas</h1>
          <p className="text-muted-foreground dark:text-muted-foreground/80">An�lise completa do desempenho do funil</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="current-month">M�s Atual</SelectItem>
              <SelectItem value="last-month">M�s Passado</SelectItem>
              <SelectItem value="current-quarter">Trimestre Atual</SelectItem>
              <SelectItem value="current-year">Ano Atual</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="mp-glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Leads</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalLeads}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              +12% desde o m�s passado
            </p>
          </CardContent>
        </Card>

        <Card className="mp-glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalValue)}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              +8% desde o m�s passado
            </p>
          </CardContent>
        </Card>

        <Card className="mp-glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket M�dio</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(avgDealValue)}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingDown className="inline h-3 w-3 mr-1" />
              -3% desde o m�s passado
            </p>
          </CardContent>
        </Card>

        <Card className="mp-glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meta do M�s</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {currentGoal ? `${goalProgress.toFixed(0)}%` : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">
              {currentGoal ? 
                `${formatCurrency(currentGoal.current_value)} de ${formatCurrency(currentGoal.target_value)}` :
                'Nenhuma meta definida'
              }
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gr�ficos */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="mp-glass-card">
          <CardHeader>
            <CardTitle>Neg�cios por Etapa</CardTitle>
            <CardDescription>Distribui��o dos leads no funil</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stageChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  formatter={(value: unknown, name: string) => [
                    name === 'count' ? value : formatCurrency(Number(value)),
                    name === 'count' ? 'Quantidade' : 'Valor'
                  ]}
                />
                <Bar dataKey="count" fill="#8B5CF6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="mp-glass-card">
          <CardHeader>
            <CardTitle>Distribui��o por Funil</CardTitle>
            <CardDescription>Leads por funil de vendas</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={funnelChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {funnelChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [value, 'Quantidade']} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabela Detalhada */}
      <Card className="mp-glass-card">
        <CardHeader>
          <CardTitle>Detalhamento por Etapa</CardTitle>
          <CardDescription>An�lise detalhada de cada etapa do funil</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Etapa</th>
                  <th className="text-right p-2">Quantidade</th>
                  <th className="text-right p-2">Valor Total</th>
                  <th className="text-right p-2">Ticket M�dio</th>
                  <th className="text-right p-2">% do Total</th>
                </tr>
              </thead>
              <tbody>
                {stageChartData.map((stage, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-2 font-medium">{stage.name}</td>
                    <td className="text-right p-2">{stage.count}</td>
                    <td className="text-right p-2">{formatCurrency(stage.value)}</td>
                    <td className="text-right p-2">
                      {formatCurrency(stage.count > 0 ? stage.value / stage.count : 0)}
                    </td>
                    <td className="text-right p-2">
                      {totalLeads > 0 ? ((stage.count / totalLeads) * 100).toFixed(1) : 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
