/**
 * Página principal de Vendas - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { RefactoredKanban } from '@/modules/comercial/crm/nicho/corretora/components/kanban';
import { GoalsManager } from '../components/GoalsManager';
import { SalesReports } from '../components/SalesReports';
import { BarChart3, Target, FileText, Kanban, Users } from 'lucide-react';

const Vendas = () => {
  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <h1 className="text-lg font-bold text-[--color-foreground]">
          Módulo de Vendas
        </h1>
        <p className="text-sm text-[--color-muted-foreground]">
          Gerencie seu processo comercial completo - CRM, Propostas, Metas e Relatórios
        </p>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
        <Tabs defaultValue="crm" className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-5 bg-[--color-muted] border border-[--color-border] shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="crm" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Kanban className="w-3 h-3" />
              CRM - Funis
            </TabsTrigger>
            <TabsTrigger 
              value="propostas" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Users className="w-3 h-3" />
              Propostas
            </TabsTrigger>
            <TabsTrigger 
              value="proposals" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <FileText className="w-3 h-3" />
              Contratos
            </TabsTrigger>
            <TabsTrigger 
              value="goals" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Target className="w-3 h-3" />
              Metas
            </TabsTrigger>
            <TabsTrigger 
              value="reports" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <BarChart3 className="w-3 h-3" />
              Relatórios
            </TabsTrigger>
          </TabsList>

          <TabsContent value="crm" className="mt-0 flex-1 min-h-0">
            <div className="h-full bg-[--color-card] rounded-xl border border-[--color-border] shadow-sm overflow-hidden flex flex-col">
              <div className="flex-shrink-0 px-6 py-3 border-b border-[--color-border] bg-[--color-muted]/50">
                <div className="flex items-center gap-2">
                  <Kanban className="w-5 h-5 text-[--color-primary]" />
                  <div>
                    <h3 className="text-base font-bold text-[--color-foreground]">CRM - Múltiplos Funis</h3>
                    <p className="text-xs text-[--color-muted-foreground]">Visualize e gerencie seus negócios em múltiplos funis de vendas</p>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-hidden p-4">
                <div className="h-full">
                  {/* Usar o Kanban do CRM já implementado */}
                  <div className="text-center py-12 text-[--color-muted-foreground]">
                    Integração com CRM Kanban será implementada aqui
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="propostas" className="mt-0 flex-1 min-h-0">
            <div className="h-full bg-[--color-card] rounded-xl border border-[--color-border] shadow-sm overflow-hidden flex flex-col">
              <div className="flex-shrink-0 px-6 py-3 border-b border-[--color-border] bg-[--color-muted]/50">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[--color-primary]" />
                  <div>
                    <h3 className="text-base font-bold text-[--color-foreground]">Propostas de Cliente</h3>
                    <p className="text-xs text-[--color-muted-foreground]">Gerencie propostas de cadastro de clientes em tempo real</p>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-auto p-4">
                <div className="text-center py-12 text-[--color-muted-foreground]">
                  Gerenciador de propostas será implementado aqui
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="proposals" className="mt-0 flex-1 min-h-0">
            <div className="h-full bg-[--color-card] rounded-xl border border-[--color-border] shadow-sm overflow-hidden flex flex-col">
              <div className="flex-shrink-0 px-6 py-3 border-b border-[--color-border] bg-[--color-muted]/50">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[--color-success]" />
                  <div>
                    <h3 className="text-base font-bold text-[--color-foreground]">Contratos e Propostas</h3>
                    <p className="text-xs text-[--color-muted-foreground]">Gerencie contratos e propostas comerciais</p>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-auto p-4">
                <div className="text-center py-12 text-[--color-muted-foreground]">
                  Gerenciador de contratos será implementado aqui
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="goals" className="mt-0 flex-1 min-h-0">
            <div className="h-full bg-[--color-card] rounded-xl border border-[--color-border] shadow-sm overflow-hidden flex flex-col">
              <div className="flex-shrink-0 px-6 py-3 border-b border-[--color-border] bg-[--color-muted]/50">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-[--color-primary]" />
                  <div>
                    <h3 className="text-base font-bold text-[--color-foreground]">Metas de Vendas</h3>
                    <p className="text-xs text-[--color-muted-foreground]">Defina e acompanhe suas metas comerciais</p>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-auto p-4">
                <GoalsManager />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="reports" className="mt-0 flex-1 min-h-0">
            <div className="h-full bg-[--color-card] rounded-xl border border-[--color-border] shadow-sm overflow-hidden flex flex-col">
              <div className="flex-shrink-0 px-6 py-3 border-b border-[--color-border] bg-[--color-muted]/50">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-[--color-warning]" />
                  <div>
                    <h3 className="text-base font-bold text-[--color-foreground]">Relatórios de Vendas</h3>
                    <p className="text-xs text-[--color-muted-foreground]">Análise completa do desempenho comercial</p>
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

