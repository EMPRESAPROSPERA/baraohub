/**
 * Step 4: Configurar Webhooks Evolution via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Webhook, Loader2, CheckCircle, AlertCircle, Edit2, Lock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { executeSetupStep } from '@/modules/comercial/atendimento/services/n8nSetupService';

interface StepConfigureWebhooksProps {
  setupData: any;
  onRefresh: () => void;
  instanceId: string | null;
}

// Todos os eventos disponíveis da Evolution API
const AVAILABLE_EVENTS = [
  'APPLICATION_STARTUP',
  'CALL',
  'CHATS_DELETE',
  'CHATS_SET',
  'CHATS_UPDATE',
  'CHATS_UPSERT',
  'CONNECTION_UPDATE',
  'CONTACTS_SET',
  'CONTACTS_UPDATE',
  'CONTACTS_UPSERT',
  'GROUP_PARTICIPANTS_UPDATE',
  'GROUP_UPDATE',
  'GROUPS_UPSERT',
  'LABELS_ASSOCIATION',
  'LABELS_EDIT',
  'LOGOUT_INSTANCE',
  'MESSAGES_DELETE',
  'MESSAGES_SET',
  'MESSAGES_UPDATE',
  'MESSAGES_UPSERT',
  'PRESENCE_UPDATE',
  'QRCODE_UPDATED',
  'REMOVE_INSTANCE',
  'SEND_MESSAGE',
  'TYPEBOT_CHANGE_STATUS',
  'TYPEBOT_START',
];

// Evento recomendado
const RECOMMENDED_EVENTS = [
  'MESSAGES_UPSERT',
];

const StepConfigureWebhooks: React.FC<StepConfigureWebhooksProps> = ({
  setupData,
  onRefresh,
  instanceId,
}) => {
  const { data } = useCompanyScope();
  const userId = data?.userId;
  const { toast } = useToast();
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [isEditing, setIsEditing] = useState(false); // Estado para controlar se está editando
  const [webhookConfig, setWebhookConfig] = useState({
    url: '',
    byEvents: false,
    base64: true,
    events: [] as string[],
  });

  // Carregar configuração de webhook salva da base (step_create_data.ev_webhook)
  useEffect(() => {
    if (setupData?.step_webhooks_data?.webhook_config) {
      // Se já configurou webhooks antes, carregar configuração salva
      setWebhookConfig(setupData.step_webhooks_data.webhook_config);
    } else if (setupData?.step_create_data?.ev_webhook) {
      // Carregar dados que vieram da Evolution API no Step 1
      const savedWebhook = setupData.step_create_data.ev_webhook;
      setWebhookConfig({
        url: savedWebhook.webhookUrl || '',
        byEvents: savedWebhook.webhookByEvents ?? false,
        base64: savedWebhook.webhookBase64 ?? true,
        events: RECOMMENDED_EVENTS, // Apenas MESSAGES_UPSERT
      });
    } else {
      // Configuração padrão vazia
      setWebhookConfig({
        url: '',
        byEvents: false,
        base64: true,
        events: RECOMMENDED_EVENTS, // Apenas MESSAGES_UPSERT
      });
    }
  }, [setupData]);

  const handleConfigure = async () => {
    if (!instanceId || !userId) {
      toast({
        title: 'Erro',
        description: 'Instância não selecionada.',
        variant: 'destructive',
      });
      return;
    }

    // Validação opcional - webhook pode ser configurado sem URL
    if (webhookConfig.events.length === 0) {
      toast({
        title: 'Eventos obrigatórios',
        description: 'Selecione pelo menos um evento.',
        variant: 'destructive',
      });
      return;
    }

    setIsConfiguring(true);
    try {
      // ev_instance_key será preenchido automaticamente pelo executeSetupStep a partir do step_create_data
      const result = await executeSetupStep(
        setupData.id,
        'webhooks',
        setupData.n8n_webhook_url,
        {
          instance_id: instanceId,
          instance_name: setupData.step_create_data?.instance_name,
          company_id: setupData.company_id,
          data: {
            instance_name: setupData.step_create_data?.instance_name,
            company_id: setupData.company_id,
            // ev_instance_key será preenchido automaticamente pelo executeSetupStep
            ev_webhook: webhookConfig, // Campos da Evolution API com prefixo ev_
          },
        },
        userId
      );

      if (result.success) {
        toast({
          title: 'Webhooks configurados!',
          description: 'Os webhooks foram configurados no Evolution.',
        });
        onRefresh();
      } else {
        toast({
          title: 'Erro ao configurar webhooks',
          description: result.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error configuring webhooks:', error);
      toast({
        title: 'Erro',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsConfiguring(false);
    }
  };

  const toggleEvent = (event: string) => {
    setWebhookConfig(prev => ({
      ...prev,
      events: prev.events.includes(event)
        ? prev.events.filter(e => e !== event)
        : [...prev.events, event],
    }));
  };

  const selectAllRecommended = () => {
    setWebhookConfig(prev => ({
      ...prev,
      events: RECOMMENDED_EVENTS,
    }));
  };

  const selectAll = () => {
    setWebhookConfig(prev => ({
      ...prev,
      events: AVAILABLE_EVENTS,
    }));
  };

  const clearAll = () => {
    setWebhookConfig(prev => ({
      ...prev,
      events: [],
    }));
  };

  const status = setupData?.step_webhooks_status || 'pending';
  const isCompleted = status === 'completed';
  const isFailed = status === 'failed';
  // Webhooks só precisa da etapa CREATE como pré-requisito
  const canConfigure = setupData?.step_create_status === 'completed';

  return (
    <div className="space-y-6">
      {isCompleted && (
        <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            Webhooks configurados com sucesso!
            <br />
            <span className="text-xs">
              {webhookConfig.events.length} eventos configurados
            </span>
          </AlertDescription>
        </Alert>
      )}

      {isFailed && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro: {setupData.step_webhooks_error}
          </AlertDescription>
        </Alert>
      )}

      {!canConfigure && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Complete a etapa "Criar Instância" antes de configurar webhooks.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardContent className="pt-6 space-y-6">
          {!isEditing ? (
            // Visualização Travada (Readonly)
            <div className="space-y-4">
              <div className="bg-muted/30 dark:bg-muted/20 p-4 rounded-lg border border-dashed">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">
                      Configuração Padrão de Webhooks (Evolution API)
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <Label className="text-sm font-normal">URL do Webhook</Label>
                    <Badge variant={webhookConfig.url ? "default" : "outline"}>
                      {webhookConfig.url || 'Não configurado'}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between py-2 border-b border-border/40">
                    <Label className="text-sm font-normal">Converter mídias para Base64</Label>
                    <Badge variant={webhookConfig.base64 ? "default" : "outline"}>
                      {webhookConfig.base64 ? 'Ativado' : 'Desativado'}
                    </Badge>
                  </div>

                  <div className="py-2 border-b border-border/40">
                    <Label className="text-sm font-normal mb-2 block">Eventos Configurados</Label>
                    <div className="flex flex-wrap gap-1">
                      {webhookConfig.events.length > 0 ? (
                        webhookConfig.events.map(event => {
                          const isRecommended = RECOMMENDED_EVENTS.includes(event);
                          return (
                            <Badge 
                              key={event} 
                              variant={isRecommended ? "default" : "outline"}
                              className="text-xs"
                            >
                              {event}{isRecommended && ' ★'}
                            </Badge>
                          );
                        })
                      ) : (
                        <span className="text-xs text-muted-foreground">Nenhum evento configurado</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Total: {webhookConfig.events.length} evento(s)
                    </p>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setIsEditing(true)}
                variant="outline"
                className="w-full"
                disabled={isCompleted || !canConfigure}
              >
                <Edit2 className="h-4 w-4 mr-2" />
                Você quer ajustar?
              </Button>

              {canConfigure && !isCompleted && (
                <Button
                  onClick={handleConfigure}
                  disabled={isConfiguring || webhookConfig.events.length === 0}
                  className="w-full"
                  size="lg"
                >
                  {isConfiguring ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Configurando Webhooks Padrão...
                    </>
                  ) : (
                    <>
                      <Webhook className="h-4 w-4 mr-2" />
                      Configurar Webhooks Padrão
                    </>
                  )}
                </Button>
              )}
            </div>
          ) : (
            // Modo de Edição
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-4 border-b">
                <h3 className="text-sm font-medium">Ajustando Webhooks</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditing(false)}
                >
                  Cancelar
                </Button>
              </div>

              {/* URL do Webhook */}
              <div>
                <Label htmlFor="webhook_url">URL do Webhook (Opcional)</Label>
                <Input
                  id="webhook_url"
                  value={webhookConfig.url}
                  onChange={(e) => setWebhookConfig(prev => ({ ...prev, url: e.target.value }))}
                  placeholder="Deixe vazio se não usar webhook"
                  disabled={isCompleted || isConfiguring}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  URL onde o Evolution enviará os eventos (pode deixar vazio)
                </p>
              </div>

              {/* Opções */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="base64"
                    checked={webhookConfig.base64}
                    onCheckedChange={(checked) => 
                      setWebhookConfig(prev => ({ ...prev, base64: checked as boolean }))
                    }
                    disabled={isCompleted || isConfiguring}
                  />
                  <Label htmlFor="base64" className="text-sm cursor-pointer">
                    Converter mídias para Base64
                  </Label>
                </div>
              </div>

              {/* Seleção de Eventos */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">
                    Eventos * ({webhookConfig.events.length} selecionados)
                  </Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={selectAllRecommended}
                      disabled={isCompleted || isConfiguring}
                    >
                      Recomendados
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={selectAll}
                      disabled={isCompleted || isConfiguring}
                    >
                      Todos
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={clearAll}
                      disabled={isCompleted || isConfiguring}
                    >
                      Limpar
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 border rounded-md">
                  {AVAILABLE_EVENTS.map(event => {
                    const isRecommended = RECOMMENDED_EVENTS.includes(event);
                    const isSelected = webhookConfig.events.includes(event);
                    
                    return (
                      <div
                        key={event}
                        className={`flex items-center space-x-2 p-2 rounded ${
                          isRecommended ? 'bg-blue-50 dark:bg-blue-950/20' : ''
                        }`}
                      >
                        <Checkbox
                          id={`event_${event}`}
                          checked={isSelected}
                          onCheckedChange={() => toggleEvent(event)}
                          disabled={isCompleted || isConfiguring}
                        />
                        <Label
                          htmlFor={`event_${event}`}
                          className="text-xs cursor-pointer flex-1"
                        >
                          {event}
                          {isRecommended && (
                            <span className="ml-1 text-blue-600 dark:text-blue-400">★</span>
                          )}
                        </Label>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  ★ = MESSAGES_UPSERT (recomendado)
                </p>
              </div>

              <Button
                onClick={handleConfigure}
                disabled={!canConfigure || isConfiguring || isCompleted || webhookConfig.events.length === 0}
                className="w-full"
                size="lg"
              >
                {isConfiguring ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Configurando Webhooks...
                  </>
                ) : (
                  <>
                    <Webhook className="h-4 w-4 mr-2" />
                    Configurar Webhooks Ajustados
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default StepConfigureWebhooks;
