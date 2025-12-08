/**
 * Página principal do Dashboard - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { Card, CardContent } from "@/core/ui/library/card";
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

const Dashboard = () => {
  const { data: metrics, isLoading, error } = useDashboardMetrics();

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <h1 className="text-lg font-bold text-[--color-foreground]">
          Dashboard
        </h1>
        <p className="text-sm text-[--color-muted-foreground]">
          Visão geral do seu negócio
        </p>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 overflow-auto p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[--color-primary] mx-auto mb-4"></div>
              <p className="text-sm text-[--color-muted-foreground]">Carregando dashboard...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-xl font-bold mb-4 text-[--color-destructive]">Erro ao carregar dashboard</h2>
              <p className="text-sm text-[--color-muted-foreground]">Tente recarregar a página</p>
            </div>
          </div>
        ) : !metrics ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-4 text-[--color-foreground]">Dashboard vazio</h2>
              <p className="text-lg text-[--color-muted-foreground]">Configure seus primeiros dados para ver as métricas!</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Métricas Principais */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="Total de Funis"
                value={metrics.totalFunnels.toString()}
                icon={<Target className="h-6 w-6" />}
                description={`${metrics.activeFunnels} ativos`}
                loading={isLoading}
                error={!!error}
              />

              <MetricCard
                title="Total de Negócios"
                value={metrics.totalDeals.toString()}
                icon={<Users className="h-6 w-6" />}
                description="Negócios em andamento"
                loading={isLoading}
                error={!!error}
              />

              <MetricCard
                title="Receita Total"
                value={formatCurrency(metrics.totalRevenue)}
                icon={<DollarSign className="h-6 w-6" />}
                description="Vendas confirmadas"
                loading={isLoading}
                error={!!error}
              />

              <MetricCard
                title="Taxa de Conversão"
                value={`${metrics.conversionRate.toFixed(1)}%`}
                icon={<TrendingUp className="h-6 w-6" />}
                description="Fechamentos vs total"
                loading={isLoading}
                error={!!error}
              />
            </div>

            {/* Métricas Secundárias */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <MetricCard
                title="Pipeline Esperado"
                value={formatCurrency(metrics.expectedRevenue)}
                icon={<Zap className="h-6 w-6" />}
                description="Valor em negociação"
                loading={isLoading}
                error={!!error}
              />

              <MetricCard
                title="Ticket Médio"
                value={formatCurrency(metrics.avgDealValue)}
                icon={<Target className="h-6 w-6" />}
                description="Valor médio por venda"
                loading={isLoading}
                error={!!error}
              />

              <MetricCard
                title="Total de Empresas"
                value={metrics.totalCompanies.toString()}
                icon={<Building className="h-6 w-6" />}
                description="Clientes cadastrados"
                loading={isLoading}
                error={!!error}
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
                <RecentActivity 
                  activities={metrics.recentActivity}
                  loading={isLoading}
                  error={!!error}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

