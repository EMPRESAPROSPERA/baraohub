/**
 * Página principal de Financeiro - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { FinancialMetricCard } from '../components/financial/FinancialMetricCard';
import { TransactionsList } from '../components/financial/TransactionsList';
import { useFinancialMetrics } from '../hooks/useFinancialMetrics';
import { useFinancialTransactions } from '../hooks/useFinancialTransactions';
import { PieChart, BarChart3, List, Settings, FileText, TrendingUp, RefreshCw } from 'lucide-react';

export default function Financeiro() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedYear] = useState(new Date().getFullYear());

  const { data: metrics, isLoading, error, refetch } = useFinancialMetrics();
  const { data: transactions, isLoading: isLoadingTransactions } = useFinancialTransactions();

  // Calculate monthly values for display
  const currentMonth = new Date().getMonth();
  const receitaMesAtual = Array.isArray(metrics?.receitaPorMes) 
    ? metrics.receitaPorMes[currentMonth]?.valor || 0 
    : 0;
  const despesaMesAtual = Array.isArray(metrics?.despesaPorMes) 
    ? metrics.despesaPorMes[currentMonth]?.valor || 0 
    : 0;

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[--color-foreground]">
              Módulo Financeiro
            </h1>
            <p className="text-sm text-[--color-muted-foreground]">
              Controle completo das finanças da sua empresa
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => refetch()}
              disabled={isLoading}
              className="flex items-center gap-2 bg-[--color-primary] text-white"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </div>
      </div>
      
      {/* Tabs Navigation */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-[--color-border] bg-[--color-card]">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-6 bg-[--color-muted] border border-[--color-border]">
            <TabsTrigger value="overview" className="flex items-center space-x-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <BarChart3 className="h-4 w-4" />
              <span>Visão Geral</span>
            </TabsTrigger>
            <TabsTrigger value="transactions" className="flex items-center space-x-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <List className="h-4 w-4" />
              <span>Transações</span>
            </TabsTrigger>
            <TabsTrigger value="dre" className="flex items-center space-x-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <FileText className="h-4 w-4" />
              <span>DRE</span>
            </TabsTrigger>
            <TabsTrigger value="cashflow" className="flex items-center space-x-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <TrendingUp className="h-4 w-4" />
              <span>Fluxo de Caixa</span>
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center space-x-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <PieChart className="h-4 w-4" />
              <span>Relatórios</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center space-x-2 data-[state=active]:bg-[--color-primary] data-[state=active]:text-white">
              <Settings className="h-4 w-4" />
              <span>Configurações</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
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
                  title="Saldo do Mês"
                  value={receitaMesAtual - despesaMesAtual}
                  icon="dollar"
                  variant={receitaMesAtual - despesaMesAtual >= 0 ? 'success' : 'danger'}
                  loading={isLoading}
                />
                <FinancialMetricCard
                  title="Total Receitas"
                  value={metrics?.totalReceita || 0}
                  icon="dollar"
                  variant="success"
                  loading={isLoading}
                />
              </div>

              {/* Charts placeholder */}
              <Card className="bg-[--color-card] border-[--color-border]">
                <CardHeader>
                  <CardTitle className="text-[--color-foreground]">Gráficos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-12 text-[--color-muted-foreground]">
                    Gráficos serão implementados aqui
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="transactions" className="mt-0 flex-1 min-h-0 overflow-auto">
            <TransactionsList 
              transactions={transactions || []} 
              isLoading={isLoadingTransactions}
            />
          </TabsContent>

          <TabsContent value="dre" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="text-center py-12 text-[--color-muted-foreground]">
              DRE será implementado aqui
            </div>
          </TabsContent>

          <TabsContent value="cashflow" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="text-center py-12 text-[--color-muted-foreground]">
              Fluxo de Caixa será implementado aqui
            </div>
          </TabsContent>

          <TabsContent value="reports" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="text-center py-12 text-[--color-muted-foreground]">
              Relatórios serão implementados aqui
            </div>
          </TabsContent>

          <TabsContent value="settings" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="text-center py-12 text-[--color-muted-foreground]">
              Configurações serão implementadas aqui
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

