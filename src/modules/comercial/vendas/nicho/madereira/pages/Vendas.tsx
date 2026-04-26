import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { ProposalsManager } from '@/modules/comercial/crm/nicho/madereira/components/ProposalsManager';
import { GoalsManager } from '../components/GoalsManager';
import { SalesReports } from '../components/SalesReports';
import { PropostasManager } from '../components/PropostasManager';
import { BarChart3, FileText, Target, Users } from 'lucide-react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

const Vendas = () => {
  const { data: companyScopeData } = useCompanyScope();
  const isMoveis = companyScopeData?.companyCode?.toUpperCase() === 'MOVEIS';
  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
          Módulo de Vendas
        </h1>
        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
          Gerencie seu processo comercial - Propostas, Metas e Relatórios
        </p>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <Tabs defaultValue={isMoveis ? "proposals" : "propostas"} className="h-full flex flex-col">
        <TabsList className={`grid w-full ${isMoveis ? 'grid-cols-3' : 'grid-cols-4'} bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl`}>
          {!isMoveis && (
            <TabsTrigger
              value="propostas"
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary/70 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Users className="w-3 h-3" />
              Propostas
            </TabsTrigger>
          )}
          <TabsTrigger 
            value="proposals" 
            className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary/70 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
          >
            <FileText className="w-3 h-3" />
            Contratos
          </TabsTrigger>
          <TabsTrigger 
            value="goals" 
            className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary/70 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
          >
            <Target className="w-3 h-3" />
            Metas
          </TabsTrigger>
          <TabsTrigger 
            value="reports" 
            className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary/70 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
          >
            <BarChart3 className="w-3 h-3" />
            Relatórios
          </TabsTrigger>
        </TabsList>

        {!isMoveis && (
          <TabsContent value="propostas" className="mt-0 flex-1 min-h-0">
            <div className="h-full bg-gradient-to-br from-muted/30 dark:from-muted/20/50 to-white rounded-xl border border-border/60 dark:border-border/40 shadow-sm overflow-hidden flex flex-col">
              <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/30 dark:from-muted/20/50 to-white">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  <div>
                    <h3 className="text-base font-bold text-foreground dark:text-foreground">Propostas de Cliente</h3>
                    <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Gerencie propostas de cadastro de clientes em tempo real</p>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-auto p-4">
                <PropostasManager />
              </div>
            </div>
          </TabsContent>
        )}

        <TabsContent value="proposals" className="mt-0 flex-1 min-h-0">
          <div className="h-full bg-gradient-to-br from-muted/30 dark:from-muted/20/50 to-white rounded-xl border border-border/60 dark:border-border/40 shadow-sm overflow-hidden flex flex-col">
            <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/30 dark:from-muted/20/50 to-white">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-green-600" />
                <div>
                  <h3 className="text-base font-bold text-foreground dark:text-foreground">Contratos e Propostas</h3>
                  <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Gerencie contratos e propostas comerciais</p>
                </div>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4">
              <ProposalsManager />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="goals" className="mt-0 flex-1 min-h-0">
          <div className="h-full bg-gradient-to-br from-muted/30 dark:from-muted/20/50 to-white rounded-xl border border-border/60 dark:border-border/40 shadow-sm overflow-hidden flex flex-col">
            <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/30 dark:from-muted/20/50 to-white">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-purple-600" />
                <div>
                  <h3 className="text-base font-bold text-foreground dark:text-foreground">Metas de Vendas</h3>
                  <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Defina e acompanhe suas metas comerciais</p>
                </div>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4">
              <GoalsManager />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reports" className="mt-0 flex-1 min-h-0">
          <div className="h-full bg-gradient-to-br from-muted/30 dark:from-muted/20/50 to-white rounded-xl border border-border/60 dark:border-border/40 shadow-sm overflow-hidden flex flex-col">
            <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-muted/30 dark:from-muted/20/50 to-white">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-orange-600" />
                <div>
                  <h3 className="text-base font-bold text-foreground dark:text-foreground">Relatórios de Vendas</h3>
                  <p className="text-xs text-muted-foreground dark:text-muted-foreground/80">Análise completa do desempenho comercial</p>
                </div>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-auto p-4">
              <SalesReports />
            </div>
          </div>
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
};

export default Vendas;
