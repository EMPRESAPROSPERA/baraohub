import React from 'react';
import { Save, Target, TestTube } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent } from "@/core/ui/library/card";
import { useSaveSetting, useSettings } from '@/modules/plataforma/integracoes/nicho/madereira/hooks/useSettings';
import { useForm } from 'react-hook-form';
import { useToast } from "@/core/ui/hooks/useToast";

interface MarketingFormData {
  meta_access_token: string;
  meta_ad_account_id: string;
  meta_app_id: string;
  google_ads_client_id: string;
  google_ads_client_secret: string;
  google_ads_customer_id: string;
}

export function MarketingIntegrationsSettings() {
  const { data: settings } = useSettings('integrations');
  const saveSetting = useSaveSetting();
  const { toast } = useToast();
  const { register, handleSubmit, setValue } = useForm<MarketingFormData>();

  // Load existing settings
  React.useEffect(() => {
    if (settings) {
      settings.forEach((setting) => {
        if (setting.key in ({} as MarketingFormData)) {
          setValue(setting.key as keyof MarketingFormData, setting.value);
        }
      });
    }
  }, [settings, setValue]);

  const onSubmit = (data: MarketingFormData) => {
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
      description: "Configurações de marketing salvas com sucesso!",
    });
  };

  const getFieldDescription = (key: string): string => {
    const descriptions: Record<string, string> = {
      meta_access_token: 'Token de acesso do Meta Business',
      meta_ad_account_id: 'ID da conta de anúncios do Meta Business',
      meta_app_id: 'ID da aplicação Meta',
      google_ads_client_id: 'Client ID do Google Cloud',
      google_ads_client_secret: 'Client Secret do Google Cloud',
      google_ads_customer_id: 'Customer ID do Google Ads',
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
        {/* Meta Ads */}
        <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Target className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">📘 Meta Ads (Facebook/Instagram)</h3>
                <p className="text-sm text-muted-foreground">
                  Configure integração com Meta Business para campanhas automáticas
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="meta_access_token">Token de Acesso *</Label>
                  <Input
                    id="meta_access_token"
                    type="password"
                    {...register('meta_access_token')}
                    placeholder="Token do Meta Business"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="meta_ad_account_id">ID da Conta de Anúncios</Label>
                  <Input
                    id="meta_ad_account_id"
                    {...register('meta_ad_account_id')}
                    placeholder="act_123456789"
                    className="mt-2"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="meta_app_id">App ID</Label>
                <Input
                  id="meta_app_id"
                  {...register('meta_app_id')}
                  placeholder="ID da aplicação Meta"
                  className="mt-2"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => testConnection('Meta Ads')}
                className="w-full"
              >
                <TestTube className="h-4 w-4 mr-2" />
                Testar Conexão Meta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Google Ads */}
        <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/30">
                <Target className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">🔍 Google Ads</h3>
                <p className="text-sm text-muted-foreground">
                  Configure integração com Google Ads para campanhas de pesquisa
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="google_ads_client_id">Client ID</Label>
                  <Input
                    id="google_ads_client_id"
                    {...register('google_ads_client_id')}
                    placeholder="Client ID do Google Cloud"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="google_ads_client_secret">Client Secret</Label>
                  <Input
                    id="google_ads_client_secret"
                    type="password"
                    {...register('google_ads_client_secret')}
                    placeholder="Client Secret do Google Cloud"
                    className="mt-2"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="google_ads_customer_id">Customer ID</Label>
                <Input
                  id="google_ads_customer_id"
                  {...register('google_ads_customer_id')}
                  placeholder="123-456-7890"
                  className="mt-2"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => testConnection('Google Ads')}
                className="w-full"
              >
                <TestTube className="h-4 w-4 mr-2" />
                Testar Conexão Google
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

