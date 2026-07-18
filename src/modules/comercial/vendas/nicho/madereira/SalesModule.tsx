
import { useModalState } from '@/core/ui/hooks';
import React from 'react';
import QuotationModule from './components/QuotationModule';
import { WoodQuotationModule } from './components/WoodQuotationModule';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { SalesMetrics } from './components/SalesMetrics';
import { useWoodQuotes } from './hooks/useWoodQuotes';
import { useFurnitureQuotes } from './hooks/useFurnitureQuotes';
import { Button } from "@/core/ui/library/button";
import { CardTitle } from "@/core/ui/library/card";
import { SalesQuotationDialog } from './components/SalesQuotationDialog';

import { SalesSettingsTab } from './components/SalesSettingsTab';
import { PDFTemplatesManager } from './components/PDFTemplatesManager';
import { BarChart3, FileText, List, Loader2, Search, Settings, Settings2, Target, Users } from "lucide-react";
import ClientesMoveisPanel from '@/modules/comercial/clientes/nicho/moveis/components/ClientesMoveisPanel';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/core/ui/library/dialog';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ModuleTabbedLayout } from '@/core/ui/Layout/ModuleTabbedLayout';
import { ModuleListToolbar } from '@/core/ui/Layout/ModuleListToolbar'; 
import { SalesImportExport } from './components/SalesImportExport';
import { toast } from "sonner";
import { Collapsible, CollapsibleContent } from "@/core/ui/library/collapsible";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { NewCustomerModal } from './components/NewCustomerModal';
import type { Customer } from '@/modules/comercial/crm/nicho/madereira/hooks/useCustomers';
import { isMadeirasCompany, isMoveisCompanyCode } from '@/core/constants/companies';
import {
  resolveSalesQuotationCompanyId,
  shouldOpenSalesQuotationDialog,
} from './utils/salesQuotationScope';

export const SalesModule = () => {
  const { data: companyScopeData, isLoading, companies: companyScopeCompanies } = useCompanyScope();
  const [searchTerm, setSearchTerm] = React.useState("");
  const { isOpen, open, close } = useModalState();
  const [isNewCustomerOpen, setIsNewCustomerOpen] = React.useState(false);
  const [isConsultaClienteOpen, setIsConsultaClienteOpen] = React.useState(false);
  const [listViewMode, setListViewMode] = React.useState<'list' | 'grid'>('list');
  const [isFiltersOpen, setIsFiltersOpen] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const queryClient = useQueryClient();
  
  // URL Routing Logic
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect root path to /lista
  React.useEffect(() => {
      if (location.pathname === '/comercial/orcamentos' || location.pathname === '/comercial/orcamentos/') {
          navigate('/comercial/orcamentos/lista', { replace: true });
      }
  }, [location.pathname, navigate]);

  // Extract the last part of the path as the current tab, default to 'lista'
  const currentTab = location.pathname.split('/').pop() === 'orcamentos' ? 'lista' : (location.pathname.split('/').pop() || 'lista');

  const handleTabChange = (value: string) => {
      navigate(`/comercial/orcamentos/${value}`);
  };

  // Hooks para buscar orçamentos
  // Niche Logic - determine early for conditional queries
  const companyCode = companyScopeData?.companyCode?.toUpperCase();
  const isFurniture = isMoveisCompanyCode(companyCode);
  const isWood = isMadeirasCompany(companyCode, companyScopeData?.companyId);

  // Resolve o companyId a partir do companyCode ativo via lista de empresas do
  // useCompanyScope. Corrige o caso em que localStorage.currentCompanyId aponta
  // para outra empresa enquanto o usuário está com o nicho atual selecionado,
  // o que fazia a listagem buscar quote_type errado em hub_company_id errado.
  const resolvedCompanyId = React.useMemo(() => {
    if (!isFurniture) {
      const companyByCode = companyScopeCompanies?.find(
        (company) => (company.code || '').toUpperCase() === companyCode,
      )?.id;
      return companyByCode || companyScopeData?.companyId || undefined;
    }

    return resolveSalesQuotationCompanyId(
      companyCode,
      companyScopeCompanies,
      companyScopeData?.companyId || undefined,
    );
  }, [companyScopeCompanies, companyCode, companyScopeData?.companyId, isFurniture]);

  const handleOpenNewQuotation = React.useCallback(() => {
    if (!isFurniture) {
      open();
      return;
    }
    if (!resolvedCompanyId) {
      toast.error('Não foi possível identificar a empresa ativa. Atualize a página e tente novamente.');
      return;
    }
    open();
  }, [isFurniture, open, resolvedCompanyId]);

  const quotationDialogOpen = shouldOpenSalesQuotationDialog({
    isOpen,
    isFurniture,
    resolvedCompanyId,
    scopedCompanyId: companyScopeData?.companyId || undefined,
  });

  // Hooks para buscar orçamentos — condicionados ao nicho ativo
  const { data: woodQuotes = [], isLoading: woodLoading, refetch: refetchWood } = useWoodQuotes(isWood, resolvedCompanyId);
  const { data: furnitureQuotes = [], isLoading: furnitureLoading, refetch: refetchFurniture } = useFurnitureQuotes(isFurniture, resolvedCompanyId);
  
  
  
  // Define active context based on strict checks
  // Se não for nenhum dos dois, array vazio (proteção contra vazamento)
  const quotes = isFurniture ? furnitureQuotes : (isWood ? woodQuotes : []);
  const quotesLoading = isFurniture ? furnitureLoading : (isWood ? woodLoading : false);
  const refetch = isFurniture ? refetchFurniture : (isWood ? refetchWood : () => {});

  // Calcular métricas em tempo real (declarado ANTES de qualquer early return para preservar ordem dos hooks)
  const metrics = React.useMemo(() => {
    const total = quotes.length;
    const active = quotes.filter(q => ['draft', 'sent'].includes(q.status)).length;
    const totalVolume = quotes.reduce((acc, q) => acc + (q.total_price || 0), 0);
    // Taxa de conversão: (aprovados / total) * 100
    const approved = quotes.filter(q => q.status === 'approved').length;
    const conversion = total > 0 ? (approved / total) * 100 : 0;

    return {
      totalQuotes: total,
      activeQuotes: active,
      conversionRate: Math.round(conversion),
      monthlyVolume: totalVolume
    };
  }, [quotes]);

  // Show nothing or error if niche is unknown (and not loading)
  // IMPORTANTE: Só mostrar erro se já carregou (isLoading false) e não identificou nicho
  if (!isLoading && !isFurniture && !isWood) {
      return (
          <div className="flex h-full w-full items-center justify-center bg-background">
              <div className="flex flex-col items-center gap-4 text-muted-foreground p-8 text-center max-w-md border rounded-lg bg-card shadow-sm">
                  <div className="p-3 bg-muted rounded-full">
                      <Settings2 className="h-8 w-8 text-muted-foreground/50" />
                  </div>
                  <div className="space-y-2">
                       <h3 className="font-semibold text-lg text-foreground">Módulo Comercial Não Configurado</h3>
                       <p className="text-sm">Esta empresa não possui um nicho de vendas definido (Móveis ou Madeiras) no sistema.</p>
                  </div>
                  
                  <div className="text-xs bg-muted/50 p-2 rounded w-full border font-mono">
                      Depuração:<br/>
                      Company ID: {companyScopeData?.companyId || 'Desconhecido'}<br/>
                      Company Code: {companyCode || 'N/A'}
                  </div>
              </div>
          </div>
      );
  }

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
         <div className="flex flex-col items-center gap-2 text-muted-foreground">
             <Loader2 className="h-8 w-8 animate-spin text-primary" />
             <p>Carregando módulo de vendas...</p>
         </div>
      </div>
    );
  }

  // Removed duplicate isFurniture declaration
  // Removed early return for isFurniture to enable ModuleTabbedLayout


  // Header Action Button (Desktop Only)
  const headerAction = (
     <div className="hidden md:flex items-center gap-2">
          {isFurniture && (
            <>
              <Button
                variant="default"
                size="sm"
                onClick={() => setIsConsultaClienteOpen(true)}
                className="h-8 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary text-[11px] font-bold uppercase tracking-wider gap-2 shadow-sm"
              >
                <Search className="h-3.5 w-3.5" />
                Consulta de Cliente
              </Button>
              <NewCustomerModal
                open={isNewCustomerOpen}
                onOpenChange={setIsNewCustomerOpen}
                companyId={companyScopeData?.companyId}
                onCustomerCreated={() => {
                  queryClient.invalidateQueries({ queryKey: ['customers', companyScopeData?.companyId] });
                  queryClient.invalidateQueries({ queryKey: ['customers'] });
                }}
                onCustomerCreatedFull={(customer: Customer) => {
                  queryClient.invalidateQueries({ queryKey: ['customers', companyScopeData?.companyId] });
                  queryClient.invalidateQueries({ queryKey: ['customers'] });
                  toast.success(`Cliente ${customer.name} cadastrado`);
                }}
              />
            </>
          )}
          <Button
            size="sm"
            onClick={handleOpenNewQuotation}
            className="h-8 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary text-[11px] font-bold uppercase tracking-wider shadow-sm"
          >
            Novo Orçamento
          </Button>
      </div>
  );


  // Define tabs configuration
  const tabs = [
    {
      value: 'estatisticas',
      label: 'Estatísticas',
      icon: BarChart3,
      content: (
        <div className="h-full flex flex-col bg-muted/5">
            <ModuleListToolbar 
              title={
                 <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    <span className="font-semibold text-sm">Estatísticas de Vendas</span>
                 </div>
              }
            />
            <div className="h-full overflow-y-auto p-4 md:p-6 custom-scrollbar">
                <SalesMetrics 
                        totalQuotes={metrics.totalQuotes} 
                        activeQuotes={metrics.activeQuotes}
                        conversionRate={metrics.conversionRate}
                        monthlyVolume={metrics.monthlyVolume}
                    />
            </div>
        </div>
      )
    },
    {
       value: 'lista',
       label: 'Lista',
       icon: List,
       content: (
          <div className="h-full flex flex-col">
             
             {/* Shared ModuleListToolbar for both niches */}
            <ModuleListToolbar 
               title={
                   <div className="flex items-center gap-2">
                       <Target className="h-4 w-4" />
                       {isFurniture ? "Orçamentos de Móveis" : "Orçamentos de Madeiras"}
                   </div>
               }
               searchValue={searchTerm}
               onSearchChange={setSearchTerm}
               searchPlaceholder="Buscar por cliente, documento ou ID..."
               viewMode={listViewMode}
               onViewModeChange={setListViewMode}
               isFiltersOpen={isFiltersOpen}
               onFilterToggle={() => setIsFiltersOpen(!isFiltersOpen)}
               hasActiveFilters={statusFilter !== 'all'}

               settings={
                  <SalesImportExport 
                    quotes={quotes} 
                    onConfigureColumns={() => {
                         // Placeholder for column config
                         toast.info("Configuração de colunas em breve.");
                    }}
                  />
               }
            />

            {/* Área de Filtros Expansível */}
            <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
                <CollapsibleContent className="border-b bg-muted/20">
                   <div className="p-4 md:px-6 py-6 space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
                             <div className="space-y-1">
                                <Label className="text-xs font-medium">Status</Label>
                                <Select value={statusFilter} onValueChange={setStatusFilter}>
                                  <SelectTrigger className="h-9 bg-background">
                                    <SelectValue placeholder="Todos" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    <SelectItem value="draft">Rascunho</SelectItem>
                                    <SelectItem value="sent">Solicitação</SelectItem>
                                    <SelectItem value="approved">Aprovado</SelectItem>
                                    <SelectItem value="won">Pedido</SelectItem>
                                    <SelectItem value="lost">Perdido</SelectItem>
                                    <SelectItem value="rejected">Rejeitado</SelectItem>
                                    <SelectItem value="cancelled">Cancelado</SelectItem>
                                  </SelectContent>
                                </Select>
                             </div>
                        </div>
                   </div>
                </CollapsibleContent>
            </Collapsible>

           <div className="flex-1 flex flex-col min-h-0 relative"> 
                {isFurniture ? (
                     <QuotationModule 
                         quotes={quotes}
                         searchTerm={searchTerm}
                         statusFilter={statusFilter}
                         isLoading={quotesLoading}
                         viewMode={listViewMode}
                         onAdd={handleOpenNewQuotation}
                     />
                  ) : (
                     <WoodQuotationModule 
                         quotes={quotes} 
                         companyId={resolvedCompanyId}
                         searchTerm={searchTerm} 
                         statusFilter={statusFilter}
                         isLoading={quotesLoading}
                         onAdd={handleOpenNewQuotation}
                     />
                  )}
            </div>
          </div>
       )
    },
    {
       value: 'templates',
       label: 'Templates',
       icon: FileText,
       content: <PDFTemplatesManager />
    },
    {
       value: 'configuracoes',
       label: 'Configurações',
       icon: Settings,
       content: <SalesSettingsTab />
    },
    // Aba exclusiva Móveis — Madeiras nunca recebe (gate explícito abaixo)
    ...(isFurniture ? [{
       value: 'clientes',
       label: 'Clientes',
       icon: Users,
       content: <ClientesMoveisPanel />
    }] : [])
  ];

  return (
    <div className="h-full flex flex-col">
        <ModuleTabbedLayout
           tabs={tabs}
           defaultTab="estatisticas"
           activeTab={currentTab}
           onTabChange={handleTabChange}
           headerActions={headerAction}
           headerLayout="split"
           tabsVariant="button-group"
        />

      {/*
        O ID resolvido pelo código da empresa ativa é a fonte de verdade do wizard.
        Divergências transitórias do ID persistido não podem transformar o clique em
        uma ação silenciosa nem reabrir dados de outra empresa.
      */}
      <SalesQuotationDialog
        open={quotationDialogOpen}
        onOpenChange={(val) => val ? handleOpenNewQuotation() : close()}
        userCompany={resolvedCompanyId || ''}
        onSuccess={() => {
          refetch();
          close();
        }}
      />


      {/* Popup: Consulta de Clientes (Móveis) */}
      {isFurniture && (
        <Dialog open={isConsultaClienteOpen} onOpenChange={setIsConsultaClienteOpen}>
          <DialogContent className="max-w-5xl w-[95vw] h-[85vh] p-0 overflow-hidden flex flex-col">
            <DialogHeader className="px-6 pt-5 pb-2 border-b">
              <DialogTitle className="flex items-center gap-2 text-primary">
                <Search className="h-5 w-5" />
                Consulta de Clientes — Barão dos Móveis
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 min-h-0 overflow-hidden">
              <ClientesMoveisPanel />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
