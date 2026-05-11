import React from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { BarChart3, DollarSign, Settings, TrendingUp, ShieldCheck, ClipboardCheck } from 'lucide-react';
import { BatchReclassificationManager } from '../../comum/components/financial/BatchReclassificationManager';
import { ClassificationReviewQueue } from '../../comum/components/financial/ClassificationReviewQueue';

// Placeholder components - in real implementation, these would be the actual financial components
const FinancialDashboard = () => (
  <Card>
    <CardContent className="pt-6">
      <p className="text-muted-foreground">Dashboard Financeiro (Lumber)</p>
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

export const ContasModule: React.FC = () => {
  return (
    <div className="space-y-6">
      <Card className="border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-900/20">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
              <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-medium text-green-900 dark:text-green-100">
                Módulo Financeiro (Lumber)
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300">
                Gestão Financeira Completa - Madeireira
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
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Relatórios
          </TabsTrigger>
          <TabsTrigger value="maintenance" className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Manutenção
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Configurações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="maintenance" className="space-y-6">
          <ClassificationReviewQueue />
          <BatchReclassificationManager />
        </TabsContent>

        <TabsContent value="dashboard">
          <FinancialDashboard />
        </TabsContent>

        <TabsContent value="cashflow">
          <CashFlow />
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
