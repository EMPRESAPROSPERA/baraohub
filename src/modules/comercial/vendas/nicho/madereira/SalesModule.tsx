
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
import { Target, FileText, Settings, BarChart3, List, Settings2, Loader2 } from "lucide-react";
import { useNavigate, useLocation } from 'react-router-dom';
import { ModuleTabbedLayout } from '@/core/ui/Layout/ModuleTabbedLayout';
import { ModuleListToolbar } from '@/core/ui/Layout/ModuleListToolbar'; 
import { SalesImportExport } from './components/SalesImportExport';
import { toast } from "sonner";
import { Collapsible, CollapsibleContent } from "@/core/ui/library/collapsible";
import { Label } from "@/core/ui/library/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";

export const SalesModule = () => {
  const { data: companyScopeData, isLoading } = useCompanyScope();
  const [searchTerm, setSearchTerm] = React.useState("");
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [listViewMode, setListViewMode] = React.useState<'list' | 'grid'>('list');
  const [isFiltersOpen, setIsFiltersOpen] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  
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
  const { data: woodQuotes = [], isLoading: woodLoading, refetch: refetchWood } = useWoodQuotes();
  const { data: furnitureQuotes = [], isLoading: furnitureLoading, refetch: refetchFurniture } = useFurnitureQuotes();
  
  // Niche Logic - STRICT
  const companyCode = companyScopeData?.companyCode?.toUpperCase();
  const isFurniture = companyCode === "MOVEIS";
  const isWood = companyCode === "MADEIRAS";
  
  // Define active context based on strict checks
  // Se não for nenhum dos dois, array vazio (proteção contra vazamento)
  const quotes = isFurniture ? furnitureQuotes : (isWood ? woodQuotes : []);
  const quotesLoading = isFurniture ? furnitureLoading : (isWood ? woodLoading : false);
  const refetch = isFurniture ? refetchFurniture : (isWood ? refetchWood : () => {});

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

  // Calcular métricas em tempo real
  const metrics = React.useMemo(() => {
    const total = quotes.length;
    const active = quotes.filter(q => q.status === 'pending').length;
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
     <div className="hidden md:flex">
          <Button 
            onClick={() => setIsDialogOpen(true)}
            className="h-8 px-4 shadow-sm hover:shadow-md transition-all font-bold text-[11px] uppercase tracking-wide"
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
               actions={
                  <Button 
                    onClick={() => setIsDialogOpen(true)}
                    className="h-8 px-4 shadow-sm hover:shadow-md transition-all font-bold w-full text-xs uppercase tracking-tight bg-gradient-brand text-primary-foreground dark:text-primary-foreground"
                  >
                    Novo Orçamento
                  </Button>
               }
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
                                    <SelectItem value="pending">Pendente</SelectItem>
                                    <SelectItem value="approved">Aprovado</SelectItem>
                                    <SelectItem value="rejected">Rejeitado</SelectItem>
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
                         isLoading={quotesLoading}
                         viewMode={listViewMode}
                         onAdd={() => setIsDialogOpen(true)}
                     />
                  ) : (
                     <WoodQuotationModule 
                         quotes={quotes} 
                         searchTerm={searchTerm} 
                         isLoading={quotesLoading}
                         onAdd={() => setIsDialogOpen(true)}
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
    }
  ];

  return (
    <div className="h-full flex flex-col">
       <ModuleTabbedLayout
          tabs={tabs}
          defaultTab="estatisticas"
          activeTab={currentTab}
          onTabChange={handleTabChange}
          headerActions={headerAction}
       />

      {/* Dialog Unificado para Madeira e Móveis */}
      <SalesQuotationDialog 
          open={isDialogOpen} 
          onOpenChange={setIsDialogOpen} 
          userCompany={companyScopeData?.companyId || ''}
          onSuccess={() => {
                refetch();
                setIsDialogOpen(false);
          }}
      />
    </div>
  );
};
