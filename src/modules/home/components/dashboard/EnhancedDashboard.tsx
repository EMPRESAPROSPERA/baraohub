
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { useEnhancedDashboardMetrics } from '../../hooks/useEnhancedDashboardMetrics';
import { formatCurrency, formatPercentage } from '../../utils/formatters';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Target, 
  Users, 
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  change?: number;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: React.ReactNode;
  description?: string;
}

const MetricCard = ({ title, value, change, changeType, icon, description }: MetricCardProps) => {
  const getChangeColor = () => {
    switch (changeType) {
      case 'positive': return 'text-green-600';
      case 'negative': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getChangeIcon = () => {
    if (!change || change === 0) return null;
    return change > 0 ? (
      <ArrowUpRight className="h-4 w-4" />
    ) : (
      <ArrowDownRight className="h-4 w-4" />
    );
  };

  return (
    <Card className="hover-lift transition-all duration-200 hover:shadow-lg">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground dark:text-muted-foreground/80">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
            {change !== undefined && change !== 0 && (
              <div className={`flex items-center gap-1 text-xs ${getChangeColor()}`}>
                {getChangeIcon()}
                <span>{formatPercentage(Math.abs(change))}</span>
                <span className="text-muted-foreground dark:text-muted-foreground/70">vs anterior</span>
              </div>
            )}
            {description && (
              <p className="text-xs text-muted-foreground dark:text-muted-foreground/70">{description}</p>
            )}
          </div>
          <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const EnhancedDashboard = () => {
  const { data: metrics, isLoading, error } = useEnhancedDashboardMetrics();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Carregando Dashboard...
            </CardTitle>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-red-600">Erro ao carregar m�tricas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground dark:text-muted-foreground/80">
              N�o foi poss�vel carregar as m�tricas do dashboard.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* M�tricas Financeiras */}
      <div>
        <h3 className="text-lg font-semibold mb-4 text-foreground dark:text-foreground">M�tricas Financeiras</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Receita do M�s"
            value={formatCurrency(metrics.receitaMesAtual)}
            change={metrics.crescimentoReceita}
            changeType={metrics.crescimentoReceita >= 0 ? 'positive' : 'negative'}
            icon={<DollarSign className="h-6 w-6 text-green-600" />}
            description="Receitas do m�s atual"
          />

          <MetricCard
            title="Saldo do M�s"
            value={formatCurrency(metrics.saldoMesAtual)}
            changeType={metrics.saldoMesAtual >= 0 ? 'positive' : 'negative'}
            icon={<TrendingUp className={`h-6 w-6 ${metrics.saldoMesAtual >= 0 ? 'text-green-600' : 'text-red-600'}`} />}
            description="Receitas - Despesas"
          />

          <MetricCard
            title="Receita Anual"
            value={formatCurrency(metrics.receita12Meses)}
            icon={<Target className="h-6 w-6 text-blue-600" />}
            description="�ltimos 12 meses"
          />

          <MetricCard
            title="Ticket M�dio"
            value={formatCurrency(metrics.ticketMedio)}
            icon={<Zap className="h-6 w-6 text-purple-600" />}
            description="Valor m�dio por venda"
          />
        </div>
      </div>

      {/* M�tricas Comerciais */}
      <div>
        <h3 className="text-lg font-semibold mb-4 text-foreground dark:text-foreground">M�tricas Comerciais</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Total de Neg�cios"
            value={metrics.totalDeals.toString()}
            icon={<Users className="h-6 w-6 text-indigo-600" />}
            description="Neg�cios em andamento"
          />

          <MetricCard
            title="Neg�cios Fechados"
            value={metrics.dealsWon.toString()}
            changeType="positive"
            icon={<TrendingUp className="h-6 w-6 text-green-600" />}
            description="Vendas confirmadas"
          />

          <MetricCard
            title="Taxa de Convers�o"
            value={formatPercentage(metrics.conversionRate)}
            changeType={metrics.conversionRate >= 15 ? 'positive' : 'neutral'}
            icon={<Target className="h-6 w-6 text-orange-600" />}
            description="Fechamentos vs total"
          />

          <MetricCard
            title="Pipeline"
            value={formatCurrency(metrics.valorPipeline)}
            icon={<DollarSign className="h-6 w-6 text-blue-600" />}
            description="Valor em negocia��o"
          />
        </div>
      </div>

      {/* M�tricas de CRM */}
      <div>
        <h3 className="text-lg font-semibold mb-4 text-foreground dark:text-foreground">M�tricas de CRM</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Funis Ativos"
            value={metrics.totalFunnels.toString()}
            icon={<Target className="h-6 w-6 text-purple-600" />}
            description="Funis de vendas configurados"
          />

          <MetricCard
            title="Etapas Configuradas"
            value={metrics.totalFunnelStages.toString()}
            icon={<Users className="h-6 w-6 text-cyan-600" />}
            description="Etapas de funis ativas"
          />
        </div>
      </div>

      {/* M�tricas de Marketing */}
      <div>
        <h3 className="text-lg font-semibold mb-4 text-foreground dark:text-foreground">M�tricas de Marketing</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Campanhas Ativas"
            value={metrics.totalCampaigns.toString()}
            icon={<Zap className="h-6 w-6 text-yellow-600" />}
            description="Campanhas em execu��o"
          />

          <MetricCard
            title="Leads Gerados"
            value={metrics.totalLeads.toString()}
            icon={<Users className="h-6 w-6 text-green-600" />}
            description="Total de leads capturados"
          />

          <MetricCard
            title="Custo por Lead"
            value={formatCurrency(metrics.custoLeadMedio)}
            changeType={metrics.custoLeadMedio <= 50 ? 'positive' : 'neutral'}
            icon={<DollarSign className="h-6 w-6 text-red-600" />}
            description="CPL m�dio das campanhas"
          />

          <MetricCard
            title="ROI M�dio"
            value={formatPercentage(metrics.roiMedio)}
            changeType={metrics.roiMedio >= 0 ? 'positive' : 'negative'}
            icon={<TrendingUp className={`h-6 w-6 ${metrics.roiMedio >= 0 ? 'text-green-600' : 'text-red-600'}`} />}
            description="Retorno sobre investimento"
          />
        </div>
      </div>

      {/* Resumo Executivo */}
      <Card className="hover-lift">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-purple-600" />
            Resumo Executivo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-semibold text-foreground dark:text-foreground">Performance Financeira</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground dark:text-muted-foreground/80">Receita Mensal:</span>
                  <span className="font-medium">{formatCurrency(metrics.receitaMesAtual)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground dark:text-muted-foreground/80">Despesa Mensal:</span>
                  <span className="font-medium text-red-600">{formatCurrency(metrics.despesaMesAtual)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-foreground dark:text-foreground font-semibold">Resultado:</span>
                  <span className={`font-bold ${metrics.saldoMesAtual >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(metrics.saldoMesAtual)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold text-foreground dark:text-foreground">Performance Comercial</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground dark:text-muted-foreground/80">Neg�cios Ativos:</span>
                  <span className="font-medium">{metrics.totalDeals}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground dark:text-muted-foreground/80">Taxa de Convers�o:</span>
                  <span className="font-medium">{formatPercentage(metrics.conversionRate)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-foreground dark:text-foreground font-semibold">Pipeline:</span>
                  <span className="font-bold text-blue-600">
                    {formatCurrency(metrics.valorPipeline)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
