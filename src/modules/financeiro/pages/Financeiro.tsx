
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { FinancialMetricCard } from '../components/financial/FinancialMetricCard';
import { FinancialChart } from '../components/financial/FinancialChart';
import { TransactionsList } from '../components/financial/TransactionsList';
import { CategoryManager } from '../components/financial/CategoryManager';
import { CostCenterManager } from '../components/financial/CostCenterManager';
import { DREReport } from '../components/financial/DREReport';
import { CashFlowChart } from '../components/financial/CashFlowChart';
import { FinancialFilters, FilterState } from '../components/financial/FinancialFilters';
import { useFinancialMetrics } from '@/modules/financeiro/hooks/useFinancialMetrics';
import { useFinancialCategories } from '@/modules/financeiro/hooks/useFinancialCategories';
import { useCostCenters } from '@/modules/financeiro/hooks/useCostCenters';
import { PieChart, BarChart3, List, Settings, FileText, TrendingUp, RefreshCw } from 'lucide-react';

export default function Financeiro() {
  const [selectedYear] = useState(new Date().getFullYear());
  const [activeTab, setActiveTab] = useState('overview');
  const [filters, setFilters] = useState<FilterState>({
    transactionType: 'all',
    period: 'month',
  });

  const { data: metrics, isLoading, error, refetch } = useFinancialMetrics();
  const { data: categories } = useFinancialCategories();
  const { data: costCenters } = useCostCenters();

  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  // Calculate monthly values for display
  const currentMonth = new Date().getMonth();
  const receitaMesAtual = Array.isArray(metrics?.receitaPorMes) 
    ? metrics.receitaPorMes[currentMonth]?.valor || 0 
    : 0;
  const despesaMesAtual = Array.isArray(metrics?.despesaPorMes) 
    ? metrics.despesaPorMes[currentMonth]?.valor || 0 
    : 0;

  // Create mock data for charts when metrics data doesn't have the expected structure
  const fluxoMensalData = metrics?.receitaPorMes && metrics?.despesaPorMes ? 
    metrics.receitaPorMes.map((receita, index) => ({
      month: receita.mes,
      receitas: receita.valor,
      despesas: metrics.despesaPorMes?.[index]?.valor || 0,
      saldo: receita.valor - (metrics.despesaPorMes?.[index]?.valor || 0)
    })) : [];

  // Ações do header
  const headerActions = (
    <Button 
      onClick={() => refetch()}
      disabled={isLoading}
      className="flex items-center gap-2"
    >
      <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
      Atualizar
    </Button>
  );

  // Navegação por tabs como filtros
  const tabsNavigation = (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList className="grid w-full grid-cols-6">
        <TabsTrigger value="overview" className="flex items-center space-x-2">
          <BarChart3 className="h-4 w-4" />
          <span>Visão Geral</span>
        </TabsTrigger>
        <TabsTrigger value="transactions" className="flex items-center space-x-2">
          <List className="h-4 w-4" />
          <span>Transações</span>
        </TabsTrigger>
        <TabsTrigger value="dre" className="flex items-center space-x-2">
          <FileText className="h-4 w-4" />
          <span>DRE</span>
        </TabsTrigger>
        <TabsTrigger value="cashflow" className="flex items-center space-x-2">
          <TrendingUp className="h-4 w-4" />
          <span>Fluxo de Caixa</span>
        </TabsTrigger>
        <TabsTrigger value="reports" className="flex items-center space-x-2">
          <PieChart className="h-4 w-4" />
          <span>Relatórios</span>
        </TabsTrigger>
        <TabsTrigger value="settings" className="flex items-center space-x-2">
          <Settings className="h-4 w-4" />
          <span>Configurações</span>
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );

  // Filtros condicionais por tab
  const tabFilters = ['transactions', 'dre', 'cashflow'].includes(activeTab) ? (
    <FinancialFilters
      onFilterChange={handleFilterChange}
      categories={categories}
      costCenters={costCenters}
    />
  ) : null;

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Módulo Financeiro
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              Controle completo das finanças da sua empresa
            </p>
          </div>
          <div className="flex items-center gap-2">
            {headerActions}
          </div>
        </div>
      </div>
      
      {/* Tabs Navigation */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-card/50 dark:bg-card/30">
        {tabsNavigation}
      </div>
      
      {/* Filters */}
      {tabFilters && (
        <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-card/50 dark:bg-card/30">
          {tabFilters}
        </div>
      )}
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">

          <TabsContent value="overview" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="space-y-4">
              {/* KPIs Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <FinancialMetricCard
                  title="Receitas do Mês"
                  value={receitaMesAtual}
                  icon="trending-up"
                  variant="success"
                  loading={isLoading}
                />
                <FinancialMetricCard
                  title="Despesas do Mês"
                  value={despesaMesAtual}
                  icon="trending-down"
                  variant="danger"
                  loading={isLoading}
                />
                <FinancialMetricCard
                  title="Saldo Mensal"
                  value={receitaMesAtual - despesaMesAtual}
                  icon="dollar"
                  variant={(receitaMesAtual - despesaMesAtual) >= 0 ? 'success' : 'danger'}
                  loading={isLoading}
                />
                <FinancialMetricCard
                  title="Ponto de Equilíbrio"
                  value={metrics?.totalDespesa || 0}
                  icon="target"
                  variant="warning"
                  loading={isLoading}
                />
              </div>

              {/* Gráficos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <FinancialChart
                  data={fluxoMensalData}
                  type="bar"
                  title="Fluxo de Caixa Mensal"
                  loading={isLoading}
                  error={!!error}
                />
                <FinancialChart
                  data={fluxoMensalData}
                  type="line"
                  title="Evolução do Saldo"
                  loading={isLoading}
                  error={!!error}
                />
              </div>

              {/* DRE Simplificado */}
              <Card>
                <CardHeader>
                  <CardTitle>DRE - Demonstrativo de Resultado do Exercício</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                      <span className="font-medium text-green-800">Receita Total ({selectedYear})</span>
                      <span className="font-bold text-green-600">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(metrics?.totalReceita || 0)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                      <span className="font-medium text-red-800">(-) Despesas Totais</span>
                      <span className="font-bold text-red-600">
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(metrics?.totalDespesa || 0)}
                      </span>
                    </div>
                    <hr className="border-gray-300" />
                    <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                      <span className="font-bold text-blue-800 text-lg">Lucro Líquido</span>
                      <span className={`font-bold text-lg ${
                        (metrics?.saldo || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(metrics?.saldo || 0)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="transactions" className="mt-0 flex-1 min-h-0 overflow-auto">
            <TransactionsList />
          </TabsContent>

          <TabsContent value="dre" className="mt-0 flex-1 min-h-0 overflow-auto">
            <DREReport 
              startDate={filters.startDate}
              endDate={filters.endDate}
            />
          </TabsContent>

          <TabsContent value="cashflow" className="mt-0 flex-1 min-h-0 overflow-auto">
            <CashFlowChart 
              startDate={filters.startDate}
              endDate={filters.endDate}
            />
          </TabsContent>

          <TabsContent value="reports" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <FinancialChart
                data={metrics?.transacoesPorCategoria?.map(cat => ({
                  categoria: cat.categoria,
                  value: Math.abs(cat.saldo),
                  receita: cat.receita,
                  despesa: cat.despesa
                })) || []}
                type="pie"
                title="Gastos por Categoria"
                loading={isLoading}
                error={!!error}
              />
              <Card>
                <CardHeader>
                  <CardTitle>Resumo por Categorias</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {metrics?.transacoesPorCategoria?.map((categoria, index) => (
                      <div key={index} className="flex justify-between items-center p-2 rounded-lg bg-muted/30 dark:bg-muted/20">
                        <span className="font-medium">{categoria.categoria}</span>
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 rounded text-xs ${
                            categoria.receita > 0 
                              ? 'bg-green-100 text-green-600' 
                              : 'bg-red-100 text-red-600'
                          }`}>
                            {categoria.receita > 0 ? 'receita' : 'despesa'}
                          </span>
                          <span className="font-bold">
                            {new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL'
                            }).format(categoria.saldo)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CategoryManager />
              <CostCenterManager />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
