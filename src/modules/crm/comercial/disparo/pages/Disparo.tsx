import React, { useState, useCallback, useMemo } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { PenTool, Image, Send } from 'lucide-react';
import { CopyTab } from '../components/disparo/CopyTab';
import { CreativeTab } from '../components/disparo/CreativeTab';
import { SendTab } from '../components/disparo/SendTab';
import { ErrorBoundary } from '../components/disparo/ErrorBoundary';
import { shallowEqual, debounce, logWithTimestamp } from '../utils/objectUtils';
import { CampaignData } from '../types';

const ComercialDisparo = () => {
  logWithTimestamp('ComercialDisparo', 'Componente inicializado');
  
  const [currentTab, setCurrentTab] = useState('copy');
  const [campaignData, setCampaignData] = useState<CampaignData>({
    name: '',
    message: '',
    image_url: '',
    video_url: '',
    funnel_id: '',
    stage: '',
    json_config: {}
  });

  // Debounced update function to prevent excessive re-renders
  const debouncedSetCampaignData = useMemo(
    () => debounce((newData: CampaignData) => {
      logWithTimestamp('ComercialDisparo', 'Atualizando dados da campanha (debounced)', newData);
      setCampaignData(newData);
    }, 300),
    []
  );

  // Optimized update function with shallow comparison
  const updateCampaignData = useCallback((updates: Partial<CampaignData>) => {
    logWithTimestamp('ComercialDisparo', 'updateCampaignData chamado', updates);
    
    setCampaignData(prev => {
      const newData = { ...prev, ...updates };
      
      // Use shallow comparison instead of JSON.stringify for better performance
      if (shallowEqual(newData, prev)) {
        logWithTimestamp('ComercialDisparo', 'Dados iguais detectados, ignorando update');
        return prev;
      }
      
      logWithTimestamp('ComercialDisparo', 'Dados diferentes detectados, atualizando');
      return newData;
    });
  }, []);

  const handleTabChange = useCallback((newTab: string) => {
    logWithTimestamp('ComercialDisparo', 'Mudando para aba', newTab);
    setCurrentTab(newTab);
  }, []);

  // Memoize campaign data to prevent unnecessary re-renders
  const memoizedCampaignData = useMemo(() => campaignData, [campaignData]);

  return (
    <ErrorBoundary fallbackMessage="Erro no módulo de Disparo em Massa. Tente recarregar a página.">
      <div className="h-[calc(100vh-6rem)] bg-gradient-to-br from-muted/30 dark:from-muted/20 via-background dark:via-background to-muted/30 dark:to-muted/20 mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border/60 dark:border-border/40">
        {/* Header */}
        <div className="flex-shrink-0 px-6 py-4 border-b border-border/60 dark:border-border/40 bg-gradient-to-r from-accent/20 dark:from-accent/10 via-background dark:via-background to-accent/20 dark:to-accent/10">
          <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            ?? Disparo em Massa
          </h1>
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
            Crie campanhas de disparo segmentadas por etapa de funil
          </p>
        </div>
        
        {/* Content */}
        <div className="flex-1 min-h-0 bg-card/50 dark:bg-card/30 p-4">
          <Tabs value={currentTab} onValueChange={handleTabChange} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3 bg-gradient-to-r from-slate-100 to-slate-200 border border-slate-300/60 shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
              <TabsTrigger 
                value="copy" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <PenTool className="h-3 w-3" />
                ?? Copy
              </TabsTrigger>
              <TabsTrigger 
                value="creative" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <Image className="h-3 w-3" />
                ??? Criativo
              </TabsTrigger>
              <TabsTrigger 
                value="send" 
                className="flex items-center gap-1.5 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-600 data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200"
              >
                <Send className="h-3 w-3" />
                ?? Envio
              </TabsTrigger>
            </TabsList>

            <TabsContent value="copy" className="mt-0 flex-1 min-h-0 overflow-auto">
                <ErrorBoundary fallbackMessage="Erro na aba de Copy. Tente trocar de aba e voltar.">
                  <CopyTab 
                    campaignData={memoizedCampaignData}
                    updateCampaignData={updateCampaignData}
                    onNext={() => handleTabChange('creative')}
                  />
                </ErrorBoundary>
              </TabsContent>

            <TabsContent value="creative" className="mt-0 flex-1 min-h-0 overflow-auto">
              <ErrorBoundary fallbackMessage="Erro na aba de Criativo. Tente trocar de aba e voltar.">
                <CreativeTab 
                  campaignData={memoizedCampaignData}
                  updateCampaignData={updateCampaignData}
                  onNext={() => handleTabChange('send')}
                  onBack={() => handleTabChange('copy')}
                />
              </ErrorBoundary>
            </TabsContent>

            <TabsContent value="send" className="mt-0 flex-1 min-h-0 overflow-auto">
              <ErrorBoundary fallbackMessage="Erro na aba de Envio. Tente trocar de aba e voltar.">
                <SendTab 
                  campaignData={memoizedCampaignData}
                  updateCampaignData={updateCampaignData}
                  onBack={() => handleTabChange('creative')}
                />
              </ErrorBoundary>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default ComercialDisparo;
