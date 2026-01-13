import React, { useState, useEffect, useMemo } from 'react';
import { PageLayout } from '@/modules/comercial/crm/nicho/madereira/comercial/shared/components/PageLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  BarChart3, 
  MessageSquare, 
  Users, 
  Target, 
  // Send, // Desativado - removido do Disparo em Massa
  Settings,
  Contact,
  FileText
} from 'lucide-react';
import { CRMKanban } from '@/modules/comercial/crm/nicho/madereira/components/kanban/CRMKanban';
import CommercialIndicators from '@/modules/gestao/indicadores/nicho/madereira/components/CommercialIndicators';
import { SalesModule } from '@/modules/comercial/vendas';
// import BulkSendInterface from '@/modules/comercial/disparo/_base/components/BulkSendInterface'; // Desativado
import { AtendimentoLiveLayout } from '@/modules/plataforma/atendimento/_base/components/layout/AtendimentoLiveLayout';
import { useConversations } from '@/modules/plataforma/atendimento/_base/hooks/useConversations';
import { StandardPage } from '@/core/ui/library/StandardPage';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ContactsSubMenu } from '../components/ContactsSubMenu';
import { PDFTemplatesManager } from '@/modules/comercial/vendas/nicho/madereira/components/PDFTemplatesManager';
// CompanyProvider removido - usar useCompanyScope() diretamente

// Componente separado para Atendimento (usa hooks próprios e StandardPage)
const AtendimentoModule: React.FC = () => {
  const { data: allConversations = [], isLoading, refetch, loadMore, hasMore } = useConversations();
  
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
      header={{
        title: '',
        description: undefined
      }}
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


// Mapeamento de valores de tabs para rotas URL
const TAB_TO_ROUTE: Record<string, string> = {
  'indicators': 'indicadores',
  'atendimento': 'atendimento',
  'contacts': 'contatos',
  'crm': 'crm',
  'quotations': 'orcamentos',
  'templates': 'templates-pdf',
  'settings': 'configuracoes',
  // 'bulk-send': 'disparo-em-massa', // Desativado
};

// Mapeamento de rotas URL para valores de tabs
const ROUTE_TO_TAB: Record<string, string> = {
  'indicadores': 'indicators',
  'atendimento': 'atendimento',
  'contatos': 'contacts',
  'leads': 'contacts', // Redirecionar leads para contatos
  'crm': 'crm',
  'clientes': 'contacts', // Redirecionar clientes para contatos
  'orcamentos': 'quotations',
  'templates-pdf': 'templates',
  'configuracoes': 'settings',
  // 'disparo-em-massa': 'bulk-send', // Desativado
};

// Importar o novo componente
import { ComercialSettings } from '@/modules/comercial/comercial/pages/ComercialSettings';

const Comercial: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: companyScopeData, isLoading: companyScopeLoading, companies, setCompanyId, isAdmin } = useCompanyScope();

  // Determinar aba ativa baseada na URL
  const activeTab = useMemo(() => {
    // Se estiver em /comercial sem subrota, redirecionar para indicadores
    if (location.pathname === '/comercial') {
      return 'indicators';
    }
    
    // Extrair a última parte da URL (ex: /comercial/leads -> 'leads')
    const pathParts = location.pathname.split('/').filter(Boolean);
    const currentTab = pathParts[pathParts.length - 1];
    
    // Mapear rota para valor de tab (leads e clientes agora redirecionam para contacts)
    const mappedTab = ROUTE_TO_TAB[currentTab] || 'indicators';
    
    // Se for leads ou clientes, redirecionar para contacts
    if (mappedTab === 'contacts' && (currentTab === 'leads' || currentTab === 'clientes')) {
      // Não redirecionar, apenas usar contacts como tab ativa
      return 'contacts';
    }
    
    return mappedTab;
  }, [location.pathname]);

  // Função para mudar de aba (navega para a URL correspondente)
  const handleTabChange = (value: string) => {
    const route = TAB_TO_ROUTE[value] || value;
    navigate(`/comercial/${route}`);
  };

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

  // Redirecionar se estiver na rota base
  useEffect(() => {
    if (location.pathname === '/comercial' || location.pathname === '/comercial/') {
      navigate('/comercial/indicadores', { replace: true });
    }
  }, [location.pathname, navigate]);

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
        <Tabs value={activeTab} onValueChange={handleTabChange} className="h-full flex flex-col">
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
              <TabsTrigger 
                value="indicators" 
                className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
                onClick={() => navigate('/comercial/indicadores')}
              >
                <BarChart3 className="h-4 w-4 flex-shrink-0" />
                <span>Indicadores</span>
              </TabsTrigger>
              <TabsTrigger 
                value="atendimento" 
                className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
                onClick={() => navigate('/comercial/atendimento')}
              >
                <MessageSquare className="h-4 w-4 flex-shrink-0" />
                <span>Atendimento</span>
              </TabsTrigger>
              <TabsTrigger 
                value="contacts" 
                className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
                onClick={() => navigate('/comercial/contatos')}
              >
                <Contact className="h-4 w-4 flex-shrink-0" />
                <span>Contatos</span>
              </TabsTrigger>
              <TabsTrigger 
                value="crm" 
                className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
                onClick={() => navigate('/comercial/crm')}
              >
                <Users className="h-4 w-4 flex-shrink-0" />
                <span>Vendas (CRM)</span>
              </TabsTrigger>
              <TabsTrigger 
                value="quotations" 
                className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
                onClick={() => navigate('/comercial/orcamentos')}
              >
                <Target className="h-4 w-4 flex-shrink-0" />
                <span>Orçamentos</span>
              </TabsTrigger>
              <TabsTrigger 
                value="templates" 
                className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
                onClick={() => navigate('/comercial/templates-pdf')}
              >
                <FileText className="h-4 w-4 flex-shrink-0" />
                <span>Templates PDF</span>
              </TabsTrigger>
              {activeTab === 'settings' && (
                 <TabsTrigger 
                  value="settings" 
                  className="flex items-center gap-2 whitespace-nowrap min-w-fit px-4"
                  onClick={() => navigate('/comercial/configuracoes')}
                >
                  <Settings className="h-4 w-4 flex-shrink-0" />
                  <span>Configurações</span>
                </TabsTrigger>
              )}
            </TabsList>
          </div>

        <div className="flex-1 overflow-hidden">
          {/* Renderizar conteúdo baseado na aba ativa */}
          {activeTab === 'indicators' && (
            <div className="h-full">
              <CommercialIndicators />
            </div>
          )}
          
          {activeTab === 'atendimento' && (
            <div className="h-full">
              <AtendimentoModule />
            </div>
          )}

          {activeTab === 'contacts' && (
            <div className="h-full">
              <ContactsSubMenu />
            </div>
          )}

          {activeTab === 'crm' && (
            <div className="h-full">
              <CRMKanban />
            </div>
          )}

          {activeTab === 'quotations' && (
            <div className="h-full">
              <SalesModule />
            </div>
          )}

          {activeTab === 'templates' && (
            <div className="h-full">
              <PDFTemplatesManager />
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="h-full overflow-y-auto">
              <ComercialSettings />
            </div>
          )}
        </div>
      </Tabs>
      </div>
    </PageLayout>
  );
};

export default Comercial;