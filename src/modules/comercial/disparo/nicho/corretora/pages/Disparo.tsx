/**
 * Página principal de Disparo - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useCallback, useMemo, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Image, PenTool, Send } from 'lucide-react';
import { CopyTab } from '../components/disparo/CopyTab';
import { CreativeTab } from '../components/disparo/CreativeTab';
import { SendTab } from '../components/disparo/SendTab';

const Disparo = () => {
  const [currentTab, setCurrentTab] = useState('copy');
  const [campaignData, setCampaignData] = useState({
    name: '',
    message: '',
    image_url: '',
    video_url: '',
    funnel_id: '',
    stage: '',
    json_config: {}
  });

  const updateCampaignData = useCallback((updates: unknown) => {
    setCampaignData(prev => ({ ...prev, ...updates }));
  }, []);

  const handleTabChange = useCallback((newTab: string) => {
    setCurrentTab(newTab);
  }, []);

  const memoizedCampaignData = useMemo(() => campaignData, [campaignData]);

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <h1 className="text-lg font-bold text-[--color-foreground]">
          📤 Disparo em Massa
        </h1>
        <p className="text-sm text-[--color-muted-foreground]">
          Crie campanhas de disparo segmentadas por etapa de funil
        </p>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
        <Tabs value={currentTab} onValueChange={handleTabChange} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-3 bg-[--color-muted] border border-[--color-border] shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="copy" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <PenTool className="h-3 w-3" />
              ✍️ Copy
            </TabsTrigger>
            <TabsTrigger 
              value="creative" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Image className="h-3 w-3" />
              🖼️ Criativo
            </TabsTrigger>
            <TabsTrigger 
              value="send" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Send className="h-3 w-3" />
              📈 Envio
            </TabsTrigger>
          </TabsList>

          <TabsContent value="copy" className="mt-0 flex-1 min-h-0 overflow-auto">
            <CopyTab 
              campaignData={memoizedCampaignData}
              updateCampaignData={updateCampaignData}
              onNext={() => handleTabChange('creative')}
            />
          </TabsContent>

          <TabsContent value="creative" className="mt-0 flex-1 min-h-0 overflow-auto">
            <CreativeTab 
              campaignData={memoizedCampaignData}
              updateCampaignData={updateCampaignData}
              onNext={() => handleTabChange('send')}
              onBack={() => handleTabChange('copy')}
            />
          </TabsContent>

          <TabsContent value="send" className="mt-0 flex-1 min-h-0 overflow-auto">
            <SendTab 
              campaignData={memoizedCampaignData}
              updateCampaignData={updateCampaignData}
              onBack={() => handleTabChange('creative')}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Disparo;

