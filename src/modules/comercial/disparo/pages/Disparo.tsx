import React, { useState, useCallback, useMemo } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StandardPage } from '@/core/page-system';
import { PenTool, Image, Send } from 'lucide-react';
import { CopyTab } from '../components/disparo/CopyTab';
import { CreativeTab } from '../components/disparo/CreativeTab';
import { SendTab } from '../components/disparo/SendTab';
import { ErrorBoundary } from '../components/disparo/ErrorBoundary';
import { shallowEqual, debounce, logWithTimestamp } from '@/utils/objectUtils';
import { CampaignData } from '@/types';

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
      <StandardPage
        header={{
          title: '📤 Disparo em Massa',
          description: 'Crie campanhas de disparo segmentadas por etapa de funil',
        }}
        variant="default"
      >
        <Card className="bg-white/80 backdrop-blur-sm border border-white/20 shadow-lg">
          <CardHeader>
            <CardTitle className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
              Nova Campanha de Disparo
            </CardTitle>
            <CardDescription>
              Configure sua mensagem, criativo e segmentação para disparos em massa
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="copy" className="flex items-center gap-2">
                  <PenTool className="h-4 w-4" />
                  ✍️ Copy
                </TabsTrigger>
                <TabsTrigger value="creative" className="flex items-center gap-2">
                  <Image className="h-4 w-4" />
                  🖼️ Criativo
                </TabsTrigger>
                <TabsTrigger value="send" className="flex items-center gap-2">
                  <Send className="h-4 w-4" />
                  📈 Envio
                </TabsTrigger>
              </TabsList>

              <TabsContent value="copy" className="mt-6">
                <ErrorBoundary fallbackMessage="Erro na aba de Copy. Tente trocar de aba e voltar.">
                  <CopyTab 
                    campaignData={memoizedCampaignData}
                    updateCampaignData={updateCampaignData}
                    onNext={() => handleTabChange('creative')}
                  />
                </ErrorBoundary>
              </TabsContent>

              <TabsContent value="creative" className="mt-6">
                <ErrorBoundary fallbackMessage="Erro na aba de Criativo. Tente trocar de aba e voltar.">
                  <CreativeTab 
                    campaignData={memoizedCampaignData}
                    updateCampaignData={updateCampaignData}
                    onNext={() => handleTabChange('send')}
                    onBack={() => handleTabChange('copy')}
                  />
                </ErrorBoundary>
              </TabsContent>

              <TabsContent value="send" className="mt-6">
                <ErrorBoundary fallbackMessage="Erro na aba de Envio. Tente trocar de aba e voltar.">
                  <SendTab 
                    campaignData={memoizedCampaignData}
                    updateCampaignData={updateCampaignData}
                    onBack={() => handleTabChange('creative')}
                  />
                </ErrorBoundary>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </StandardPage>
    </ErrorBoundary>
  );
};

export default ComercialDisparo;
