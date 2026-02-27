/**
 * Página principal de Indicações - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { ReferralTable } from '../components/referrals/ReferralTable';
import { CreateReferralModal } from '../components/referrals/CreateReferralModal';
import { DollarSign, Gift, Plus, TrendingUp, Users } from 'lucide-react';

const Indicacoes = () => {
  const [activeTab, setActiveTab] = useState('referrals');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[--color-foreground]">
              Indicações
            </h1>
            <p className="text-sm text-[--color-muted-foreground]">
              Gerencie indicações e programa de recompensas
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-[--color-primary] text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nova Indicação
            </Button>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-4 bg-[--color-muted] border border-[--color-border] shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="referrals" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Users className="h-3 w-3" />
              Indicações
            </TabsTrigger>
            <TabsTrigger 
              value="commissions" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <DollarSign className="h-3 w-3" />
              Comissões
            </TabsTrigger>
            <TabsTrigger 
              value="performance" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <TrendingUp className="h-3 w-3" />
              Performance
            </TabsTrigger>
            <TabsTrigger 
              value="rewards" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Gift className="h-3 w-3" />
              Recompensas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="referrals" className="mt-0 flex-1 min-h-0 overflow-auto">
            <ReferralTable />
          </TabsContent>

          <TabsContent value="commissions" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card className="bg-[--color-card] border-[--color-border]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[--color-foreground]">
                  <DollarSign className="h-5 w-5" />
                  Gestão de Comissões
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                    <div className="text-3xl font-bold text-[--color-success] mb-2">R$ 0,00</div>
                    <div className="text-sm text-[--color-muted-foreground]">Total a Pagar</div>
                  </div>
                  <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                    <div className="text-3xl font-bold text-[--color-primary] mb-2">R$ 0,00</div>
                    <div className="text-sm text-[--color-muted-foreground]">Pago este Mês</div>
                  </div>
                  <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                    <div className="text-3xl font-bold text-[--color-primary] mb-2">0</div>
                    <div className="text-sm text-[--color-muted-foreground]">Indicações Pendentes</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card className="bg-[--color-card] border-[--color-border]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[--color-foreground]">
                  <TrendingUp className="h-5 w-5" />
                  Performance do Programa
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                    <div className="text-3xl font-bold text-[--color-success] mb-2">0</div>
                    <div className="text-sm text-[--color-muted-foreground]">Total Indicações</div>
                  </div>
                  <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                    <div className="text-3xl font-bold text-[--color-primary] mb-2">0%</div>
                    <div className="text-sm text-[--color-muted-foreground]">Taxa Conversão</div>
                  </div>
                  <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                    <div className="text-3xl font-bold text-[--color-primary] mb-2">R$ 0,00</div>
                    <div className="text-sm text-[--color-muted-foreground]">Receita Gerada</div>
                  </div>
                  <div className="text-center p-6 border border-[--color-border] rounded-lg bg-[--color-card]">
                    <div className="text-3xl font-bold text-[--color-warning] mb-2">0</div>
                    <div className="text-sm text-[--color-muted-foreground]">Indicações/Cliente</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rewards" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card className="bg-[--color-card] border-[--color-border]">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[--color-foreground]">
                  <Gift className="h-5 w-5" />
                  Programa de Recompensas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-[--color-muted-foreground]">
                  <Gift className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Configure recompensas por indicação</p>
                  <p className="text-sm">Sistema de gamificação em desenvolvimento</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <CreateReferralModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};

export default Indicacoes;

