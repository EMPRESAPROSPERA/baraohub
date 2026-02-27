import React from 'react';
import { Save, Search, TestTube } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent } from "@/core/ui/library/card";
import { useSaveSetting, useSettings } from '@/modules/plataforma/integracoes/nicho/madereira/hooks/useSettings';
import { useForm } from 'react-hook-form';
import { useToast } from "@/core/ui/hooks/useToast";

interface GoogleAdsFormData {
  google_ads_client_id: string;
  google_ads_client_secret: string;
  google_ads_customer_id: string;
}

export function GoogleAdsSettings() {
  const { data: settings } = useSettings('integrations');
  const saveSetting = useSaveSetting();
  const { toast } = useToast();
  const { register, handleSubmit, setValue } = useForm<GoogleAdsFormData>();

  React.useEffect(() => {
    if (settings) {
      settings.forEach((setting) => {
        if (setting.key in ({} as GoogleAdsFormData)) {
          setValue(setting.key as keyof GoogleAdsFormData, setting.value);
        }
      });
    }
  }, [settings, setValue]);

  const onSubmit = (data: GoogleAdsFormData) => {
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        saveSetting.mutate({
          key,
          value,
          category: 'integrations',
          description: key === 'google_ads_client_id' ? 'Client ID do Google Cloud' :
                      key === 'google_ads_client_secret' ? 'Client Secret do Google Cloud' :
                      'Customer ID do Google Ads',
        });
      }
    });
    
    toast({
      title: "Configurações salvas",
      description: "Configurações do Google Ads salvas com sucesso!",
    });
  };

  const testConnection = () => {
    setTimeout(() => {
      toast({
        title: "Teste realizado",
        description: "✅ Conexão com Google Ads testada com sucesso! (Mock)",
      });
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/30">
                <Search className="h-6 w-6 text-white" />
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
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={testConnection}
                  className="flex-1"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  Testar Conexão Google
                </Button>
                <Button
                  type="submit"
                  disabled={saveSetting.isPending}
                  className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {saveSetting.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

