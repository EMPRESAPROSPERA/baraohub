/**
 * Página principal de Integrações - Adaptado para design tokens
 * Replicado do mp-consorcio e adaptado para Baron Hub
 */

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { WhatsAppIntegrationConfig } from '../components/integrations/WhatsAppIntegrationConfig';
import { Key, MessageCircle, Plus, RefreshCw, Settings, Users, Webhook } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

const Integracoes = () => {
  const [activeTab, setActiveTab] = useState('whatsapp');
  const queryClient = useQueryClient();

  const handleRefresh = async () => {
    try {
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-integration'] });
      toast.success('Lista de integrações atualizada!');
    } catch (error) {
      console.error('Erro ao atualizar:', error);
      toast.error('Erro ao atualizar integrações');
    }
  };

  return (
    <div className="h-[calc(100vh-6rem)] bg-[--color-background] mx-4 mb-2 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-[--color-border]">
      {/* Header */}
      <div className="flex-shrink-0 px-6 py-4 border-b border-[--color-border] bg-[--color-card]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[--color-foreground]">
              Integrações
            </h1>
            <p className="text-sm text-[--color-muted-foreground]">
              Gerencie integrações externas e APIs
            </p>
          </div>
          <Button 
            onClick={handleRefresh}
            variant="outline"
            size="sm"
            className="bg-[--color-background] border-[--color-border] text-[--color-foreground]"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 min-h-0 bg-[--color-background] p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
          <TabsList className="grid w-full grid-cols-4 bg-[--color-muted] border border-[--color-border] shadow-sm flex-shrink-0 mb-3 h-9 rounded-xl">
            <TabsTrigger 
              value="whatsapp" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <MessageCircle className="h-3 w-3" />
              WhatsApp
            </TabsTrigger>
            <TabsTrigger 
              value="apis" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Key className="h-3 w-3" />
              APIs
            </TabsTrigger>
            <TabsTrigger 
              value="webhooks" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Webhook className="h-3 w-3" />
              Webhooks
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="flex items-center gap-1.5 text-xs data-[state=active]:bg-[--color-primary] data-[state=active]:text-white rounded-lg font-medium transition-all duration-200"
            >
              <Settings className="h-3 w-3" />
              Configurações
            </TabsTrigger>
          </TabsList>

          <TabsContent value="whatsapp" className="mt-0 flex-1 min-h-0 overflow-auto">
            <WhatsAppIntegrationConfig />
          </TabsContent>

          <TabsContent value="apis" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card className="bg-[--color-card] border-[--color-border]">
              <CardHeader>
                <CardTitle className="text-[--color-foreground]">Gerenciamento de APIs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-[--color-muted-foreground]">
                  <Key className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Gerenciador de APIs será implementado aqui</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="webhooks" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card className="bg-[--color-card] border-[--color-border]">
              <CardHeader>
                <CardTitle className="text-[--color-foreground]">Gerenciamento de Webhooks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-[--color-muted-foreground]">
                  <Webhook className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Gerenciador de webhooks será implementado aqui</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="mt-0 flex-1 min-h-0 overflow-auto">
            <Card className="bg-[--color-card] border-[--color-border]">
              <CardHeader>
                <CardTitle className="text-[--color-foreground]">Configurações Gerais</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-[--color-muted-foreground]">
                  <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Configurações gerais de integrações serão implementadas aqui</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Integracoes;

