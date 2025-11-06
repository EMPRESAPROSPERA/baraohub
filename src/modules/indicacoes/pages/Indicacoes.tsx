
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { ReferralTable } from '../components/referrals/ReferralTable';
import { CreateReferralModal } from '../components/referrals/CreateReferralModal';
import { Users, DollarSign, TrendingUp, Gift, Plus } from 'lucide-react';

const Indicacoes = () => {
  const [activeTab, setActiveTab] = useState('referrals');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Indicações
            </h1>
            <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
              Gerencie indicações e programa de recompensas
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => setIsCreateModalOpen(true)}
              className="mp-gradient-button"
            >
              <Plus className="h-4 w-4 mr-2" />
              Nova Indicação
            </Button>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-4 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="referrals" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Users className="h-3 w-3" />
              Indicações
            </TabsTrigger>
            <TabsTrigger 
              value="commissions" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <DollarSign className="h-3 w-3" />
              Comissões
            </TabsTrigger>
            <TabsTrigger 
              value="performance" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <TrendingUp className="h-3 w-3" />
              Performance
            </TabsTrigger>
            <TabsTrigger 
              value="rewards" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Gift className="h-3 w-3" />
              Recompensas
            </TabsTrigger>
          </TabsList>

          <TabsContent value="referrals" className="mt-0 flex-1 min-h-0 overflow-auto">
            <ReferralTable />
          </TabsContent>

          <TabsContent value="commissions" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Gestão de Comissões
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-green-600 mb-2">R$ 12.500</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Total a Pagar</div>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-blue-600 mb-2">R$ 8.200</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Pago este Mês</div>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-purple-600 mb-2">15</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Indicações Pendentes</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Performance do Programa
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-green-600 mb-2">127</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Total Indicações</div>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-blue-600 mb-2">32%</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Taxa Conversão</div>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-purple-600 mb-2">R$ 85.200</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Receita Gerada</div>
                  </div>
                  <div className="text-center p-6 border rounded-lg">
                    <div className="text-3xl font-bold text-orange-600 mb-2">4.2</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Indicações/Cliente</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rewards" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gift className="h-5 w-5" />
                  Programa de Recompensas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
                  <Gift className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Configure recompensas por indicação</p>
                  <p className="text-sm">Sistema de gamificação em desenvolvimento</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal */}
      <CreateReferralModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};

export default Indicacoes;
