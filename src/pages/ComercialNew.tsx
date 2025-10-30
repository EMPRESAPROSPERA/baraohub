import React, { useState, useEffect, useMemo } from 'react';
import { PageLayout } from '@/components/layout/PageLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  MessageSquare, 
  Users, 
  Target, 
  Send,
  Settings,
  UserPlus
} from 'lucide-react';
import LiveChatInterface from '@/components/comercial/LiveChatInterface';
import CRMKanban from '@/components/comercial/CRMKanban';
import CommercialIndicators from '@/components/comercial/CommercialIndicators';
import QuotationModule from '@/components/comercial/QuotationModule';
import { WoodQuotationModule } from '@/components/comercial/WoodQuotationModule';
import BulkSendInterface from '@/components/comercial/BulkSendInterface';
import CustomerManager from '@/components/comercial/CustomerManager';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
// CompanyProvider removido - usar useCompanyScope() diretamente

const ComercialNew: React.FC = () => {
  const [activeTab, setActiveTab] = useState('indicators');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: companyScopeData, isLoading: companyScopeLoading, companies, setCompanyId, isAdmin } = useCompanyScope();

  // Invalidar cache quando trocar empresa
  useEffect(() => {
    if (companyScopeData.companyId) {
      console.log('[ComercialNew] 🔄 Empresa mudou - invalidando cache:', {
        companyId: companyScopeData.companyId,
        companyCode: companyScopeData.companyCode
      });
      
      // Invalidar apenas queries específicas do módulo comercial
      queryClient.invalidateQueries({ queryKey: ['quotations', companyScopeData.companyId] });
      queryClient.invalidateQueries({ queryKey: ['quotes', companyScopeData.companyId] });
      queryClient.invalidateQueries({ queryKey: ['customers', companyScopeData.companyId] });
      queryClient.invalidateQueries({ queryKey: ['commercial_leads', companyScopeData.companyId] });
    }
  }, [companyScopeData.companyId, queryClient]);

  // Log para debug: qual módulo está sendo renderizado
  useEffect(() => {
    console.log('[ComercialNew] 🎯 Módulo de Orçamentos Ativo:', {
      companyCode: companyScopeData.companyCode,
      modulo: companyScopeData.companyCode === "MOVEIS" ? '🪑 QuotationModule (Móveis)' : '🪵 WoodQuotationModule (Madeiras)'
    });
  }, [companyScopeData.companyCode]);

  if (companyScopeLoading || !companyScopeData.companyId) {
    return (
      <PageLayout title="Comercial">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Carregando dados da empresa...</p>
            </div>
          </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Comercial">
      <div className="h-full">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <div className="border-b border-border bg-card px-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-md">
                  <span className="text-sm font-medium text-primary">
                    Empresa Atual:
                  </span>
                  <span className="text-sm font-semibold">
                    {companies.find(c => c.id === companyScopeData.companyId)?.name || 'Carregando...'}
                  </span>
                </div>
                {/* Só mostra select para admins com mais de uma empresa */}
                {isAdmin && companies.length > 1 && (
                  <select 
                    className="text-sm border rounded px-2 py-1"
                    value={companyScopeData.companyId || ''}
                    onChange={(e) => {
                      const newCompanyId = e.target.value;
                      console.log('🔄 Trocando empresa para:', newCompanyId);
                      const selectedCompany = companies.find(c => c.id === newCompanyId);
                      console.log('🏢 Empresa selecionada:', selectedCompany);
                      
                      // Usar setCompanyId do hook (aplica tema e sanitiza)
                      setCompanyId(newCompanyId);
                      
                      // Invalidar queries do módulo comercial
                      queryClient.invalidateQueries({ queryKey: ['quotations', newCompanyId] });
                      queryClient.invalidateQueries({ queryKey: ['quotes', newCompanyId] });
                      queryClient.invalidateQueries({ queryKey: ['customers', newCompanyId] });
                      queryClient.invalidateQueries({ queryKey: ['commercial_leads', newCompanyId] });
                    }}
                  >
                    {companies.map(company => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => navigate('/comercial/configuracoes')}
              >
                <Settings className="h-4 w-4 mr-2" />
                Configurações
              </Button>
            </div>

            <TabsList className="grid w-fit grid-cols-6">
              <TabsTrigger value="indicators" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Indicadores
              </TabsTrigger>
              <TabsTrigger value="customers" className="flex items-center gap-2">
                <UserPlus className="h-4 w-4" />
                Clientes
              </TabsTrigger>
              <TabsTrigger value="crm" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Vendas (CRM)
              </TabsTrigger>
              <TabsTrigger value="quotations" className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Orçamentos
              </TabsTrigger>
              <TabsTrigger value="bulk-send" className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Disparo em Massa
              </TabsTrigger>
              <TabsTrigger value="live-chat" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Atendimento Live
              </TabsTrigger>
            </TabsList>
          </div>

        <div className="flex-1 overflow-hidden">
          <TabsContent value="indicators" className="h-full m-0">
            <CommercialIndicators />
          </TabsContent>

          <TabsContent value="customers" className="h-full m-0">
            <CustomerManager />
          </TabsContent>

          <TabsContent value="crm" className="h-full m-0">
            <CRMKanban />
          </TabsContent>

          <TabsContent value="quotations" className="h-full m-0">
            {companyScopeData.companyCode === "MOVEIS" ? <QuotationModule /> : <WoodQuotationModule />}
          </TabsContent>

          <TabsContent value="bulk-send" className="h-full m-0">
            <BulkSendInterface />
          </TabsContent>

          <TabsContent value="live-chat" className="h-full m-0">
            <LiveChatInterface />
          </TabsContent>
        </div>
      </Tabs>
      </div>
    </PageLayout>
  );
};

export default ComercialNew;