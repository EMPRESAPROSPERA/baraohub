
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { SecurityAudit } from '../components/security/SecurityAudit';
import { BIOverview } from '../components/management/BIOverview';
import { PartnerManagement } from '@/modules/gestao/parceiros/nicho/madereira/components/partners/PartnerManagement';
import { CreatePartnerModal } from '@/modules/gestao/parceiros/nicho/madereira/components/partners/CreatePartnerModal';
import { Shield, BarChart3, Settings, Users, AlertTriangle, Handshake, Plus } from 'lucide-react';
import { useAlerts } from '../hooks/useManagement';

const Gestao = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isCreatePartnerModalOpen, setIsCreatePartnerModalOpen] = useState(false);
  const { data: alerts } = useAlerts();

  const unreadAlerts = alerts?.filter(alert => !alert.is_read).length || 0;

  return (
    <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
        <div>
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Gestão e Administração
          </h1>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
            Painel administrativo e business intelligence
          </p>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-7 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="overview" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <BarChart3 className="h-3 w-3" />
              <span className="hidden sm:inline">Visão Geral</span>
            </TabsTrigger>
            <TabsTrigger 
              value="bi" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <BarChart3 className="h-3 w-3" />
              <span className="hidden sm:inline">BI</span>
            </TabsTrigger>
            <TabsTrigger 
              value="partners" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Handshake className="h-3 w-3" />
              <span className="hidden sm:inline">Parceiros</span>
            </TabsTrigger>
            <TabsTrigger 
              value="security" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Shield className="h-3 w-3" />
              <span className="hidden sm:inline">Segurança</span>
            </TabsTrigger>
            <TabsTrigger 
              value="alerts" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <AlertTriangle className="h-3 w-3" />
              <span className="hidden sm:inline">Alertas {unreadAlerts > 0 && `(${unreadAlerts})`}</span>
            </TabsTrigger>
            <TabsTrigger 
              value="users" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Users className="h-3 w-3" />
              <span className="hidden sm:inline">Usuários</span>
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
            >
              <Settings className="h-3 w-3" />
              <span className="hidden sm:inline">Configurações</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="grid gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Sistema MP Consórcios ERP</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 border rounded-lg">
                    <Shield className="h-8 w-8 mx-auto mb-2 text-green-600" />
                    <div className="font-semibold">Segurança</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">RLS Ativo</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <BarChart3 className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                    <div className="font-semibold">Analytics</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Métricas em Tempo Real</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <Users className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                    <div className="font-semibold">Usuários</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">Gestão Centralizada</div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <Settings className="h-8 w-8 mx-auto mb-2 text-orange-600" />
                    <div className="font-semibold">Integrações</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/80">APIs Conectadas</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Status dos Módulos */}
            <Card>
              <CardHeader>
                <CardTitle>Status dos Módulos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { name: 'Dashboard', status: 'Ativo', color: 'green' },
                    { name: 'Comercial/CRM', status: 'Ativo', color: 'green' },
                    { name: 'Financeiro', status: 'Ativo', color: 'green' },
                    { name: 'Marketing', status: 'Ativo', color: 'green' },
                    { name: 'Atendimento', status: 'Ativo', color: 'green' },
                    { name: 'Pós-venda', status: 'Ativo', color: 'green' },
                    { name: 'Planejamento', status: 'Ativo', color: 'green' },
                    { name: 'Indicações', status: 'Ativo', color: 'green' },
                    { name: 'Parceiros', status: 'Ativo', color: 'green' },
                  ].map((module) => (
                    <div key={module.name} className="flex items-center justify-between p-3 border rounded-lg">
                      <span className="font-medium">{module.name}</span>
                      <span className={`text-${module.color}-600 font-semibold`}>{module.status}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            </div>
          </TabsContent>

          <TabsContent value="bi" className="mt-0 flex-1 min-h-0 overflow-auto">
            <BIOverview />
          </TabsContent>

          <TabsContent value="partners" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold">Gestão de Parceiros</h3>
                <p className="text-sm text-muted-foreground">Administração de parceiros e seus clientes</p>
              </div>
              <Button 
                className="shadow-lg"
                onClick={() => setIsCreatePartnerModalOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Cadastrar Parceiro
              </Button>
            </div>
              <PartnerManagement />
            </div>
          </TabsContent>

          <TabsContent value="security" className="mt-0 flex-1 min-h-0 overflow-auto">
            <SecurityAudit />
          </TabsContent>

          <TabsContent value="alerts" className="mt-0 flex-1 min-h-0 overflow-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Central de Alertas
                {unreadAlerts > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                    {unreadAlerts}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {alerts?.length ? (
                <div className="space-y-3">
                  {alerts.slice(0, 10).map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-4 border rounded-lg ${alert.is_read ? 'bg-gray-50' : 'bg-background dark:bg-background border-blue-200'}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{alert.title}</h4>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            alert.alert_type === 'error' ? 'bg-red-100 text-red-800' :
                            alert.alert_type === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                            alert.alert_type === 'success' ? 'bg-green-100 text-green-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {alert.alert_type}
                          </span>
                          {!alert.is_read && (
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">{alert.message}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(alert.created_at).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum alerta encontrado</p>
                </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card>
              <CardHeader>
                <CardTitle>Gerenciamento de Usuários</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground dark:text-muted-foreground/70">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Funcionalidade em desenvolvimento</p>
                  <p className="text-sm">Gerenciamento de usuários será implementado usando Supabase Auth</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="mt-0 flex-1 min-h-0 overflow-auto">
          <Card>
            <CardHeader>
              <CardTitle>Configurações do Sistema</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">Row Level Security (RLS)</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/70">Controle de acesso por usuário</div>
                  </div>
                  <div className="text-green-600 font-semibold">ATIVO</div>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">Auditoria de Segurança</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/70">Log de atividades dos usuários</div>
                  </div>
                  <div className="text-green-600 font-semibold">ATIVO</div>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">Integrações WhatsApp</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/70">Atendimento via n8n</div>
                  </div>
                  <div className="text-blue-600 font-semibold">CONFIGURADO</div>
                </div>
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">API Asaas</div>
                    <div className="text-sm text-muted-foreground dark:text-muted-foreground/70">Sincronização financeira</div>
                  </div>
                  <div className="text-blue-600 font-semibold">CONFIGURADO</div>
                </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Modal */}
      <CreatePartnerModal 
        isOpen={isCreatePartnerModalOpen}
        onClose={() => setIsCreatePartnerModalOpen(false)}
      />
    </div>
  );
};

export default Gestao;
