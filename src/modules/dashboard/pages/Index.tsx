
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { useDashboardMetrics } from "../hooks/useDashboardMetrics";
import { DashboardGraph } from "../components/dashboard/DashboardGraph";
import { MetricCard } from "../components/dashboard/MetricCard";
import { RecentActivity } from "../components/dashboard/RecentActivity";
import { formatCurrency } from "../utils/formatters";
import { 
  TrendingUp, 
  DollarSign, 
  Target, 
  Users,
  Building,
  Zap
} from "lucide-react";

const Index = () => {
  const { data: metrics, isLoading, error } = useDashboardMetrics();

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
          Visão geral do seu negócio
        </p>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-sm text-muted-foreground">Carregando dashboard...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-xl font-bold mb-4 text-red-600">Erro ao carregar dashboard</h2>
              <p className="text-sm text-muted-foreground">Tente recarregar a página</p>
            </div>
          </div>
        ) : !metrics ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-4">Dashboard vazio</h2>
              <p className="text-lg text-muted-foreground">Configure seus primeiros dados para ver as métricas!</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Métricas Principais */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="Total de Funis"
                value={metrics.totalFunnels.toString()}
                icon={<Target className="h-6 w-6 text-blue-600" />}
                description={`${metrics.activeFunnels} ativos`}
              />

              <MetricCard
                title="Total de Negócios"
                value={metrics.totalDeals.toString()}
                icon={<Users className="h-6 w-6 text-green-600" />}
                description="Negócios em andamento"
              />

              <MetricCard
                title="Receita Total"
                value={formatCurrency(metrics.totalRevenue)}
                icon={<DollarSign className="h-6 w-6 text-emerald-600" />}
                description="Vendas confirmadas"
              />

              <MetricCard
                title="Taxa de Conversão"
                value={`${metrics.conversionRate.toFixed(1)}%`}
                icon={<TrendingUp className="h-6 w-6 text-purple-600" />}
                description="Fechamentos vs total"
              />
            </div>

            {/* Métricas Secundárias */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <MetricCard
                title="Pipeline Esperado"
                value={formatCurrency(metrics.expectedRevenue)}
                icon={<Zap className="h-6 w-6 text-yellow-600" />}
                description="Valor em negociação"
              />

              <MetricCard
                title="Ticket Médio"
                value={formatCurrency(metrics.avgDealValue)}
                icon={<Target className="h-6 w-6 text-indigo-600" />}
                description="Valor médio por venda"
              />

              <MetricCard
                title="Total de Empresas"
                value={metrics.totalCompanies.toString()}
                icon={<Building className="h-6 w-6 text-muted-foreground dark:text-muted-foreground/80" />}
                description="Clientes cadastrados"
              />
            </div>

            {/* Gráficos e Atividade Recente */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <DashboardGraph 
                  dealsByStage={metrics.dealsByStage}
                  loading={isLoading}
                  error={!!error}
                />
              </div>
              
              <div className="lg:col-span-1">
                <RecentActivity activities={metrics.recentActivity} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
