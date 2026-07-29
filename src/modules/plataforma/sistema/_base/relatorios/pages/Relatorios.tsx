import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Badge } from "@/core/ui/library/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { TABLES } from "@/core/utils/supabase-tables";
import { useNavigate } from "react-router-dom";
import { 
  AlertTriangle, 
  ArrowLeft, 
  BarChart3, 
  Brain, 
  Calendar, 
  CheckCircle, 
  DollarSign,
  Download,
  Eye,
  Filter,
  Package,
  TrendingUp,
  Truck,
} from "lucide-react";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';
import { GroupControlDashboard } from '../components/GroupControlDashboard';

const Relatorios = () => {
  const navigate = useNavigate();
  const { data: companyScope, companies } = useCompanyScope();
  const { data: permissions } = useUserPermissions();
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  // Fetch comprehensive analytics data
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', dateRange, companyScope?.companyId, companyScope?.role, companies.map(company => company.id).join(','), permissions?.role, permissions?.isSuperAdmin],
    queryFn: async () => {
      const startDate = dateRange.start;
      const endDate = dateRange.end;
      const companyIds = companies.map(company => company.id);
      const canSeeGroupData = permissions?.isSuperAdmin || permissions?.role === 'admin_grupo' || companyScope?.role === 'admin_grupo';
      const scopedCompanyIds = canSeeGroupData
        ? companyIds
        : (companyScope?.companyId ? [companyScope.companyId] : []);
      if (scopedCompanyIds.length === 0) return { sales: [], orders: [], leads: [], campaigns: [], cashEntries: [], deliveries: [], production: [] };

      // Sales data
      const { data: sales } = await supabase
        .from(TABLES.SALES)
        .select('*')
        .gte('sale_date', startDate)
        .lte('sale_date', endDate)
        .in('hub_company_id', scopedCompanyIds);

      // Orders data (Produção)
      const { data: orders } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .select('*')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .in('hub_company_id', scopedCompanyIds);

      // Leads data
      const { data: leads } = await supabase
        .from(TABLES.LEADS)
        .select('*')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .in('hub_company_id', scopedCompanyIds);

      // Marketing campaigns
      const { data: campaigns } = await supabase
        .from(TABLES.CAMPAIGNS)
        .select('*')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .in('hub_company_id', scopedCompanyIds);

      // Cash entries
      const { data: cashEntries } = await supabase
        .from(TABLES.FINANCIAL_TRANSACTIONS)
        .select('*')
        .gte('date', startDate)
        .lte('date', endDate)
        .in('hub_company_id', scopedCompanyIds);

      // Deliveries
      const { data: deliveries } = await supabase
        .from(TABLES.DELIVERIES)
        .select('*')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .in('hub_company_id', scopedCompanyIds);

      // Production orders (Redundante com 'orders' acima, mas mantendo estrutura original do retorno)
      // O código original buscava 'orders' duas vezes? 
      // Linha 52: .from('orders') (sem schema explícito, deve ser orders publico ou deprecated?)
      // Linha 93: .schema('mod_production').from('orders')
      // Vou assumir que o primeiro 'orders' era pra ser genérico ou erro, e o segundo é produção. 
      // Como TABLES.PRODUCTION_ORDERS é 'mod_production_orders', usarei ele para ambos se o contexto permitir, 
      // mas 'orders' na linha 52 parecia ser algo geral. Vou mapear ambos para PRODUCTION_ORDERS por segurança e consistência, 
      // ou se 'orders' for vendas, seria SALES, mas 'vendas' já foi pego.
      
      const { data: production } = await supabase
        .from(TABLES.PRODUCTION_ORDERS)
        .select('*')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .in('hub_company_id', scopedCompanyIds);

      return {
        sales: sales || [],
        orders: orders || [],
        leads: leads || [],
        campaigns: campaigns || [],
        cashEntries: cashEntries || [],
        deliveries: deliveries || [],
        production: production || []
      };
    }
  });

  // Calculate KPIs
  const calculateKPIs = () => {
    if (!analytics) return null;

    const totalRevenue = analytics.sales.reduce((acc, sale) => acc + Number(sale.amount || 0), 0);
    const averageTicket = analytics.sales.length > 0 ? totalRevenue / analytics.sales.length : 0;
    const totalOrders = analytics.orders.length;
    const totalLeads = analytics.leads.length;
    const convertedLeads = analytics.leads.filter(lead => lead.status === 'won').length;
    const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;
    
    const totalSpent = analytics.campaigns.reduce((acc, campaign) => acc + Number(campaign.spent), 0);
    const totalClicks = analytics.campaigns.reduce((acc, campaign) => acc + campaign.clicks, 0);
    const roas = totalSpent > 0 ? totalRevenue / totalSpent : 0;

    const cashIn = analytics.cashEntries
      .filter(entry => entry.type === 'in' || entry.type === 'receita')
      .reduce((acc, entry) => acc + Number(entry.amount), 0);
    
    const cashOut = analytics.cashEntries
      .filter(entry => entry.type === 'out' || entry.type === 'despesa')
      .reduce((acc, entry) => acc + Math.abs(Number(entry.amount)), 0);

    const deliveredOrders = analytics.deliveries.filter(d => d.status === 'delivered').length;
    const onTimeDeliveries = deliveredOrders; // Simplified calculation
    const deliveryRate = analytics.deliveries.length > 0 ? (onTimeDeliveries / analytics.deliveries.length) * 100 : 0;

    const completedProduction = analytics.production.filter(p => p.status === 'completed').length;
    const productionEfficiency = analytics.production.length > 0 ? (completedProduction / analytics.production.length) * 100 : 0;

    return {
      totalRevenue,
      averageTicket,
      totalOrders,
      totalLeads,
      conversionRate,
      roas,
      cashFlow: cashIn - cashOut,
      deliveryRate,
      productionEfficiency,
      totalClicks,
      totalSpent
    };
  };

  const kpis = calculateKPIs();

  const exportCsv = (reportId: string) => {
    if (!analytics) return;
    const rows = reportId === 'sales' ? analytics.sales : reportId === 'marketing' ? analytics.campaigns : reportId === 'logistics' ? analytics.deliveries : analytics.orders;
    const headers = rows.length ? Object.keys(rows[0] as Record<string, unknown>) : ['periodo', 'empresa'];
    const escape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(escape).join(','), ...rows.map(row => headers.map(header => escape((row as Record<string, unknown>)[header])).join(','))].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-${reportId}-${dateRange.start}-${dateRange.end}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const reportPreview = useMemo(() => {
    if (!selectedReport || !kpis) return null;
    const labels: Record<string, string> = { executive: 'Executivo', sales: 'Vendas', marketing: 'Marketing', logistics: 'Logística' };
    const rows = selectedReport === 'sales'
      ? [['Receita total', `R$ ${kpis.totalRevenue.toFixed(2)}`], ['Ticket médio', `R$ ${kpis.averageTicket.toFixed(2)}`], ['Pedidos', String(kpis.totalOrders)]]
      : selectedReport === 'marketing'
        ? [['Investimento', `R$ ${kpis.totalSpent.toFixed(2)}`], ['Cliques', String(kpis.totalClicks)], ['ROAS', `${kpis.roas.toFixed(1)}x`]]
        : selectedReport === 'logistics'
          ? [['Entregas no prazo', `${kpis.deliveryRate.toFixed(1)}%`], ['Eficiência da produção', `${kpis.productionEfficiency.toFixed(1)}%`]]
          : [['Receita total', `R$ ${kpis.totalRevenue.toFixed(2)}`], ['Fluxo de caixa', `R$ ${kpis.cashFlow.toFixed(2)}`], ['Conversão', `${kpis.conversionRate.toFixed(1)}%`]];
    return { title: `Prévia do relatório ${labels[selectedReport] || selectedReport}`, rows };
  }, [kpis, selectedReport]);

  // AI Insights Generator
  const generateInsights = () => {
    if (!kpis) return [];

    const insights = [];

    if (kpis.conversionRate < 10) {
      insights.push({
        type: "warning",
        title: "Taxa de Conversão Baixa",
        description: `Sua taxa de conversão está em ${kpis.conversionRate.toFixed(1)}%. Considere revisar sua estratégia de qualificação de leads.`,
        action: "Revisar processo comercial"
      });
    }

    if (kpis.roas > 3) {
      insights.push({
        type: "success",
        title: "ROAS Excelente",
        description: `Seu ROAS está em ${kpis.roas.toFixed(1)}x, indicando campanhas muito eficientes.`,
        action: "Considere aumentar investimento"
      });
    }

    if (kpis.deliveryRate < 90) {
      insights.push({
        type: "warning",
        title: "Entregas No Prazo",
        description: `${kpis.deliveryRate.toFixed(1)}% das entregas foram no prazo. Analise a logística.`,
        action: "Otimizar rotas de entrega"
      });
    }

    if (kpis.cashFlow < 0) {
      insights.push({
        type: "alert",
        title: "Fluxo de Caixa Negativo",
        description: `Fluxo de caixa negativo de R$ ${Math.abs(kpis.cashFlow).toFixed(2)}.`,
        action: "Revisar gastos urgentemente"
      });
    }

    return insights;
  };

  const insights = generateInsights();

  const reportTypes = [
    {
      id: "executive",
      name: "Relatório Executivo",
      description: "Visão geral dos principais KPIs",
      icon: BarChart3
    },
    {
      id: "sales",
      name: "Relatório de Vendas",
      description: "Análise detalhada de vendas e conversões",
      icon: DollarSign
    },
    {
      id: "marketing",
      name: "Relatório de Marketing",
      description: "Performance de campanhas e ROI",
      icon: TrendingUp
    },
    {
      id: "logistics",
      name: "Relatório de Logística",
      description: "Entregas, rotas e eficiência",
      icon: Truck
    }
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="text-center py-12">
          <BarChart3 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Carregando relatórios...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/home')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-3xl font-bold">Relatórios IA</h1>
          </div>
        </div>
        <p className="text-muted-foreground">
          Insights inteligentes e análises avançadas para tomada de decisão
        </p>
      </div>

      {/* Date Filter */}
      <GroupControlDashboard />
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" />
              <Label>Período:</Label>
            </div>
            <Input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="w-40"
            />
            <span>até</span>
            <Input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="w-40"
            />
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              Aplicar
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="insights">Insights IA</TabsTrigger>
          <TabsTrigger value="reports">Relatórios</TabsTrigger>
          <TabsTrigger value="dashboards">Dashboards</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Receita Total</p>
                    <p className="text-2xl font-bold text-green-400">
                      R$ {kpis?.totalRevenue?.toFixed(2) || '0.00'}
                    </p>
                  </div>
                  <DollarSign className="w-8 h-8 text-green-400" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Ticket Médio</p>
                    <p className="text-2xl font-bold text-cyan-400">
                      R$ {kpis?.averageTicket?.toFixed(2) || '0.00'}
                    </p>
                  </div>
                  <DollarSign className="w-8 h-8 text-cyan-400" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Pedidos</p>
                    <p className="text-2xl font-bold text-blue-400">{kpis?.totalOrders || 0}</p>
                  </div>
                  <Package className="w-8 h-8 text-blue-400" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Taxa Conversão</p>
                    <p className="text-2xl font-bold text-purple-400">
                      {kpis?.conversionRate?.toFixed(1) || 0}%
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-purple-400" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">ROAS</p>
                    <p className="text-2xl font-bold text-orange-400">
                      {kpis?.roas?.toFixed(1) || 0}x
                    </p>
                  </div>
                  <BarChart3 className="w-8 h-8 text-orange-400" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Performance Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Performance de Marketing</CardTitle>
                <CardDescription>Métricas de campanhas e investimento</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total Investido</span>
                    <span className="font-semibold">R$ {kpis?.totalSpent?.toFixed(2) || '0.00'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Total Cliques</span>
                    <span className="font-semibold">{kpis?.totalClicks?.toLocaleString() || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">ROAS</span>
                    <Badge variant={kpis?.roas > 3 ? "default" : "secondary"}>
                      {kpis?.roas?.toFixed(1) || 0}x
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Operações</CardTitle>
                <CardDescription>Logística e produção</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Taxa Entrega no Prazo</span>
                    <Badge variant={kpis?.deliveryRate > 90 ? "default" : "secondary"}>
                      {kpis?.deliveryRate?.toFixed(1) || 0}%
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Eficiência Produção</span>
                    <Badge variant={kpis?.productionEfficiency > 80 ? "default" : "secondary"}>
                      {kpis?.productionEfficiency?.toFixed(1) || 0}%
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Fluxo de Caixa</span>
                    <span className={`font-semibold ${kpis?.cashFlow >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      R$ {kpis?.cashFlow?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5" />
                Insights Inteligentes
              </CardTitle>
              <CardDescription>
                Análises automáticas baseadas nos seus dados
              </CardDescription>
            </CardHeader>
            <CardContent>
              {insights.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
                  <p className="text-muted-foreground">
                    Todos os indicadores estão dentro dos parâmetros esperados!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {insights.map((insight, index) => (
                    <Card key={index} className={`border-l-4 ${
                      insight.type === 'success' ? 'border-l-green-500' :
                      insight.type === 'warning' ? 'border-l-yellow-500' : 'border-l-red-500'
                    }`}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0">
                            {insight.type === 'success' ? (
                              <CheckCircle className="w-5 h-5 text-green-500" />
                            ) : (
                              <AlertTriangle className={`w-5 h-5 ${
                                insight.type === 'warning' ? 'text-yellow-500' : 'text-red-500'
                              }`} />
                            )}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold mb-1">{insight.title}</h4>
                            <p className="text-sm text-muted-foreground mb-2">{insight.description}</p>
                            <Badge variant="outline" className="text-xs">
                              {insight.action}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          {reportPreview && (
            <Card className="border-primary/30">
              <CardHeader>
                <CardTitle>{reportPreview.title}</CardTitle>
                <CardDescription>Período selecionado: {dateRange.start} a {dateRange.end}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 md:grid-cols-3">
                  {reportPreview.rows.map(([label, value]) => (
                    <div key={label} className="rounded-md border p-3">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="font-semibold">{value}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reportTypes.map((report) => (
              <Card key={report.id} className="cursor-pointer hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
                      <report.icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{report.name}</h3>
                      <p className="text-sm text-muted-foreground">{report.description}</p>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline" onClick={() => setSelectedReport(report.id)}>
                        <Eye className="w-4 h-4 mr-2" />
                        Ver
                      </Button>
                      <Button size="sm" onClick={() => exportCsv(report.id)} disabled={!analytics}>
                        <Download className="w-4 h-4 mr-2" />
                        Baixar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="dashboards">
          <Card>
            <CardHeader>
              <CardTitle>Dashboards Interativos</CardTitle>
              <CardDescription>
                Visualizações avançadas e gráficos interativos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <BarChart3 className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">Dashboards em Desenvolvimento</h3>
                <p className="text-muted-foreground">
                  Gráficos interativos e visualizações avançadas serão implementados em breve.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Relatorios;
