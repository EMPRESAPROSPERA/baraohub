import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ModularLayout } from '@/core/ui/Layout/ModularLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  BarChart3, 
  MessageSquare, 
  Users, 
  Target, 
  // Send, // Desativado - removido do Disparo em Massa
  Settings,
  Contact,
  FileText,
  Store,
  ArrowLeft,
  PackageCheck
} from 'lucide-react';
// CRMKanban removido - CRM externo será utilizado
import CommercialIndicators from '@/modules/gestao/indicadores/nicho/madereira/components/CommercialIndicators';
import { SalesModule } from '@/modules/comercial/vendas';
// import BulkSendInterface from '@/modules/comercial/disparo/_base/components/BulkSendInterface'; // Desativado
import { AtendimentoLiveLayout } from '@/modules/plataforma/atendimento/_base/components/layout/AtendimentoLiveLayout';
import { useConversations } from '@/modules/plataforma/atendimento/_base/hooks/useConversations';
import { StandardPage } from '@/core/ui/library/StandardPage';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { NoCompanyAccess } from "@/core/ui/components/NoCompanyAccess";
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ContactsSubMenu } from '../components/ContactsSubMenu';
import { PDFTemplatesManager } from '@/modules/comercial/vendas/nicho/madereira/components/PDFTemplatesManager';
import { isMadeirasCompany, isMoveisCompanyCode } from '@/core/constants/companies';
import EncomendasMoveis from '@/modules/comercial/encomendas/nicho/moveis';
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
    <div className="h-full flex flex-col">
      <AtendimentoLiveLayout
        allConversations={allConversations}
        queueConversations={queueConversations}
        activeConversations={activeConversations}
        isLoading={isLoading}
        onRefreshQueue={refetch}
      />
    </div>
  );
};


// Mapeamento de valores de tabs para rotas URL
const TAB_TO_ROUTE: Record<string, string> = {
  'indicators': 'indicadores',
  // 'atendimento': 'atendimento',
  'contacts': 'clientes',
  // 'crm': 'crm',
  'quotations': 'orcamentos',
  'fulfillment': 'encomendas',
  // 'templates': 'templates-pdf',
  'settings': 'configuracoes',
  // 'bulk-send': 'disparo-em-massa', // Desativado
};

// Mapeamento de rotas URL para valores de tabs
const ROUTE_TO_TAB: Record<string, string> = {
  'indicadores': 'indicators',
  // 'atendimento': 'atendimento',
  'contacts': 'contacts',
  'contatos': 'contacts',
  'leads': 'contacts', // Redirecionar leads para contatos
  // 'crm': 'crm',
  'clientes': 'contacts', // Redirecionar clientes para contatos
  'orcamentos': 'quotations',
  'encomendas': 'fulfillment',
  // 'templates-pdf': 'templates',
  'configuracoes': 'settings',
  // 'disparo-em-massa': 'bulk-send', // Desativado
};

// Importar o novo componente
import { ComercialSettingsContent } from '@/modules/comercial/home/pages/ComercialSettings';

const Comercial: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: companyScopeData, isLoading: companyScopeLoading, companies, setCompanyId, isAdmin } = useCompanyScope();
  const isMadeiras = isMadeirasCompany(companyScopeData.companyCode, companyScopeData.companyId);
  const isMoveis = isMoveisCompanyCode(companyScopeData.companyCode);
  const defaultTab = isMoveis ? 'quotations' : 'indicators';
  const defaultRoute = isMoveis ? '/comercial/orcamentos' : '/comercial/indicadores';

  // Determinar aba ativa baseada na URL
  const activeTab = useMemo(() => {
    // Se estiver em /comercial sem subrota, usar a aba padrão do nicho
    if (location.pathname === '/comercial' || location.pathname === '/comercial/') {
      return defaultTab;
    }
    
    // Extrair partes do path
    const pathParts = location.pathname.split('/').filter(Boolean);
    
    // Verificar se alguma parte do path corresponde a uma rota conhecida
    // Prioridade para definir a aba pai (ex: /comercial/orcamentos/lista -> 'orcamentos' -> 'quotations')
    for (const part of pathParts) {
        if (ROUTE_TO_TAB[part]) {
            const mapped = ROUTE_TO_TAB[part];
             // Se for leads ou clientes, redirecionar para contacts
            if (mapped === 'contacts' && (part === 'leads' || part === 'clientes')) {
                return 'contacts';
            }
            return mapped;
        }
    }

    // Fallback normal
    const currentTab = pathParts[pathParts.length - 1];
    const mappedTab = ROUTE_TO_TAB[currentTab] || defaultTab;
    
    // Se for leads ou clientes, redirecionar para contacts
    if (mappedTab === 'contacts' && (currentTab === 'leads' || currentTab === 'clientes')) {
      return 'contacts';
    }
    
    return mappedTab;
  }, [location.pathname, defaultTab]);

  // Função para mudar de aba (navega para a URL correspondente)
  const handleTabChange = (value: string) => {
    const route = TAB_TO_ROUTE[value] || value;
    navigate(`/comercial/${route}`);
  };

  // Invalidar cache apenas quando trocar de empresa (não no primeiro mount).
  // Evita reabrir loading dos filhos recém-populados pelo SalesModule.
  const previousCompanyIdRef = useRef<string | null>(null);
  useEffect(() => {
    const currentId = companyScopeData.companyId;
    const previousId = previousCompanyIdRef.current;

    if (currentId && previousId && currentId !== previousId) {
      console.log('[Comercial] 🔄 Empresa mudou - invalidando cache:', {
        from: previousId,
        to: currentId,
        companyCode: companyScopeData.companyCode
      });
      queryClient.invalidateQueries({ queryKey: ['quotations', currentId] });
      queryClient.invalidateQueries({ queryKey: ['quotes', currentId] });
      queryClient.invalidateQueries({ queryKey: ['customers', currentId] });
      queryClient.invalidateQueries({ queryKey: ['commercial_leads', currentId] });
    }

    if (currentId) {
      previousCompanyIdRef.current = currentId;
    }
  }, [companyScopeData.companyId, companyScopeData.companyCode, queryClient]);

  // Log para debug: qual módulo está sendo renderizado
  useEffect(() => {
    if (companyScopeData.companyCode) {
      console.log('[Comercial] 🎯 Módulo de Orçamentos Ativo:', {
        companyCode: companyScopeData.companyCode,
        modulo: 'SalesModule (Generic Interface)'
      });
    }
  }, [companyScopeData.companyCode]);

  // Redirecionar se estiver na rota base (por nicho)
  useEffect(() => {
    if (location.pathname === '/comercial' || location.pathname === '/comercial/') {
      navigate(defaultRoute, { replace: true });
    }
  }, [location.pathname, navigate, defaultRoute]);

  if (companyScopeLoading) {
    return (
      <ModularLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Carregando dados da empresa...</p>
            </div>
          </div>
      </ModularLayout>
    );
  }

  // P0 fix 27/04/2026: usuário sem empresa vinculada vê card amigável
  if (!companyScopeData.companyId) {
    return (
      <ModularLayout>
        <NoCompanyAccess />
      </ModularLayout>
    );
  }

  const tabTriggerClass = "rounded-t-xl rounded-b-none border-b-2 border-transparent px-4 py-3 font-medium text-muted-foreground transition-all hover:bg-muted/50 data-[state=active]:border-primary data-[state=active]:bg-muted/30 data-[state=active]:text-foreground data-[state=active]:shadow-none relative flex items-center gap-2";

  const customTitle = (
    <div className="flex items-center gap-2">
      <div className="p-1.5 bg-primary/10 rounded-lg">
        <Store className="h-5 w-5 text-primary" />
      </div>
      <div className="flex flex-col">
        <h1 className="text-sm font-semibold text-foreground leading-none">Comercial</h1>
        <span className="text-xs text-muted-foreground mt-0.5">Gestão de Vendas</span>
      </div>
    </div>
  );

  return (
    <ModularLayout>
      <div className="h-[calc(100vh-7rem)] bg-background mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border">
        {/* Content Area - Tabs control the view */}
        <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <Tabs value={activeTab} onValueChange={handleTabChange} className="flex flex-col h-full">
            
            {/* Tabs List within the Envelope - Sticky Top */}
            <div className="flex-shrink-0 px-4 pt-3 pb-0 border-b border-border bg-muted/40 backdrop-blur-sm relative min-h-[60px] flex items-end justify-center z-10">
              {/* Left: Back Button & Title */}
              <div className="absolute left-4 top-1/2 -translate-y-[calc(50%-1px)] flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full h-8 w-8 hover:bg-muted/50"
                  onClick={() => navigate('/home')}
                  title="Voltar"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                
                <div className="h-8 w-px bg-border/50 hidden md:block" />
                
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-primary/10 rounded-lg">
                    <Store className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex flex-col">
                    <h1 className="text-sm font-semibold text-foreground leading-none">Comercial</h1>
                    <span className="text-xs text-muted-foreground mt-0.5">Gestão de Vendas</span>
                  </div>
                </div>
              </div>

              {/* Center: Tabs */}
              <TabsList className="bg-transparent h-auto p-0 gap-4">
                 {!isMoveis && (
                   <TabsTrigger value="indicators" className={tabTriggerClass}>
                     <BarChart3 className="h-4 w-4" />
                     <span>Indicadores</span>
                   </TabsTrigger>
                 )}
                 {/* 
                 <TabsTrigger value="atendimento" className={tabTriggerClass}>
                   <MessageSquare className="h-4 w-4" />
                   <span>Atendimento</span>
                 </TabsTrigger>
                 */}
                 {isMadeiras && (
                   <TabsTrigger value="contacts" className={tabTriggerClass}>
                     <Contact className="h-4 w-4" />
                     <span>Clientes</span>
                   </TabsTrigger>
                 )}
                 {/*
                 <TabsTrigger value="crm" className={tabTriggerClass}>
                   <Users className="h-4 w-4" />
                   <span>Vendas (CRM)</span>
                 </TabsTrigger>
                 */}
                 <TabsTrigger value="quotations" className={tabTriggerClass}>
                   <Target className="h-4 w-4" />
                   <span>Orçamentos</span>
                 </TabsTrigger>
                 {isMoveis && (
                   <TabsTrigger value="fulfillment" className={tabTriggerClass}>
                     <PackageCheck className="h-4 w-4" />
                     <span>Encomendas</span>
                   </TabsTrigger>
                 )}
                 {/*
                 <TabsTrigger value="templates" className={tabTriggerClass}>
                   <FileText className="h-4 w-4" />
                   <span>Templates</span>
                 </TabsTrigger>
                 */}
              </TabsList>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-hidden relative">
               {!isMoveis && (
                 <TabsContent value="indicators" className="h-full m-0 data-[state=inactive]:hidden">
                    <div className="h-full overflow-y-auto p-4 md:p-6 space-y-6">
                      <CommercialIndicators />
                    </div>
                 </TabsContent>
               )}

               {/* 
               <TabsContent value="atendimento" className="h-full m-0 data-[state=inactive]:hidden">
                  <AtendimentoModule />
               </TabsContent>
               */}

               {isMadeiras && (
                 <TabsContent value="contacts" className="h-full m-0 data-[state=inactive]:hidden">
                    <ContactsSubMenu />
                 </TabsContent>
               )}

               {/*
               <TabsContent value="crm" className="h-full m-0 data-[state=inactive]:hidden">
                  <CRMKanban />
               </TabsContent>
               */}

               <TabsContent value="quotations" className="h-full m-0 data-[state=inactive]:hidden">
                  <SalesModule />
               </TabsContent>

               {isMoveis && (
                 <TabsContent value="fulfillment" className="h-full m-0 data-[state=inactive]:hidden">
                   <EncomendasMoveis />
                 </TabsContent>
               )}

               {/*
               <TabsContent value="templates" className="h-full m-0 data-[state=inactive]:hidden">
                  <PDFTemplatesManager />
               </TabsContent>
               */}

               <TabsContent value="settings" className="h-full m-0 data-[state=inactive]:hidden">
                  <div className="h-full overflow-y-auto">
                     <ComercialSettingsContent />
                  </div>
               </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </ModularLayout>
  );
};

export default Comercial;
