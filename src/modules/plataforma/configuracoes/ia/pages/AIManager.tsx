import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Bot, Key, Settings2 } from 'lucide-react';
import { ProvidersList } from '../components/ProvidersList';
import { PromptsList } from '../components/PromptsList';

export default function AIManager() {
  const [activeTab, setActiveTab] = useState('providers');

  return (
    <main
      className="flex-1 flex flex-col overflow-y-auto overflow-x-hidden min-h-0"
      role="main"
      aria-label="Conteúdo principal"
    >
      <div className="animate-fade-in flex-1 flex flex-col min-h-0 p-4">
        {/* Header with gradient */}
        <div className="flex-shrink-0 px-6 py-8 border border-border/60 bg-gradient-to-r from-violet-500/10 via-background to-fuchsia-500/10 rounded-t-2xl">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg">
              <Bot className="h-7 w-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
                Gerenciador de Inteligência Artificial
              </h1>
              <p className="text-muted-foreground mt-1 text-sm md:text-base">
                Central de comandos. Gerencie chaves de API, conecte provedores (OpenAI, Lovable, Nano Banana) e personalize os prompts de cada ferramenta do sistema.
              </p>
            </div>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 min-h-0 bg-card border-x border-b border-border/60 rounded-b-2xl p-6 shadow-sm">
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="flex-1 flex flex-col min-h-0 h-full"
          >
            {/* Tab navigation */}
            <div className="flex-shrink-0 space-y-4 mb-6">
              <TabsList className="bg-muted/50 p-1 rounded-xl flex w-full md:w-[400px]">
                <TabsTrigger
                  value="providers"
                  className="flex-1 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all"
                >
                  <Key className="w-4 h-4 mr-2" />
                  Provedores
                </TabsTrigger>
                <TabsTrigger
                  value="prompts"
                  className="flex-1 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all"
                >
                  <Settings2 className="w-4 h-4 mr-2" />
                  Comandos
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Tab contents */}
            <TabsContent
              value="providers"
              className="flex-1 overflow-y-auto min-h-0 !mt-0 outline-none"
            >
              <ProvidersList />
            </TabsContent>

            <TabsContent
              value="prompts"
              className="flex-1 overflow-y-auto min-h-0 !mt-0 outline-none"
            >
              <PromptsList />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </main>
  );
}
