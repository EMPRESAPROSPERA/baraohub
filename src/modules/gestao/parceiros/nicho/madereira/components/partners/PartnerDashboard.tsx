import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, FileText, Users, Calendar, AlertTriangle } from 'lucide-react';
import { usePartners, usePartnerPerformance } from '@/modules/gestao/parceiros/nicho/madereira/hooks/usePartners';
import { formatCurrency } from '../../utils/formatters';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--muted))'];

export const PartnerDashboard = () => {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState('all');
  
  const { data: partners } = usePartners();
  const { data: performance } = usePartnerPerformance();

  // Dados simulados baseados no Power BI
  const kpiData = {
    totalProduction: 1205163.14,
    totalContracts: 9,
    ranking: 1,
    commissionData: {
      efectivada: 85420.50,
      pendente: 23150.00,
      atrasada: 12500.00
    }
  };

  const creditsByMonth = [
    { month: 'Jan', value: 409356.17, contracts: 2 },
    { month: 'Mai', value: 674672.70, contracts: 5 },
    { month: 'Jul', value: 121634.27, contracts: 2 }
  ];

  const productTypes = [
    { name: 'Automóvel', value: 121634.27, percentage: 10.09 },
    { name: 'Imóvel', value: 1083528.87, percentage: 89.91 }
  ];

  const contractSituation = [
    { status: 'Em Dia', count: 6, percentage: 66.7 },
    { status: 'Quitado', count: 2, percentage: 22.2 },
    { status: 'Cancelado', count: 1, percentage: 11.1 }
  ];

  return (
    <div className="space-y-6">
      {/* Header com Filtros */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Performance de Vendas
          </h1>
          <p className="text-muted-foreground mt-1">Dashboard do Parceiro</p>
        </div>
        
        <div className="flex gap-4">
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Mês" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="1">Janeiro</SelectItem>
              <SelectItem value="5">Maio</SelectItem>
              <SelectItem value="7">Julho</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-primary/10 via-background to-background shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
          <CardHeader className="relative">
            <CardTitle className="text-sm font-medium text-muted-foreground">Valor do Crédito Prod.</CardTitle>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold text-primary">
                {formatCurrency(kpiData.totalProduction)}
              </span>
            </div>
          </CardHeader>
        </Card>

        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-secondary/10 via-background to-background shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-secondary/5 to-transparent" />
          <CardHeader className="relative">
            <CardTitle className="text-sm font-medium text-muted-foreground">Num Contratos</CardTitle>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-secondary" />
              <span className="text-2xl font-bold text-secondary">
                {kpiData.totalContracts}
              </span>
            </div>
          </CardHeader>
        </Card>

        <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-accent/10 via-background to-background shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent" />
          <CardHeader className="relative">
            <CardTitle className="text-sm font-medium text-muted-foreground">Ranking</CardTitle>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-accent" />
              <span className="text-2xl font-bold text-accent">
                #{kpiData.ranking}
              </span>
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Gráficos e Análises */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Créditos e Contratos por Mês */}
        <Card className="shadow-2xl border-0 bg-gradient-to-br from-background via-background/80 to-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5" />
              Créditos e Contratos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={creditsByMonth}>
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip 
                    formatter={(value, name) => [
                      name === 'value' ? formatCurrency(value as number) : value,
                      name === 'value' ? 'Valor' : 'Contratos'
                    ]}
                  />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Tipos de Produto */}
        <Card className="shadow-2xl border-0 bg-gradient-to-br from-background via-background/80 to-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Tipos de Produto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={productTypes}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {productTypes.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value as number)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {productTypes.map((type, index) => (
                <div key={type.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-sm">{type.name}</span>
                  </div>
                  <span className="text-sm font-medium">{type.percentage}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comissões e Situação */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Comissões */}
        <Card className="shadow-2xl border-0 bg-gradient-to-br from-background via-background/80 to-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Comissões
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                <div>
                  <p className="text-sm text-muted-foreground">Efectivada</p>
                  <p className="text-xl font-bold text-green-600">
                    {formatCurrency(kpiData.commissionData.efectivada)}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
              
              <div className="flex items-center justify-between p-4 rounded-lg bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800">
                <div>
                  <p className="text-sm text-muted-foreground">Pendente</p>
                  <p className="text-xl font-bold text-yellow-600">
                    {formatCurrency(kpiData.commissionData.pendente)}
                  </p>
                </div>
                <Calendar className="h-8 w-8 text-yellow-600" />
              </div>
              
              <div className="flex items-center justify-between p-4 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800">
                <div>
                  <p className="text-sm text-muted-foreground">Atrasada</p>
                  <p className="text-xl font-bold text-red-600">
                    {formatCurrency(kpiData.commissionData.atrasada)}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Situação dos Contratos */}
        <Card className="shadow-2xl border-0 bg-gradient-to-br from-background via-background/80 to-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Situação dos Contratos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {contractSituation.map((situation, index) => (
                <div key={situation.status} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{situation.status}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{situation.count}</span>
                      <Badge variant="secondary">{situation.percentage}%</Badge>
                    </div>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="h-2 rounded-full bg-gradient-to-r from-primary to-primary/60" 
                      style={{ width: `${situation.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Vendedores */}
      <Card className="shadow-2xl border-0 bg-gradient-to-br from-primary/5 via-background to-background">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Top Vendedores
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Corretor</th>
                  <th className="text-left p-2">Produção R$</th>
                  <th className="text-left p-2">Qtd</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-primary/10 rounded-lg">
                  <td className="p-2 font-medium">FILIPE</td>
                  <td className="p-2">{formatCurrency(1205163.14)}</td>
                  <td className="p-2">9</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};