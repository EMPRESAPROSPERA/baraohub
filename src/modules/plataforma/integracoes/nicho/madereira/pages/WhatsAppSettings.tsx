import React, { useCallback } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Button } from "@/core/ui/library/button";
import { WhatsAppIntegrationConfig } from '../components/whatsapp/WhatsAppIntegrationConfig';
import { UnifiedEvolutionConfig } from '../components/evolution/UnifiedEvolutionConfig';
import { SellerAssignmentManager } from '../components/sellers/SellerAssignmentManager';
import { MessageCircle, Settings, Users, Plus, RefreshCw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useSellerAssignments } from '../hooks/useSellerAssignments';
import { toast } from 'sonner';

export default function WhatsAppSettings() {
  const queryClient = useQueryClient();
  const sellerAssignments = useSellerAssignments();
  const { syncAllSellers } = sellerAssignments;

  const handleNewWhatsAppInstance = useCallback(() => {
    console.log('📱 Abrindo modal para nova instância WhatsApp...');
    const event = new CustomEvent('whatsapp-new-instance', { detail: { action: 'new' } });
    window.dispatchEvent(event);
  }, []);

  const handleRefreshWhatsAppList = useCallback(async () => {
    console.log('🔄 Atualizando lista de instâncias WhatsApp...');
    try {
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-integration'] });
      await queryClient.invalidateQueries({ queryKey: ['whatsapp-metrics'] });
      toast.success('Lista de instâncias atualizada com sucesso!');
    } catch (error) {
      console.error('Erro ao atualizar lista:', error);
      toast.error('Erro ao atualizar lista de instâncias');
    }
  }, [queryClient]);

  const handleAddSeller = useCallback(() => {
    console.log('👤 Abrindo modal para novo vendedor...');
    toast.info('Funcionalidade em desenvolvimento');
  }, []);

  const handleSyncAllSellers = useCallback(async () => {
    console.log('🔄 Sincronizando todos os vendedores...');
    try {
      await syncAllSellers.mutateAsync();
    } catch (error) {
      console.error('Erro na sincronização:', error);
    }
  }, [syncAllSellers]);

  return (
    <div className="space-y-6">
      <Tabs defaultValue="instances" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="instances" className="gap-2">
            <MessageCircle className="h-4 w-4" />
            Instâncias
          </TabsTrigger>
          <TabsTrigger value="advanced" className="gap-2">
            <Settings className="h-4 w-4" />
            Configurações
          </TabsTrigger>
          <TabsTrigger value="sellers" className="gap-2">
            <Users className="h-4 w-4" />
            Vendedores
          </TabsTrigger>
        </TabsList>

        {/* Aba 1: Instâncias WhatsApp */}
        <TabsContent value="instances" className="space-y-4 mt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Instâncias Evolution API</h3>
              <p className="text-sm text-muted-foreground">Gerencie suas instâncias WhatsApp</p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleNewWhatsAppInstance}
                size="sm"
                variant="default"
              >
                <Plus className="h-4 w-4 mr-2" />
                Nova Instância
              </Button>
              <Button
                onClick={handleRefreshWhatsAppList}
                size="sm"
                variant="outline"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Atualizar
              </Button>
            </div>
          </div>
          <WhatsAppIntegrationConfig />
        </TabsContent>

        {/* Aba 2: Configurações Avançadas */}
        <TabsContent value="advanced" className="space-y-4 mt-6">
          <div>
            <h3 className="text-base font-semibold">Configurações Avançadas Evolution API</h3>
            <p className="text-sm text-muted-foreground">Configurações completas da Evolution API e webhooks</p>
          </div>
          <UnifiedEvolutionConfig />
        </TabsContent>

        {/* Aba 3: Vendedores */}
        <TabsContent value="sellers" className="space-y-4 mt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Gerenciamento de Vendedores WhatsApp</h3>
              <p className="text-sm text-muted-foreground">Atribua vendedores às instâncias e gerencie permissões</p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleAddSeller}
                size="sm"
                variant="default"
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Vendedor
              </Button>
              <Button
                onClick={handleSyncAllSellers}
                size="sm"
                variant="outline"
                disabled={syncAllSellers.isPending}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                {syncAllSellers.isPending ? 'Sincronizando...' : 'Sincronizar Todos'}
              </Button>
            </div>
          </div>
          <SellerAssignmentManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}


