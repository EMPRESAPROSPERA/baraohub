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
import { CompanyProvider } from '@/contexts/CompanyContext';

const ComercialNew: React.FC = () => {
  const [activeTab, setActiveTab] = useState('indicators');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: companyScopeData, isLoading: companyScopeLoading, companies } = useCompanyScope();
  
  // Obter código da empresa a partir do companyId
  const companyCode = useMemo(() => {
    if (!companyScopeData.companyId) return null;
    const company = companies.find(c => c.id === companyScopeData.companyId);
    const code = company?.code || null;
    console.log('🏢 ComercialNew - Company Info:', {
      companyId: companyScopeData.companyId,
      companyName: company?.name,
      companyCode: code,
      allCompanies: companies
    });
    return code;
  }, [companyScopeData.companyId, companies]);

  // Invalidar cache quando trocar empresa
  useEffect(() => {
    if (companyScopeData.companyId) {
      // Invalidar apenas queries específicas do módulo comercial
      queryClient.invalidateQueries({ queryKey: ['quotations', companyScopeData.companyId] });
      queryClient.invalidateQueries({ queryKey: ['quotes', companyScopeData.companyId] });
      queryClient.invalidateQueries({ queryKey: ['customers', companyScopeData.companyId] });
      queryClient.invalidateQueries({ queryKey: ['commercial_leads', companyScopeData.companyId] });
    }
  }, [companyScopeData.companyId, queryClient]);

  if (companyScopeLoading || !companyScopeData.companyId) {
    return (
      <CompanyProvider>
        <PageLayout title="Comercial">
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Carregando dados da empresa...</p>
            </div>
          </div>
        </PageLayout>
      </CompanyProvider>
    );
  }

  return (
    <CompanyProvider>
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
                {companies.length > 1 && (
                  <select 
                    className="text-sm border rounded px-2 py-1"
                    value={companyScopeData.companyId || ''}
                    onChange={(e) => {
                      console.log('🔄 Trocando empresa para:', e.target.value);
                      const selectedCompany = companies.find(c => c.id === e.target.value);
                      console.log('🏢 Empresa selecionada:', selectedCompany);
                      // Força reload da página com nova empresa
                      localStorage.setItem('currentCompanyId', e.target.value);
                      window.location.reload();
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
            {(() => {
              console.log('📋 Renderizando formulário de orçamento:', {
                companyCode,
                companyId: companyScopeData.companyId,
                shouldShowQuotationModule: companyCode === "MOVEIS",
                shouldShowWoodModule: companyCode !== "MOVEIS"
              });
              return companyCode === "MOVEIS" ? <QuotationModule /> : <WoodQuotationModule />;
            })()}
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
    </CompanyProvider>
  );
};

export default ComercialNew;