import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StandardPage } from '@/core/page-system';
import { CRMKanban } from '@/modules/comercial/crm/components/kanban/CRMKanban';
import { ProposalsManager } from '@/modules/comercial/crm/components/ProposalsManager';
import { GoalsManager } from '../components/GoalsManager';
import { SalesReports } from '../components/SalesReports';
import { PropostasManager } from '../components/PropostasManager';
import { BarChart3, Target, FileText, Kanban, Users } from 'lucide-react';

const Vendas = () => {
  return (
    <StandardPage
      header={{
        title: 'Módulo de Vendas',
        description: 'Gerencie seu processo comercial completo - CRM, Propostas, Metas e Relatórios',
      }}
      variant="default"
    >
      <Tabs defaultValue="crm" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:grid-cols-5">
          <TabsTrigger value="crm" className="flex items-center gap-2">
            <Kanban className="w-4 h-4" />
            CRM - Funis
          </TabsTrigger>
          <TabsTrigger value="propostas" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Propostas
          </TabsTrigger>
          <TabsTrigger value="proposals" className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Contratos
          </TabsTrigger>
          <TabsTrigger value="goals" className="flex items-center gap-2">
            <Target className="w-4 h-4" />
            Metas
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Relatórios
          </TabsTrigger>
        </TabsList>

        <TabsContent value="crm">
          <Card className="mp-glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Kanban className="w-5 h-5" />
                CRM - Múltiplos Funis
              </CardTitle>
              <CardDescription>
                Visualize e gerencie seus negócios em múltiplos funis de vendas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CRMKanban />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="propostas">
          <Card className="mp-glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Propostas de Cliente
              </CardTitle>
              <CardDescription>
                Gerencie propostas de cadastro de clientes em tempo real
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PropostasManager />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="proposals">
          <ProposalsManager />
        </TabsContent>

        <TabsContent value="goals">
          <GoalsManager />
        </TabsContent>

        <TabsContent value="reports">
          <SalesReports />
        </TabsContent>
      </Tabs>
    </StandardPage>
  );
};

export default Vendas;
