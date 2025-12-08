/**
 * Página principal de Marketing - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Info, Settings, Zap } from 'lucide-react';
import { MarketingCampaignsManager } from '../components/marketing/MarketingCampaignsManager';
import { CreativeKanbanBoard } from '../components/marketing/CreativeKanbanBoard';

const Marketing = () => {
  const [searchParams] = useSearchParams();
  const selectedCampaignId = searchParams.get('campaignId');
  const selectedCampaignName = searchParams.get('campaignName');

  // Se há uma campanha selecionada para gerenciar criativos
  if (selectedCampaignId && selectedCampaignName) {
    return (
      <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-[--color-foreground]">
                Gerenciar Criativos
              </h1>
              <p className="text-sm text-[--color-muted-foreground]">
                Criação, aprovação e publicação de criativos da campanha
              </p>
            </div>
          </div>
        </div>
        
        {/* Content */}
        <div className="flex-1 min-h-0 overflow-auto p-6">
          <div className="space-y-4">
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>Fluxo de Criativos:</strong> 1. Criar Copy → 2. Adicionar Mídia → 3. Aprovar → 4. Publicar
              </AlertDescription>
            </Alert>
            
            <CreativeKanbanBoard 
              campaignId={selectedCampaignId} 
              campaignName={decodeURIComponent(selectedCampaignName)}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[--color-foreground]">
              Marketing e Campanhas
            </h1>
            <p className="text-sm text-[--color-muted-foreground]">
              Gerencie suas campanhas publicitárias e métricas de performance
            </p>
          </div>
        </div>
      </div>
      
      {/* Alert */}
      <div className="flex-shrink-0 px-6 py-3 border-b border-[--color-border] bg-[--color-card]">
        <Alert>
          <Settings className="h-4 w-4" />
          <AlertDescription>
            <strong>Primeira vez?</strong> Configure suas credenciais de API (Meta/Google) antes de sincronizar campanhas.
          </AlertDescription>
        </Alert>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
        <Tabs defaultValue="campaigns" className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-3 bg-[--color-muted] border border-[--color-border] shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="campaigns" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Zap className="h-3 w-3" />
              Campanhas & Criativos
            </TabsTrigger>
            <TabsTrigger 
              value="sync" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Settings className="h-3 w-3" />
              Sincronização
            </TabsTrigger>
            <TabsTrigger 
              value="analytics" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              📊 Analytics
            </TabsTrigger>
          </TabsList>
            
          <TabsContent value="campaigns" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="space-y-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Como usar:</strong> Crie uma campanha e clique em "Gerenciar Criativos" para acessar o fluxo completo de criação, aprovação e publicação.
                </AlertDescription>
              </Alert>
              <MarketingCampaignsManager />
            </div>
          </TabsContent>
            
          <TabsContent value="sync" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="space-y-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Sincronização Automática:</strong> Configure as credenciais e ative a sincronização para manter seus dados sempre atualizados.
                </AlertDescription>
              </Alert>
              <div className="text-center py-12 text-[--color-muted-foreground]">
                Painel de sincronização será implementado aqui
              </div>
            </div>
          </TabsContent>
            
          <TabsContent value="analytics" className="mt-0 flex-1 min-h-0 overflow-auto">
            <div className="text-center py-12 text-[--color-muted-foreground]">
              Analytics será implementado aqui
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Marketing;

