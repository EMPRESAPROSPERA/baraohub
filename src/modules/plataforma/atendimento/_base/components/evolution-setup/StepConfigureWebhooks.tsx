/**
 * Etapa 4: Configurar Webhooks
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Checkbox } from '@/core/ui/library/checkbox';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Loader2, CheckCircle, AlertCircle, Webhook } from 'lucide-react';
import { useToast } from '@/core/ui/hooks/useToast';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';
import { executeSetupStep } from '../../services/n8nSetupService';
import type { SetupData } from '../EvolutionN8nSetup';
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';

interface StepConfigureWebhooksProps {
  setupData: SetupData;
  onComplete: () => void;
}

const AVAILABLE_EVENTS = [
  'MESSAGES_UPSERT',
  'MESSAGES_UPDATE',
  'MESSAGES_DELETE',
  'CHATS_UPSERT',
  'CHATS_UPDATE',
  'CONTACTS_UPSERT',
  'CONTACTS_UPDATE',
  'PRESENCE_UPDATE',
  'CONNECTION_UPDATE',
  'QRCODE_UPDATED',
];

export const StepConfigureWebhooks: React.FC<StepConfigureWebhooksProps> = ({
  setupData,
  onComplete,
}) => {
  const { toast } = useToast();
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  
  const [webhookUrl, setWebhookUrl] = useState('');
  const [sendMessageWebhookUrl, setSendMessageWebhookUrl] = useState(''); // 🆕 Novo Webhook
  const [selectedEvents, setSelectedEvents] = useState<string[]>(['MESSAGES_UPSERT']);
  const [isSaving, setIsSaving] = useState(false);

  // Carregar webhook configurado
  useEffect(() => {
    if (setupData.step_webhooks_data?.webhook_config) {
      const config = setupData.step_webhooks_data.webhook_config;
      setWebhookUrl(config.webhookUrl || '');
      //sendMessageWebhookUrl carregado pelo useEffect abaixo
      setSelectedEvents(config.events || ['MESSAGES_UPSERT']);
    } else if (setupData.step_create_data?.ev_webhook?.webhookUrl) {
      setWebhookUrl(setupData.step_create_data.ev_webhook.webhookUrl);
    } else {
      // ✅ CORREÇÃO: Usar URL do N8N (não Supabase Functions)
      const generateWebhookUrl = async () => {
        try {
          const n8nUrl = await getN8nWebhookUrl();
          console.log('[StepConfigureWebhooks] ✅ Usando URL do N8N:', n8nUrl);
          setWebhookUrl(n8nUrl);
        } catch (error) {
          console.error('[StepConfigureWebhooks] ❌ Erro ao obter URL do N8N:', error);
          setWebhookUrl('');
        }
      };
      generateWebhookUrl();
    }
  }, [setupData, companyId]);

  // 🆕 Carregar Webhook Específico da Instância
  useEffect(() => {
    const fetchInstanceWebhook = async () => {
      if (!companyId || !setupData.instance_id) return;

      // Buscar configuração N8N global
      const { data: n8nConfig } = await supabase
        .from('company_n8n_integrations')
        .select('webhook_url, n8n_api_key')
        .eq('is_active', true)
        .maybeSingle();

      // Por enquanto, usar o webhook_url principal
      // TODO: Se necessário, adicionar suporte a webhooks por instância
      if (n8nConfig?.webhook_url) {
        setSendMessageWebhookUrl(n8nConfig.webhook_url);
      }
    };
    fetchInstanceWebhook();
  }, [companyId, setupData.instance_id]);

  const handleSave = async () => {
    if (!companyId || !setupData.instance_id) {
      toast({
        title: 'Erro',
        description: 'Complete as etapas anteriores primeiro.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);

    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) throw new Error('Usuário não autenticado');

      // Buscar configuração N8N global
      const { data: n8nConfig } = await supabase
        .from('company_n8n_integrations')
        .select('webhook_url')
        .eq('is_active', true)
        .maybeSingle();

      if (!n8nConfig?.webhook_url) {
        throw new Error('Webhook N8N não configurado');
      }

      const n8nWebhookUrl = n8nConfig.webhook_url;

      // Atualizar webhook_url se fornecido (por enquanto usamos o mesmo para todas as instâncias)
      // TODO: Se necessário adicionar suporte a webhooks por instância na nova tabela
      if (sendMessageWebhookUrl !== undefined && sendMessageWebhookUrl && n8nConfig) {
        const { error: updateError } = await supabase
          .from('company_n8n_integrations')
          .update({
            webhook_url: sendMessageWebhookUrl,
            updated_at: new Date().toISOString()
          })
          .eq('is_active', true);

        if (updateError) {
          console.error('[StepConfigureWebhooks] ❌ Erro ao salvar webhook de envio:', updateError);
        } else {
          console.log('[StepConfigureWebhooks] ✅ Webhook de envio (instância) salvo com sucesso');
        }
      }

      const instanceName = setupData.step_create_data?.instance_name || '';

      const result = await executeSetupStep(
        setupData.id,
        'webhooks',
        n8nWebhookUrl,
        {
          instance_id: setupData.instance_id,
          instance_name: instanceName,
          hub_company_id: companyId, // ✅ Usar hub_company_id
          data: {
            webhookUrl: webhookUrl,
            events: selectedEvents,
          },
        },
        userId,
        n8nConfig.n8n_api_key
      );

      if (result.success) {
        toast({
          title: 'Webhooks configurados!',
          description: 'Os webhooks foram configurados com sucesso.',
        });
        onComplete();
      } else {
        throw new Error(result.error || 'Erro ao configurar webhooks');
      }
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Erro desconhecido',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleEvent = (event: string) => {
    setSelectedEvents(prev =>
      prev.includes(event)
        ? prev.filter(e => e !== event)
        : [...prev, event]
    );
  };

  const isCompleted = setupData.step_webhooks_status === 'completed';
  // Webhooks não depende de settings, apenas de connect (etapa obrigatória)
  const canProceed = setupData.step_connect_status === 'completed';

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Configurar Webhooks</h3>
        <p className="text-sm text-muted-foreground">
          Configure os webhooks da Evolution API para receber eventos em tempo real.
        </p>
      </div>

      {!canProceed && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Complete a etapa obrigatória "Conectar Instância" primeiro.</AlertDescription>
        </Alert>
      )}

      {isCompleted && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>Webhooks configurados com sucesso!</AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="webhook_url">URL do Webhook</Label>
          <Input
            id="webhook_url"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://sua-api.com/webhook/evolution"
            disabled={isCompleted || !canProceed}
          />
          <p className="text-xs text-muted-foreground">
            URL onde a Evolution API enviará os eventos
          </p>
        </div>

        {/* 🆕 Input do Webhook de Envio */}
        <div className="space-y-2">
          <Label htmlFor="send_message_webhook_url">URL do Webhook para Envio de Mensagens (Opcional)</Label>
          <Input
            id="send_message_webhook_url"
            value={sendMessageWebhookUrl}
            onChange={(e) => setSendMessageWebhookUrl(e.target.value)}
            placeholder="https://sua-api.com/webhook/enviar-mensagem"
            disabled={isCompleted || !canProceed}
          />
          <p className="text-xs text-muted-foreground">
            URL específica para disparar envios de mensagens (Deixe vazio para usar a principal)
          </p>
        </div>

        <div className="space-y-2">
          <Label>Eventos a Configurar</Label>
          <div className="grid grid-cols-2 gap-2 p-4 border rounded-lg">
            {AVAILABLE_EVENTS.map(event => (
              <div key={event} className="flex items-center space-x-2">
                <Checkbox
                  id={event}
                  checked={selectedEvents.includes(event)}
                  onCheckedChange={() => toggleEvent(event)}
                  disabled={isCompleted || !canProceed}
                />
                <Label
                  htmlFor={event}
                  className="text-sm font-normal cursor-pointer"
                >
                  {event}
                </Label>
              </div>
            ))}
          </div>
        </div>

        <Button
          onClick={handleSave}
          disabled={isCompleted || !canProceed || isSaving || !webhookUrl}
          className="w-full"
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Salvando...
            </>
          ) : isCompleted ? (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              Configurado
            </>
          ) : (
            <>
              <Webhook className="mr-2 h-4 w-4" />
              Salvar Webhooks
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

