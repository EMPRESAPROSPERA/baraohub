
import React, { useState, useCallback, useMemo } from 'react';
import { Card, CardContent } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Loader2, AlertCircle, RefreshCw, History, MessageSquare, Mail } from 'lucide-react';
import { useFunnels } from '../../../crm/hooks/useFunnels';
import { useImportedLeads, useImportLeads } from '../../hooks/useImportedLeads';
import { useSettings } from '../../hooks/useSettings';
import { LeadPreviewModal } from './LeadPreviewModal';
import { CampaignHistoryModal } from './CampaignHistoryModal';
import { ErrorBoundary } from './ErrorBoundary';
import { CampaignForm } from './CampaignForm';
import { LeadUpload } from './LeadUpload';
import { DispatchControls } from './DispatchControls';
import { useCampaignCreation } from '@/modules/crm/comercial/disparo/hooks/useCampaignCreation';
import { useExcelProcessing } from '@/modules/crm/comercial/disparo/hooks/useExcelProcessing';
import { useDispatch } from '@/modules/crm/comercial/disparo/hooks/useDispatch';
import { CampaignData } from '../../types';

interface SendTabProps {
  campaignData: CampaignData;
  updateCampaignData: (updates: Partial<CampaignData>) => void;
  onBack: () => void;
}

export const SendTab: React.FC<SendTabProps> = React.memo(({ 
  campaignData, 
  updateCampaignData, 
  onBack 
}) => {
  console.log('SendTab: Componente renderizado');
  
  const [showLeadPreview, setShowLeadPreview] = useState(false);
  const [showCampaignHistory, setShowCampaignHistory] = useState(false);
  
  // Hooks otimizados
  const funnelsQuery = useFunnels();
  const { data: integrationSettings } = useSettings('integrations');
  const importLeadsMutation = useImportLeads();
  
  // Hooks especializados
  const { createCampaign, isCreating, createdCampaignId, resetCampaign } = useCampaignCreation();
  const { processExcelFile, processedData, isProcessing, clearProcessedData } = useExcelProcessing();
  const { dispatchCampaign, isDispatching, dispatchChannel, setDispatchChannel } = useDispatch();

  // Configura��es memoizadas
  const integrationConfig = useMemo(() => {
    if (!integrationSettings) return { whatsapp: false, email: false };
    
    const webhookUrl = integrationSettings.find(s => s.key === 'mass_dispatch_webhook_url')?.value || '';
    const sendgridKey = integrationSettings.find(s => s.key === 'sendgrid_key')?.value || '';
    const sendgridDomain = integrationSettings.find(s => s.key === 'sendgrid_domain')?.value || '';
    
    return {
      whatsapp: webhookUrl && webhookUrl.startsWith('http'),
      email: sendgridKey && sendgridDomain,
      webhookUrl,
      sendgridKey,
      sendgridDomain
    };
  }, [integrationSettings]);

  // Handlers
  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await processExcelFile(file);
    }
  }, [processExcelFile]);

  const handleCreateCampaign = useCallback(async () => {
    try {
      const campaign = await createCampaign(campaignData);
      
      // Importar leads se houver
      if (processedData && processedData.length > 0) {
        const leadsToImport = processedData.map(lead => ({
          campaign_id: campaign.id,
          nome: lead.NOME || '',
          telefone: lead.TELEFONE || '',
          produto: lead.PRODUTO || '',
          status: lead.STATUS || '',
          responsavel: lead.RESPONSAVEL || '',
          motivo: lead.MOTIVO || '',
          estado: lead.ESTADO || '',
          cidade: lead.CIDADE || '',
          obs: lead.OBS || ''
        }));

        await importLeadsMutation.mutateAsync({ 
          leads: leadsToImport, 
          campaignId: campaign.id 
        });
      }
    } catch (error) {
      console.error('Erro ao criar campanha:', error);
    }
  }, [campaignData, createCampaign, processedData, importLeadsMutation]);

  const handleDispatchCampaign = useCallback(async () => {
    if (!createdCampaignId || !processedData || processedData.length === 0) {
      return;
    }

    try {
      await dispatchCampaign({
        campaignId: createdCampaignId,
        webhookUrl: integrationConfig.webhookUrl,
        leads: processedData
      });

      clearProcessedData();
    } catch (error) {
      console.error('Erro no disparo:', error);
    }
  }, [createdCampaignId, processedData, dispatchCampaign, integrationConfig.webhookUrl, clearProcessedData]);

  // Loading state
  if (funnelsQuery.isLoading) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <Loader2 className="h-8 w-8 mx-auto mb-4 animate-spin text-blue-500" />
          <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">Carregando funis...</p>
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (funnelsQuery.error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-6 text-center">
          <AlertCircle className="h-8 w-8 mx-auto mb-4 text-red-500" />
          <h3 className="text-lg font-semibold text-red-700 mb-2">
            Erro ao Carregar Funis
          </h3>
          <p className="text-sm text-red-600 mb-4">
            {funnelsQuery.error?.message || 'Erro desconhecido'}
          </p>
          <Button
            variant="outline"
            onClick={() => funnelsQuery.refetch()}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Tentar Novamente
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <ErrorBoundary fallbackMessage="Erro no componente de envio. Tente recarregar a p�gina.">
      <div className="space-y-6">
        {/* Bot�o de Hist�rico */}
        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={() => setShowCampaignHistory(true)}
            className="flex items-center gap-2"
          >
            <History className="h-4 w-4" />
            Ver Hist�rico de Campanhas
          </Button>
        </div>

        {/* Status das Integra��es */}
        <div className="grid gap-4 md:grid-cols-2">
          {!integrationConfig.whatsapp && (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <MessageSquare className="h-5 w-5 text-amber-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-amber-800">
                      ?? WhatsApp n�o configurado
                    </p>
                    <p className="text-xs text-amber-700">
                      Configure o webhook para habilitar disparo via WhatsApp.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {!integrationConfig.email && (
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-amber-600" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-amber-800">
                      ?? E-mail n�o configurado
                    </p>
                    <p className="text-xs text-amber-700">
                      Configure o SendGrid para habilitar disparo via e-mail.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Componentes Separados */}
        <CampaignForm
          campaignData={campaignData}
          updateCampaignData={updateCampaignData}
          funnels={funnelsQuery.data}
        />

        <LeadUpload
          processedData={processedData}
          isProcessing={isProcessing}
          onFileUpload={handleFileUpload}
          onPreviewLeads={() => setShowLeadPreview(true)}
        />

        <DispatchControls
          campaignData={campaignData}
          processedData={processedData}
          funnels={funnelsQuery.data}
          dispatchChannel={dispatchChannel}
          setDispatchChannel={setDispatchChannel}
          isIntegrationConfigured={integrationConfig.whatsapp}
          isEmailConfigured={integrationConfig.email}
          isCreating={isCreating || importLeadsMutation.isPending}
          isDispatching={isDispatching}
          createdCampaignId={createdCampaignId}
          onCreateCampaign={handleCreateCampaign}
          onDispatchCampaign={handleDispatchCampaign}
          onBack={onBack}
        />

        {/* Modais */}
        {processedData && (
          <LeadPreviewModal
            isOpen={showLeadPreview}
            onClose={() => setShowLeadPreview(false)}
            leads={processedData}
          />
        )}

        <CampaignHistoryModal
          isOpen={showCampaignHistory}
          onClose={() => setShowCampaignHistory(false)}
          onDispatchCampaign={(campaignId) => {
            // Implementar disparo de campanha existente
            console.log('Disparar campanha existente:', campaignId);
          }}
        />
      </div>
    </ErrorBoundary>
  );
});

SendTab.displayName = 'SendTab';
