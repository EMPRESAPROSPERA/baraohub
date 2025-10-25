
import React from 'react';
import { MarketingCampaignsManager } from '../components/marketing/MarketingCampaignsManager';
import { CampaignSyncPanel } from '../components/marketing/CampaignSyncPanel';
import { AdvancedAnalytics } from '../components/marketing/AdvancedAnalytics';
import { CreativeManager } from '../components/marketing/CreativeManager';
import { ApiCredentialsDialog } from '../components/marketing/ApiCredentialsDialog';
import { MarketingPermissionGuard } from '../components/marketing/MarketingPermissionGuard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { useSearchParams } from 'react-router-dom';
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Info, Settings, Zap } from 'lucide-react';

const Marketing = () => {
  const [searchParams] = useSearchParams();
  const selectedCampaignId = searchParams.get('campaignId');
  const selectedCampaignName = searchParams.get('campaignName');

  // Se há uma campanha selecionada para gerenciar criativos
  if (selectedCampaignId && selectedCampaignName) {
    return (
      <MarketingPermissionGuard>
        <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
          {/* Header */}
          <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Gerenciar Criativos
                </h1>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                  Criação, aprovação e publicação de criativos da campanha
                </p>
              </div>
              <div className="flex items-center gap-2">
                <ApiCredentialsDialog />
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
              
              <CreativeManager 
                campaignId={selectedCampaignId} 
                campaignName={decodeURIComponent(selectedCampaignName)}
              />
            </div>
          </div>
        </div>
      </MarketingPermissionGuard>
    );
  }

  return (
    <MarketingPermissionGuard>
      <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Marketing e Campanhas
              </h1>
              <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                Gerencie suas campanhas publicitárias e métricas de performance
              </p>
            </div>
            <div className="flex items-center gap-2">
              <ApiCredentialsDialog />
            </div>
          </div>
        </div>
        
        {/* Alert */}
        <div className="flex-shrink-0 px-6 py-3 border-b border-border/60 dark:border-border/40 bg-card/50 dark:bg-card/30">
          <Alert>
            <Settings className="h-4 w-4" />
            <AlertDescription>
              <strong>Primeira vez?</strong> Configure suas credenciais de API (Meta/Google) clicando em "Configurar APIs" antes de sincronizar campanhas.
            </AlertDescription>
          </Alert>
        </div>
        
        {/* Content */}
        <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
          <Tabs defaultValue="campaigns" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
              <TabsTrigger 
                value="campaigns" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <Zap className="h-3 w-3" />
                Campanhas & Criativos
              </TabsTrigger>
              <TabsTrigger 
                value="sync" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <Settings className="h-3 w-3" />
                Sincronização
              </TabsTrigger>
              <TabsTrigger 
                value="analytics" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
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
                <CampaignSyncPanel />
              </div>
            </TabsContent>
            
            <TabsContent value="analytics" className="mt-0 flex-1 min-h-0 overflow-auto">
              <AdvancedAnalytics />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </MarketingPermissionGuard>
  );
};

export default Marketing;
