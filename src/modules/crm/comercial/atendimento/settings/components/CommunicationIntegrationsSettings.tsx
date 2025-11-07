import React from 'react';
import { Save, TestTube, MessageSquare } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Card, CardContent } from "@/core/ui/library/card";
import { useSettings, useSaveSetting } from '@/modules/sistema/integracoes/hooks/useSettings';
import { useForm } from 'react-hook-form';
import { useToast } from "@/core/ui/hooks/useToast";

interface CommunicationFormData {
  evolution_api_token: string;
  evolution_api_url: string;
  evolution_ai_enabled: boolean;
  whatsapp_n8n_token: string;
  whatsapp_bot_id: string;
  whatsapp_webhook_url: string;
}

export function CommunicationIntegrationsSettings() {
  const { data: settings } = useSettings('integrations');
  const saveSetting = useSaveSetting();
  const { toast } = useToast();
  const { register, handleSubmit, setValue, watch } = useForm<CommunicationFormData>();

  // Load existing settings
  React.useEffect(() => {
    if (settings) {
      settings.forEach((setting) => {
        if (setting.key in ({} as CommunicationFormData)) {
          setValue(setting.key as keyof CommunicationFormData, setting.value);
        }
      });
    }
  }, [settings, setValue]);

  const onSubmit = (data: CommunicationFormData) => {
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
      description: "Configurações de comunicação salvas com sucesso!",
    });
  };

  const getFieldDescription = (key: string): string => {
    const descriptions: Record<string, string> = {
      evolution_api_token: 'Token da API Evolution para WhatsApp',
      evolution_api_url: 'URL base da API Evolution',
      evolution_ai_enabled: 'Ativar IA de atendimento automático',
      whatsapp_n8n_token: 'Token do n8n para automação WhatsApp',
      whatsapp_bot_id: 'ID do bot no WhatsApp',
      whatsapp_webhook_url: 'URL do webhook para respostas',
    };
    return descriptions[key] || '';
  };

  const testConnection = (service: string) => {
    console.log(`Testando conexão com ${service}`);
    
    setTimeout(() => {
      toast({
        title: "Teste realizado",
        description: `✅ Conexão com ${service} testada com sucesso! (Mock)`,
      });
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Evolution API */}
        <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <MessageSquare className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">🚀 Evolution API</h3>
                <p className="text-sm text-muted-foreground">
                  Configure Evolution API para atendimento WhatsApp
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="evolution_api_token">Token da API</Label>
                <Input
                  id="evolution_api_token"
                  type="password"
                  {...register('evolution_api_token')}
                  placeholder="Seu token da Evolution API"
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="evolution_api_url">URL Base</Label>
                <Input
                  id="evolution_api_url"
                  {...register('evolution_api_url')}
                  placeholder="https://api.evolution.com"
                  className="mt-2"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="evolution_ai_enabled"
                  onCheckedChange={(checked) => setValue('evolution_ai_enabled', checked)}
                />
                <Label htmlFor="evolution_ai_enabled">Ativar IA de Atendimento</Label>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => testConnection('Evolution API')}
                className="w-full"
              >
                <TestTube className="h-4 w-4 mr-2" />
                Testar Conexão
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* WhatsApp Bot (n8n) */}
        <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-green-500/30">
                <MessageSquare className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">🤖 WhatsApp Bot (n8n)</h3>
                <p className="text-sm text-muted-foreground">
                  Configure bot de automação com n8n
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="whatsapp_n8n_token">Token n8n</Label>
                <Input
                  id="whatsapp_n8n_token"
                  type="password"
                  {...register('whatsapp_n8n_token')}
                  placeholder="Token do workflow n8n"
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="whatsapp_bot_id">ID do Bot</Label>
                <Input
                  id="whatsapp_bot_id"
                  {...register('whatsapp_bot_id')}
                  placeholder="ID único do bot"
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="whatsapp_webhook_url">URL do Webhook</Label>
                <Input
                  id="whatsapp_webhook_url"
                  {...register('whatsapp_webhook_url')}
                  placeholder="https://webhook.site/your-url"
                  className="mt-2"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => testConnection('WhatsApp Bot')}
                className="w-full"
              >
                <TestTube className="h-4 w-4 mr-2" />
                Testar Bot
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Botão de Salvar */}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={saveSetting.isPending}
            className="bg-gradient-to-r from-blue-500 to-green-600 hover:from-blue-600 hover:to-green-700"
          >
            <Save className="h-4 w-4 mr-2" />
            {saveSetting.isPending ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </div>
      </form>
    </div>
  );
}

