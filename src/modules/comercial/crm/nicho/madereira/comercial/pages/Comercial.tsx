import React, { useState, useEffect, useMemo } from 'react';
import { PageLayout } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/PageLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  MessageSquare, 
  Users, 
  Target, 
  Send,
  Settings,
  UserPlus,
  Phone,
  UserCog,
  Contact
} from 'lucide-react';
import { CRMKanban } from '@/modules/comercial/crm/nicho/madereira/components/kanban/CRMKanban';
import CommercialIndicators from '@/modules/gestao/indicadores/nicho/madereira/components/CommercialIndicators';
import { SalesModule } from '@/modules/comercial/vendas';
import BulkSendInterface from '@/modules/comercial/disparo/_base/components/BulkSendInterface';
import CustomerManager from '@/modules/comercial/crm/nicho/madereira/components/CustomerManager';
import WhatsAppContactsList from '@/modules/plataforma/atendimento/_base/components/WhatsAppContactsList';
import LeadsList from '@/modules/plataforma/atendimento/_base/components/LeadsList';
import { AtendimentoLiveLayout } from '@/modules/plataforma/atendimento/_base/components/layout/AtendimentoLiveLayout';
import { useConversations } from '@/modules/plataforma/atendimento/_base/hooks/useConversations';
import { StandardPage } from '@/core/ui/library/StandardPage';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
// CompanyProvider removido - usar useCompanyScope() diretamente

// Componente separado para Atendimento (usa hooks próprios e StandardPage)
const AtendimentoModule: React.FC = () => {
  const { data: allConversations = [], isLoading, refetch } = useConversations();
  
  const queueConversations = React.useMemo(() => 
    allConversations.filter(c => {
      const status = c.conv_status || c.status;
      return (status === 'pending' || status === 'aberta' || status === 'aguardando' || status === 'open') && !(c.conv_assigned_to || c.assigned_to);
    }), [allConversations]
  );
  
  const activeConversations = React.useMemo(() =>
    allConversations.filter(c => {
      const status = c.conv_status || c.status;
      return (status === 'assigned' || status === 'atribuida' || status === 'ativa') && (c.conv_assigned_to || c.assigned_to);
    }), [allConversations]
  );

  return (
    <StandardPage
      variant="live"
      showHeader={false}
      loading={isLoading}
      loadingProps={{
        variant: 'default'
      }}
      container={{
        className: 'p-0 m-0 h-full'
      }}
      content={{
        className: 'p-0 h-full',
        padding: false
      }}
    >
      <div className="h-full flex flex-col">
        <AtendimentoLiveLayout
          allConversations={allConversations}
          queueConversations={queueConversations}
          activeConversations={activeConversations}
          isLoading={isLoading}
          onRefreshQueue={refetch}
        />
      </div>
    </StandardPage>
  );
};

const Comercial: React.FC = () => {
  const [activeTab, setActiveTab] = useState('indicators');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: companyScopeData, isLoading: companyScopeLoading, companies, setCompanyId, isAdmin } = useCompanyScope();

  // Invalidar cache quando trocar empresa
  useEffect(() => {
    if (companyScopeData.companyId) {
      console.log('[Comercial] 🔄 Empresa mudou - invalidando cache:', {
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
    console.log('[Comercial] 🎯 Módulo de Orçamentos Ativo:', {
      companyCode: companyScopeData.companyCode,
      modulo: 'SalesModule (Generic Interface)'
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

            <TabsList className="inline-flex h-auto w-full overflow-x-auto scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
              <TabsTrigger value="indicators" className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4">
                <BarChart3 className="h-4 w-4 flex-shrink-0" />
                <span>Indicadores</span>
              </TabsTrigger>
              <TabsTrigger value="atendimento" className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4">
                <MessageSquare className="h-4 w-4 flex-shrink-0" />
                <span>Atendimento</span>
              </TabsTrigger>
              <TabsTrigger value="contacts" className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4">
                <Contact className="h-4 w-4 flex-shrink-0" />
                <span>Contatos</span>
              </TabsTrigger>
              <TabsTrigger value="leads" className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4">
                <UserCog className="h-4 w-4 flex-shrink-0" />
                <span>Leads</span>
              </TabsTrigger>
              <TabsTrigger value="crm" className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4">
                <Users className="h-4 w-4 flex-shrink-0" />
                <span>Vendas (CRM)</span>
              </TabsTrigger>
              <TabsTrigger value="customers" className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4">
                <UserPlus className="h-4 w-4 flex-shrink-0" />
                <span>Clientes</span>
              </TabsTrigger>
              <TabsTrigger value="quotations" className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4">
                <Target className="h-4 w-4 flex-shrink-0" />
                <span>Orçamentos</span>
              </TabsTrigger>
              <TabsTrigger value="bulk-send" className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4">
                <Send className="h-4 w-4 flex-shrink-0" />
                <span>Disparo em Massa</span>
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

          <TabsContent value="atendimento" className="h-full m-0">
            <AtendimentoModule />
          </TabsContent>

          <TabsContent value="leads" className="h-full m-0">
            <LeadsList />
          </TabsContent>

          <TabsContent value="contacts" className="h-full m-0">
            <WhatsAppContactsList />
          </TabsContent>

          <TabsContent value="crm" className="h-full m-0">
            <CRMKanban />
          </TabsContent>

          <TabsContent value="quotations" className="h-full m-0">
            <SalesModule />
          </TabsContent>

          <TabsContent value="bulk-send" className="h-full m-0">
            <BulkSendInterface />
          </TabsContent>
        </div>
      </Tabs>
      </div>
    </PageLayout>
  );
};

export default Comercial;