import React from 'react';
import { Save, TestTube, DollarSign } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent } from "@/core/ui/library/card";
import { useSettings, useSaveSetting } from '@/modules/plataforma/integracoes/nicho/madereira/hooks/useSettings';
import { useForm } from 'react-hook-form';
import { useToast } from "@/core/ui/hooks/useToast";

interface FinanceiroFormData {
  asaas_public_key: string;
  asaas_private_key: string;
  asaas_webhook_url: string;
  nf_cnpj: string;
  nf_token: string;
}

export function FinanceiroIntegrationsSettings() {
  const { data: settings } = useSettings('integrations');
  const saveSetting = useSaveSetting();
  const { toast } = useToast();
  const { register, handleSubmit, setValue } = useForm<FinanceiroFormData>();

  // Load existing settings
  React.useEffect(() => {
    if (settings) {
      settings.forEach((setting) => {
        if (setting.key in ({} as FinanceiroFormData)) {
          setValue(setting.key as keyof FinanceiroFormData, setting.value);
        }
      });
    }
  }, [settings, setValue]);

  const onSubmit = (data: FinanceiroFormData) => {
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
      description: "Configurações financeiras salvas com sucesso!",
    });
  };

  const getFieldDescription = (key: string): string => {
    const descriptions: Record<string, string> = {
      asaas_public_key: 'Chave pública do Asaas',
      asaas_private_key: 'Chave privada do Asaas',
      asaas_webhook_url: 'URL do webhook para pagamentos',
      nf_cnpj: 'CNPJ emissor da nota fiscal',
      nf_token: 'Token da prefeitura para NF',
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
        {/* Asaas - Gateway de Pagamentos */}
        <Card className="border-l-4 border-l-green-500 bg-gradient-to-br from-green-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center shadow-lg shadow-green-500/30">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">💳 Asaas - Gateway de Pagamentos</h3>
                <p className="text-sm text-muted-foreground">
                  Configure integração com Asaas para processar pagamentos online
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="asaas_public_key">Chave Pública</Label>
                  <Input
                    id="asaas_public_key"
                    {...register('asaas_public_key')}
                    placeholder="Chave pública do Asaas"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="asaas_private_key">Chave Privada</Label>
                  <Input
                    id="asaas_private_key"
                    type="password"
                    {...register('asaas_private_key')}
                    placeholder="Chave privada do Asaas"
                    className="mt-2"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="asaas_webhook_url">Webhook de Pagamentos</Label>
                <Input
                  id="asaas_webhook_url"
                  {...register('asaas_webhook_url')}
                  placeholder="URL para receber notificações"
                  className="mt-2"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => testConnection('Asaas')}
                className="w-full"
              >
                <TestTube className="h-4 w-4 mr-2" />
                Testar API Asaas
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Nota Fiscal - Emissão Automática */}
        <Card className="border-l-4 border-l-yellow-500 bg-gradient-to-br from-yellow-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center shadow-lg shadow-yellow-500/30">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">🧾 Nota Fiscal - Emissão Automática</h3>
                <p className="text-sm text-muted-foreground">
                  Configure emissão automática de notas fiscais de serviço
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="nf_cnpj">CNPJ Emissor</Label>
                  <Input
                    id="nf_cnpj"
                    {...register('nf_cnpj')}
                    placeholder="00.000.000/0000-00"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="nf_token">Token da Prefeitura</Label>
                  <Input
                    id="nf_token"
                    type="password"
                    {...register('nf_token')}
                    placeholder="Token fornecido pela prefeitura"
                    className="mt-2"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => testConnection('Nota Fiscal')}
                className="w-full"
              >
                <TestTube className="h-4 w-4 mr-2" />
                Testar Emissão
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Botão de Salvar */}
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={saveSetting.isPending}
            className="bg-gradient-to-r from-green-500 to-yellow-600 hover:from-green-600 hover:to-yellow-700"
          >
            <Save className="h-4 w-4 mr-2" />
            {saveSetting.isPending ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </div>
      </form>
    </div>
  );
}

