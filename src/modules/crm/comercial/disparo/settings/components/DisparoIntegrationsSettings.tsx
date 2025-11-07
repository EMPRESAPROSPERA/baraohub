import React from 'react';
import { Save, TestTube, Send } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent } from "@/core/ui/library/card";
import { useSettings, useSaveSetting } from '@/modules/sistema/integracoes/hooks/useSettings';
import { useForm } from 'react-hook-form';
import { useToast } from "@/core/ui/hooks/useToast";

interface DisparoFormData {
  mass_dispatch_api_key: string;
  mass_dispatch_instance: string;
  mass_dispatch_webhook_url: string;
}

export function DisparoIntegrationsSettings() {
  const { data: settings } = useSettings('integrations');
  const saveSetting = useSaveSetting();
  const { toast } = useToast();
  const { register, handleSubmit, setValue, watch } = useForm<DisparoFormData>({
    defaultValues: {
      mass_dispatch_webhook_url: 'https://webhook.chatprospero.com.br/webhook/disparomassaep'
    }
  });

  // Load existing settings
  React.useEffect(() => {
    if (settings) {
      settings.forEach((setting) => {
        if (setting.key in ({} as DisparoFormData)) {
          setValue(setting.key as keyof DisparoFormData, setting.value);
        }
      });
    }
  }, [settings, setValue]);

  const onSubmit = (data: DisparoFormData) => {
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        saveSetting.mutate({
          key,
          value,
          category: 'integrations',
          description: getFieldDescription(key),
        });
      }
    });
    
    toast({
      title: "Configurações salvas",
      description: "Configurações de disparo salvas com sucesso!",
    });
  };

  const getFieldDescription = (key: string): string => {
    const descriptions: Record<string, string> = {
      mass_dispatch_api_key: 'Chave da API Evolution para Disparo em Massa',
      mass_dispatch_instance: 'Nome da Instância Evolution',
      mass_dispatch_webhook_url: 'URL do Webhook de Disparo em Massa',
    };
    return descriptions[key] || '';
  };

  const testWebhook = async () => {
    const webhookUrl = watch('mass_dispatch_webhook_url');
    const apiKey = watch('mass_dispatch_api_key');
    const instance = watch('mass_dispatch_instance');

    if (!webhookUrl || !apiKey || !instance) {
      toast({
        title: "Configuração incompleta",
        description: "Preencha todos os campos antes de testar a integração.",
        variant: "destructive",
      });
      return;
    }

    try {
      const testPayload = {
        apikey: apiKey,
        instancia: instance,
        mensagem: "Teste de conexão",
        numeros: ["+5511999999999"],
        tipo: "texto",
        test: true
      };

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(testPayload),
      });

      if (response.ok) {
        toast({
          title: "✅ Teste bem-sucedido",
          description: "Webhook de disparo em massa está funcionando corretamente.",
        });
      } else {
        throw new Error(`HTTP ${response.status}`);
      }
    } catch (error: any) {
      console.error("Erro no teste do webhook:", error);
      toast({
        title: "❌ Teste falhou",
        description: `Erro ao conectar com o webhook: ${error.message}`,
        variant: "destructive",
      });
    }
  };

  const maskApiKey = (value: string) => {
    if (!value) return '';
    return value.length > 8 ? `${value.substring(0, 4)}${'*'.repeat(value.length - 8)}${value.substring(value.length - 4)}` : '*'.repeat(value.length);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="border-l-4 border-l-purple-500 bg-gradient-to-br from-purple-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                <Send className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">📡 Disparo em Massa</h3>
                <p className="text-sm text-muted-foreground">
                  Configure Evolution API para envio automático de mensagens em massa via webhook
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="mass_dispatch_api_key">🔐 Chave API Evolution *</Label>
                <Input
                  id="mass_dispatch_api_key"
                  type="password"
                  {...register('mass_dispatch_api_key')}
                  placeholder="Sua chave da API Evolution"
                  className="mt-2"
                />
                {watch('mass_dispatch_api_key') && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Chave atual: {maskApiKey(watch('mass_dispatch_api_key'))}
                  </p>
                )}
              </div>
              
              <div>
                <Label htmlFor="mass_dispatch_instance">⚙️ Instância Evolution (nome) *</Label>
                <Input
                  id="mass_dispatch_instance"
                  {...register('mass_dispatch_instance')}
                  placeholder="Ex: minha-instancia"
                  className="mt-2"
                />
              </div>
              
              <div>
                <Label htmlFor="mass_dispatch_webhook_url">🌐 URL do Webhook de Disparo *</Label>
                <Input
                  id="mass_dispatch_webhook_url"
                  {...register('mass_dispatch_webhook_url')}
                  placeholder="https://webhook.chatprospero.com.br/webhook/disparomassaep"
                  className="mt-2"
                />
              </div>
              
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={testWebhook}
                  className="flex-1"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  Testar Integração
                </Button>
                
                <Button
                  type="submit"
                  disabled={saveSetting.isPending}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {saveSetting.isPending ? 'Salvando...' : 'Salvar Configuração'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

