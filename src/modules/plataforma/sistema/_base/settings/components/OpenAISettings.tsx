import React from 'react';
import { Save, Sparkles, TestTube } from 'lucide-react';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Card, CardContent } from "@/core/ui/library/card";
import { useSaveSetting, useSettings } from '@/modules/plataforma/integracoes/nicho/madereira/hooks/useSettings';
import { useForm } from 'react-hook-form';
import { useToast } from "@/core/ui/hooks/useToast";

interface OpenAIFormData {
  openai_api_key: string;
}

export function OpenAISettings() {
  const { data: settings } = useSettings('integrations');
  const saveSetting = useSaveSetting();
  const { toast } = useToast();
  const { register, handleSubmit, setValue, watch } = useForm<OpenAIFormData>();

  // Load existing settings
  React.useEffect(() => {
    if (settings) {
      const openaiSetting = settings.find(s => s.key === 'openai_api_key');
      if (openaiSetting) {
        setValue('openai_api_key', openaiSetting.value);
      }
    }
  }, [settings, setValue]);

  const onSubmit = (data: OpenAIFormData) => {
    if (data.openai_api_key) {
      saveSetting.mutate({
        key: 'openai_api_key',
        value: data.openai_api_key,
        category: 'integrations',
        description: 'Chave da API OpenAI para IA conversacional',
      }, {
        onSuccess: () => {
          toast({
            title: "Configuração salva",
            description: "Chave OpenAI salva com sucesso!",
          });
        }
      });
    }
  };

  const testConnection = async () => {
    const apiKey = watch('openai_api_key');
    
    if (!apiKey) {
      toast({
        title: "Chave não configurada",
        description: "Configure a chave OpenAI antes de testar.",
        variant: "destructive",
      });
      return;
    }

    console.log('Testando conexão com OpenAI...');
    
    // Mock test - em produção, fazer chamada real à API
    setTimeout(() => {
      toast({
        title: "Teste realizado",
        description: "✅ Conexão com OpenAI testada com sucesso! (Mock)",
      });
    }, 1000);
  };

  const maskApiKey = (value: string) => {
    if (!value) return '';
    return value.length > 8 
      ? `${value.substring(0, 4)}${'*'.repeat(value.length - 8)}${value.substring(value.length - 4)}` 
      : '*'.repeat(value.length);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Seção: OpenAI API */}
        <Card className="border-l-4 border-l-blue-500 bg-gradient-to-br from-blue-500/5 to-transparent">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">🤖 OpenAI API</h3>
                <p className="text-sm text-muted-foreground">
                  Configure a chave de API para IA conversacional, análise de texto, automações inteligentes e outros recursos de IA
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="openai_api_key" className="text-sm font-semibold">
                  🔐 Chave da API OpenAI *
                </Label>
                <Input
                  id="openai_api_key"
                  type="password"
                  {...register('openai_api_key')}
                  placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxx"
                  className="mt-2"
                />
                {watch('openai_api_key') && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Chave atual: <code className="bg-muted px-2 py-0.5 rounded">{maskApiKey(watch('openai_api_key'))}</code>
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={testConnection}
                  className="flex-1"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  Testar Conexão
                </Button>
                
                <Button
                  type="submit"
                  disabled={saveSetting.isPending}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {saveSetting.isPending ? 'Salvando...' : 'Salvar Configuração'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Info Card */}
        <Card className="border-dashed bg-muted/30">
          <CardContent className="p-5">
            <div className="space-y-3">
              <h4 className="font-semibold text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Recursos Disponíveis com OpenAI
              </h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                  Chat inteligente e atendimento automatizado
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                  Análise de sentimento em conversas
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                  Geração automática de respostas contextuais
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                  Categorização e tags automáticas
                </li>
                <li className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                  Análise de campanhas de marketing
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

