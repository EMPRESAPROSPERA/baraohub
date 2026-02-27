import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { BarChart3, DollarSign, Settings, TrendingUp, Users } from 'lucide-react';
import { CommissionRulesManager } from './components/CommissionRulesManager';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";

// Placeholder components
const FinancialDashboard = () => (
  <Card>
    <CardContent className="pt-6">
      <p className="text-muted-foreground">Dashboard Financeiro (Broker)</p>
    </CardContent>
  </Card>
);

const CashFlow = () => (
  <Card>
    <CardContent className="pt-6">
      <p className="text-muted-foreground">Fluxo de Caixa</p>
    </CardContent>
  </Card>
);

const Reports = () => (
  <Card>
    <CardContent className="pt-6">
      <p className="text-muted-foreground">Relatórios Financeiros</p>
    </CardContent>
  </Card>
);

const FinancialSettings = () => (
  <Card>
    <CardContent className="pt-6">
      <p className="text-muted-foreground">Configurações Financeiras</p>
    </CardContent>
  </Card>
);

export const FinancialModule: React.FC = () => {
  const { data: companyScopeData } = useCompanyScope();

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-900/20">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <DollarSign className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="font-medium text-purple-900 dark:text-purple-100">
                Módulo Financeiro (Broker)
              </h3>
              <p className="text-sm text-purple-700 dark:text-purple-300">
                Gestão Financeira + Comissões - Corretora
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="dashboard" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="dashboard" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="cashflow" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Fluxo de Caixa
          </TabsTrigger>
          <TabsTrigger value="commissions" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Comissões
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Relatórios
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Configurações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <FinancialDashboard />
        </TabsContent>

        <TabsContent value="cashflow">
          <CashFlow />
        </TabsContent>

        <TabsContent value="commissions">
          <CommissionRulesManager companyId={companyScopeData.companyId || ''} />
        </TabsContent>

        <TabsContent value="reports">
          <Reports />
        </TabsContent>

        <TabsContent value="settings">
          <FinancialSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
};
