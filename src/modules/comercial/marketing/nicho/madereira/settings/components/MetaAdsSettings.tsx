import React from 'react';
import { Save, TestTube, Target } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent } from "@/core/ui/library/card";
import { useSettings, useSaveSetting } from '@/modules/plataforma/integracoes/nicho/madereira/hooks/useSettings';
import { useForm } from 'react-hook-form';
import { useToast } from "@/core/ui/hooks/useToast";

interface MetaAdsFormData {
  meta_access_token: string;
  meta_ad_account_id: string;
  meta_app_id: string;
}

export function MetaAdsSettings() {
  const { data: settings } = useSettings('integrations');
  const saveSetting = useSaveSetting();
  const { toast } = useToast();
  const { register, handleSubmit, setValue } = useForm<MetaAdsFormData>();

  React.useEffect(() => {
    if (settings) {
      settings.forEach((setting) => {
        if (setting.key in ({} as MetaAdsFormData)) {
          setValue(setting.key as keyof MetaAdsFormData, setting.value);
        }
      });
    }
  }, [settings, setValue]);

  const onSubmit = (data: MetaAdsFormData) => {
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        saveSetting.mutate({
          key,
          value,
          category: 'integrations',
          description: key === 'meta_access_token' ? 'Token de acesso do Meta Business' :
                      key === 'meta_ad_account_id' ? 'ID da conta de anúncios do Meta Business' :
                      'ID da aplicação Meta',
        });
      }
    });
    
    toast({
      title: "Configurações salvas",
      description: "Configurações do Meta Ads salvas com sucesso!",
    });
  };

  const testConnection = () => {
    setTimeout(() => {
      toast({
        title: "Teste realizado",
        description: "✅ Conexão com Meta Ads testada com sucesso! (Mock)",
      });
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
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
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={testConnection}
                  className="flex-1"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  Testar Conexão Meta
                </Button>
                <Button
                  type="submit"
                  disabled={saveSetting.isPending}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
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

