
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { 
  Bar, 
  BarChart, 
  CartesianGrid, 
  Cell, 
  Legend, 
  Line, 
  LineChart, 
  Pie, 
  PieChart, 
  ResponsiveContainer, 
  Tooltip,
  XAxis,
  YAxis 
} from 'recharts';
import { 
  Brain, 
  Calendar, 
  DollarSign, 
  Eye, 
  MousePointer, 
  Target,
  TrendingDown,
  TrendingUp
} from 'lucide-react';
import { useCampaignAnalytics } from '../../hooks/useMarketingCampaignsOptimized';
import { format, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Skeleton } from "@/core/ui/library/skeleton";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { AIAnalysisModal } from './AIAnalysisModal';
import { formatCurrency } from '../../utils/formatters';

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7c7c', '#8dd1e1'];

interface MetricCardProps {
  title: string;
  value: string;
  change?: number;
  icon: React.ReactNode;
  description: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, change, icon, description }) => {
  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="flex items-center space-x-2">
          <p className="text-xs text-muted-foreground">{description}</p>
          {change !== undefined && (
            <Badge variant={isPositive ? "default" : isNegative ? "destructive" : "secondary"}>
              {isPositive && <TrendingUp className="h-3 w-3 mr-1" />}
              {isNegative && <TrendingDown className="h-3 w-3 mr-1" />}
              {Math.abs(change).toFixed(1)}%
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const getPerformanceStatus = (ctr: number, conversionRate: number, cpl: number) => {
  const score = (ctr >= 2 ? 1 : 0) + (conversionRate >= 10 ? 1 : 0) + (cpl <= 50 ? 1 : 0);
  
  if (score >= 2) return { label: 'Excelente', color: 'bg-green-500' };
  if (score === 1) return { label: 'Boa', color: 'bg-yellow-500' };
  return { label: 'Ruim', color: 'bg-red-500' };
};

export function AdvancedAnalytics() {
  const [dateRange] = useState({
    start: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });
  const [showAIModal, setShowAIModal] = useState(false);

  const { 
    data: analytics, 
    isLoading, 
    error, 
    refetch 
  } = useCampaignAnalytics(dateRange);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-[100px]" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-[80px] mb-2" />
                <Skeleton className="h-3 w-[120px]" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-[200px]" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-[200px]" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[300px] w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Erro ao carregar analytics. 
          <Button 
            variant="link" 
            className="p-0 ml-1" 
            onClick={() => refetch()}
          >
            Tentar novamente
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!analytics || !analytics.rawInsights.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Analytics Avançado</CardTitle>
          <CardDescription>
            Nenhum dado encontrado para análise.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Target className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground text-center">
            Sincronize suas campanhas para ver analytics detalhados aqui.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { summary, platformBreakdown, performanceData } = analytics;
  const performance = getPerformanceStatus(summary.overallCTR, summary.overallConversionRate, summary.overallCPL);

  // Dados para gráfico de pizza por canal
  const channelData = Object.entries(platformBreakdown).map(([platform, data]: [string, unknown]) => ({
    name: platform === 'meta' ? 'Facebook/Instagram' : 
          platform === 'google' ? 'Google Ads' : 
          platform === 'organic' ? 'WhatsApp/Orgânico' : platform,
    value: data.leads || 0,
    cost: data.cost || 0
  })).filter(item => item.value > 0);

  return (
    <div className="space-y-6">
      {/* Header com botão de IA */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Analytics Avançado</h2>
          <p className="text-muted-foreground">Análise detalhada de performance das campanhas</p>
        </div>
        <Button onClick={() => setShowAIModal(true)} className="gap-2">
          <Brain className="h-4 w-4" />
          📊 Análise com IA
        </Button>
      </div>

      {/* KPIs Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <MetricCard
          title="Total de Impressões"
          value={summary.totalImpressions.toLocaleString('pt-BR')}
          icon={<Eye className="h-4 w-4 text-muted-foreground" />}
          description="Visualizações das campanhas"
        />
        
        <MetricCard
          title="Total de Cliques"
          value={summary.totalClicks.toLocaleString('pt-BR')}
          icon={<MousePointer className="h-4 w-4 text-muted-foreground" />}
          description={`CTR: ${summary.overallCTR.toFixed(2)}%`}
        />
        
        <MetricCard
          title="Total de Leads"
          value={summary.totalLeads.toLocaleString('pt-BR')}
          icon={<Target className="h-4 w-4 text-muted-foreground" />}
          description={`Conversão: ${summary.overallConversionRate.toFixed(2)}%`}
        />
        
        <MetricCard
          title="Investimento Total"
          value={`R$ ${summary.totalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          icon={<DollarSign className="h-4 w-4 text-muted-foreground" />}
          description={`CPL: R$ ${summary.overallCPL.toFixed(2)}`}
        />
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Performance Geral</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${performance.color}`} />
              <span className="text-2xl font-bold">{performance.label}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Baseado em CTR, conversão e CPL
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Performance Diária */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Diária</CardTitle>
            <CardDescription>
              Evolução de impressões, cliques e leads
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(date) => format(new Date(date), 'dd/MM')}
                />
                <YAxis />
                <Tooltip 
                  labelFormatter={(date) => format(new Date(date), 'dd/MM/yyyy', { locale: ptBR })}
                  formatter={(value, name) => [
                    typeof value === 'number' ? value.toLocaleString('pt-BR') : value,
                    name === 'impressions' ? 'Impressões' :
                    name === 'clicks' ? 'Cliques' :
                    name === 'leads' ? 'Leads' : name
                  ]}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="impressions" 
                  stroke="#8884d8" 
                  name="Impressões"
                  strokeWidth={2}
                />
                <Line 
                  type="monotone" 
                  dataKey="clicks" 
                  stroke="#82ca9d" 
                  name="Cliques"
                  strokeWidth={2}
                />
                <Line 
                  type="monotone" 
                  dataKey="leads" 
                  stroke="#ffc658" 
                  name="Leads"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Gráfico de Distribuição por Canal */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Canal</CardTitle>
            <CardDescription>
              Leads gerados por cada plataforma
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={channelData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {channelData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => [`${value} leads`, 'Leads']}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabela Detalhada por Dia */}
      <Card>
        <CardHeader>
          <CardTitle>Detalhamento Diário</CardTitle>
          <CardDescription>
            Performance detalhada por data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Data</th>
                  <th className="text-right p-2">Impressões</th>
                  <th className="text-right p-2">Cliques</th>
                  <th className="text-right p-2">Leads</th>
                  <th className="text-right p-2">Gasto</th>
                  <th className="text-right p-2">CTR</th>
                  <th className="text-right p-2">CPL</th>
                </tr>
              </thead>
              <tbody>
                {performanceData.map((row, index) => {
                  const ctr = row.impressions > 0 ? (row.clicks / row.impressions) * 100 : 0;
                  const cpl = row.leads > 0 ? row.cost / row.leads : 0;
                  
                  return (
                    <tr key={index} className="border-b hover:bg-muted/50">
                      <td className="p-2">
                        {format(new Date(row.date), 'dd/MM/yyyy', { locale: ptBR })}
                      </td>
                      <td className="text-right p-2">{row.impressions.toLocaleString('pt-BR')}</td>
                      <td className="text-right p-2">{row.clicks.toLocaleString('pt-BR')}</td>
                      <td className="text-right p-2">{row.leads.toLocaleString('pt-BR')}</td>
                      <td className="text-right p-2">
                        {formatCurrency(row.cost)}
                      </td>
                      <td className="text-right p-2">{ctr.toFixed(2)}%</td>
                      <td className="text-right p-2">R$ {cpl.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modal de IA */}
      <AIAnalysisModal 
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        analyticsData={analytics}
      />
    </div>
  );
}
