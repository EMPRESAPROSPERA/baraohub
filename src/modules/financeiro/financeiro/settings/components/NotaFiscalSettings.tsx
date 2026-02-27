import React from 'react';
import { FileText, Save, TestTube } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent } from "@/core/ui/library/card";
import { useSaveSetting, useSettings } from '@/modules/plataforma/integracoes/nicho/madereira/hooks/useSettings';
import { useForm } from 'react-hook-form';
import { useToast } from "@/core/ui/hooks/useToast";

interface NotaFiscalFormData {
  nf_cnpj: string;
  nf_token: string;
}

export function NotaFiscalSettings() {
  const { data: settings } = useSettings('integrations');
  const saveSetting = useSaveSetting();
  const { toast } = useToast();
  const { register, handleSubmit, setValue } = useForm<NotaFiscalFormData>();

  React.useEffect(() => {
    if (settings) {
      settings.forEach((setting) => {
        if (setting.key in ({} as NotaFiscalFormData)) {
          setValue(setting.key as keyof NotaFiscalFormData, setting.value);
        }
      });
    }
  }, [settings, setValue]);

  const onSubmit = (data: NotaFiscalFormData) => {
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        saveSetting.mutate({
          key,
          value,
          category: 'integrations',
          description: key === 'nf_cnpj' ? 'CNPJ emissor da nota fiscal' : 'Token da prefeitura para NF',
        });
      }
    });
    
    toast({
      title: "Configurações salvas",
      description: "Configurações de Nota Fiscal salvas com sucesso!",
    });
  };

  const testConnection = () => {
    setTimeout(() => {
      toast({
        title: "Teste realizado",
        description: "✅ Emissão de Nota Fiscal testada com sucesso! (Mock)",
      });
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card className="border-l-4 border-l-yellow-500 bg-gradient-to-br from-yellow-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center shadow-lg shadow-yellow-500/30">
                <FileText className="h-6 w-6 text-white" />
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
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={testConnection}
                  className="flex-1"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  Testar Emissão
                </Button>
                <Button
                  type="submit"
                  disabled={saveSetting.isPending}
                  className="flex-1 bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-600 hover:to-orange-700"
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

