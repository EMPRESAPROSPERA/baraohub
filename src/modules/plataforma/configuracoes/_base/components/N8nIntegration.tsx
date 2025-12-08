import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Save, TestTube, CheckCircle, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { Badge } from "@/core/ui/library/badge";
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/core/ui/library/select";

interface N8nConfig {
  url: string;
  apiKey: string;
  workflowId: string;
  instanceName: string;
  instanceTag: string;
  webhookUrl: string;
}

interface N8nConfigData {
  id?: string;
  company_id: string;
  integration_type: string;
  config_data: any; // Using any to handle Json type from Supabase
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface WhatsAppInstance {
  id: string;
  instance_name: string;
  status: string;
}

const N8nIntegration: React.FC = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [config, setConfig] = useState<N8nConfigData | null>(null);
  const [instances, setInstances] = useState<WhatsAppInstance[]>([]);
  const [isLoadingInstances, setIsLoadingInstances] = useState(false);
  const [formData, setFormData] = useState<N8nConfig>({
    url: '',
    apiKey: '',
    workflowId: '',
    instanceName: '',
    instanceTag: '',
    webhookUrl: '',
  });

  // Carregar instâncias WhatsApp
  useEffect(() => {
    const loadInstances = async () => {
      setIsLoadingInstances(true);
      try {
        const { data, error } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .select('id, instance_name, status')
          .eq('is_active', true)
          .order('instance_name');

        if (error) {
          console.error('Error loading instances:', error);
          return;
        }

        if (data) {
          setInstances(data);
        }
      } catch (error) {
        console.error('Error loading instances:', error);
      } finally {
        setIsLoadingInstances(false);
      }
    };

    loadInstances();
  }, []);

  // Carregar configuração existente
  useEffect(() => {
    const loadConfig = async () => {
      if (!companyId) return;

      try {
        const { data, error } = await supabase
          .from('integration_configs')
          .select('*')
          .eq('company_id', companyId)
          .eq('integration_type', 'n8n')
          .maybeSingle();

        if (error) {
          console.error('Error loading n8n config:', error);
          toast({
            title: 'Erro ao carregar configuração',
            description: 'Não foi possível carregar a configuração do N8N.',
            variant: 'destructive',
          });
          return;
        }

        if (data) {
          setConfig(data);
          const configData = data.config_data as unknown as N8nConfig;
          setFormData({
            url: configData?.url || '',
            apiKey: configData?.apiKey || '',
            workflowId: configData?.workflowId || '',
            instanceName: configData?.instanceName || '',
            instanceTag: configData?.instanceTag || '',
            webhookUrl: configData?.webhookUrl || '',
          });
        }
      } catch (error) {
        console.error('Error loading n8n config:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadConfig();
  }, [companyId, toast]);

  const handleInputChange = (field: keyof N8nConfig) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value.trim(),
    }));
  };

  const handleSelectChange = (field: keyof N8nConfig, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.url) {
      toast({
        title: 'URL obrigatória',
        description: 'Por favor, insira a URL do N8N.',
        variant: 'destructive',
      });
      return false;
    }

    if (!formData.url.startsWith('http')) {
      toast({
        title: 'URL inválida',
        description: 'A URL deve começar com http:// ou https://',
        variant: 'destructive',
      });
      return false;
    }

    if (!formData.apiKey) {
      toast({
        title: 'API Key obrigatória',
        description: 'Por favor, insira a API Key do N8N.',
        variant: 'destructive',
      });
      return false;
    }

    if (!formData.instanceName) {
      toast({
        title: 'Instância obrigatória',
        description: 'Por favor, selecione uma instância do WhatsApp.',
        variant: 'destructive',
      });
      return false;
    }

    if (!formData.instanceTag) {
      toast({
        title: 'Tag obrigatória',
        description: 'Por favor, insira uma tag para a instância.',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    if (!companyId || !validateForm()) return;

    setIsSaving(true);
    try {
      // Gerar webhook URL dinâmico baseado na instância selecionada
      const webhookUrl = formData.webhookUrl || 
        (formData.instanceName 
          ? `${window.location.origin}/api/webhooks/n8n/${formData.instanceName}`
          : '');

      const configToSave = {
        ...formData,
        webhookUrl,
      };

      const payload = {
        company_id: companyId,
        integration_type: 'n8n',
        config_data: configToSave as any,
        is_active: true,
      };

      if (config?.id) {
        // Update existing config
        const { data, error } = await supabase
          .from('integration_configs')
          .update({
            config_data: configToSave as any,
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', config.id)
          .select()
          .single();

        if (error) throw error;
        setConfig(data);
      } else {
        // Create new config
        const { data, error } = await supabase
          .from('integration_configs')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;
        setConfig(data);
      }

      toast({
        title: 'Configuração salva!',
        description: 'As configurações do N8N foram salvas com sucesso.',
      });
    } catch (error: any) {
      console.error('Error saving n8n config:', error);
      toast({
        title: 'Erro ao salvar',
        description: error.message || 'Erro ao salvar configurações do N8N.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    if (!validateForm()) return;

    setIsTesting(true);
    try {
      // Chamar a edge function para testar a conexão
      const { data, error } = await supabase.functions.invoke('n8n-test-connection', {
        body: {
          url: formData.url,
          apiKey: formData.apiKey,
          workflowId: formData.workflowId || undefined,
        }
      });

      // Se houve erro na invocação da função
      if (error) {
        console.error('Edge function error:', error);
        toast({
          title: 'Erro no teste',
          description: 'Erro ao conectar com o serviço de teste. Tente novamente.',
          variant: 'destructive',
        });
        return;
      }

      // Se a função retornou dados, verificar se foi sucesso
      if (data && data.success) {
        toast({
          title: 'Teste realizado com sucesso!',
          description: data.message + (data.workflows ? ` (${data.workflows} workflows encontrados)` : ''),
        });
      } else if (data && !data.success) {
        // Erro específico do N8N
        toast({
          title: 'Erro na conexão com N8N',
          description: data.error || 'Verifique suas credenciais e tente novamente.',
          variant: 'destructive',
        });
      } else {
        // Resposta inesperada
        toast({
          title: 'Erro no teste',
          description: 'Resposta inesperada do servidor.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error testing n8n connection:', error);
      toast({
        title: 'Erro no teste',
        description: 'Erro interno. Verifique o console para mais detalhes.',
        variant: 'destructive',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const isFormValid = formData.url && formData.apiKey && formData.instanceName && formData.instanceTag;
  const hasExistingConfig = !!config?.config_data;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>N8N Integration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Carregando configurações...</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>N8N Integration - Automação de Workflows</CardTitle>
          {hasExistingConfig && (
            <Badge variant={config?.is_active ? "default" : "secondary"}>
              {config?.is_active ? (
                <>
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Configurado
                </>
              ) : (
                <>
                  <AlertCircle className="h-3 w-3 mr-1" />
                  Inativo
                </>
              )}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="n8n_url">URL do N8N *</Label>
          <Input
            id="n8n_url"
            type="url"
            value={formData.url}
            onChange={handleInputChange('url')}
            placeholder="https://n8n.minhaempresa.com"
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            URL base da sua instância N8N
          </p>
        </div>

        <div>
          <Label htmlFor="n8n_api_key">API Key *</Label>
          <div className="relative">
            <Input
              id="n8n_api_key"
              type={showApiKey ? 'text' : 'password'}
              value={showApiKey ? formData.apiKey : (formData.apiKey.length > 0 ? `${formData.apiKey.substring(0, 5)}••••••••` : '')}
              onChange={handleInputChange('apiKey')}
              placeholder="Sua chave da API N8N"
              className="pr-10 font-mono"
              required
              onFocus={(e) => {
                if (!showApiKey && formData.apiKey.length > 0) {
                  // Mostrar o valor real quando focar para edição
                  e.target.value = formData.apiKey;
                }
              }}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowApiKey(!showApiKey)}
            >
              {showApiKey ? (
                <EyeOff className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Eye className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Chave de autenticação para acessar a API do N8N
          </p>
        </div>

        <div>
          <Label htmlFor="n8n_workflow_id">ID do Workflow (Opcional)</Label>
          <Input
            id="n8n_workflow_id"
            value={formData.workflowId}
            onChange={handleInputChange('workflowId')}
            placeholder="workflow-123"
          />
          <p className="text-xs text-muted-foreground mt-1">
            ID do workflow principal para automação comercial
          </p>
        </div>

        <div className="border-t pt-4">
          <h3 className="text-sm font-medium mb-3">Configuração de Instância WhatsApp</h3>
          
          <div className="mb-4">
            <Label htmlFor="instance_name">Nome da Instância WhatsApp *</Label>
            <Select
              value={formData.instanceName}
              onValueChange={(value) => handleSelectChange('instanceName', value)}
              disabled={isLoadingInstances}
            >
              <SelectTrigger id="instance_name">
                <SelectValue placeholder={isLoadingInstances ? "Carregando..." : "Selecione uma instância"} />
              </SelectTrigger>
              <SelectContent>
                {instances.map((instance) => (
                  <SelectItem key={instance.id} value={instance.instance_name}>
                    {instance.instance_name} ({instance.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1">
              Instância do WhatsApp que será usada para atendimento live
            </p>
          </div>

          <div className="mb-4">
            <Label htmlFor="instance_tag">Tag da Instância *</Label>
            <Input
              id="instance_tag"
              value={formData.instanceTag}
              onChange={handleInputChange('instanceTag')}
              placeholder="ex: atendimento-principal"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Tag única para identificar a instância no N8N
            </p>
          </div>

          <div>
            <Label htmlFor="webhook_url">URL do Webhook (Opcional)</Label>
            <Input
              id="webhook_url"
              value={formData.webhookUrl}
              onChange={handleInputChange('webhookUrl')}
              placeholder="Será gerado automaticamente se não informado"
            />
            <p className="text-xs text-muted-foreground mt-1">
              URL do webhook do N8N que receberá os eventos
            </p>
          </div>
        </div>

        <div className="flex space-x-2 pt-4">
          <Button 
            onClick={handleSave}
            disabled={!isFormValid || isSaving}
            className="flex-1"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {isSaving ? 'Salvando...' : 'Salvar Configuração'}
          </Button>
          
          <Button 
            variant="outline"
            onClick={handleTest}
            disabled={!isFormValid || isTesting}
          >
            {isTesting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <TestTube className="h-4 w-4 mr-2" />
            )}
            {isTesting ? 'Testando...' : 'Testar'}
          </Button>
        </div>

        {hasExistingConfig && (
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              <CheckCircle className="h-4 w-4 inline mr-1" />
              Configuração salva em {new Date(config?.updated_at || '').toLocaleDateString('pt-BR')}
            </p>
            {formData.workflowId && (
              <p className="text-sm text-muted-foreground mt-1">
                Workflow ID: {formData.workflowId}
              </p>
            )}
          </div>
        )}

        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="text-sm font-medium text-blue-900 mb-2">ℹ️ Como configurar:</h4>
          <ul className="text-xs text-blue-800 space-y-1">
            <li>• Configure um webhook no N8N apontando para nossa API</li>
            <li>• Use a URL: <code className="bg-blue-100 px-1 rounded">https://soaajmlthzewgdqlcwuj.supabase.co/functions/v1/n8n-webhook</code></li>
            <li>• Configure os eventos que deseja automatizar (leads, vendas, etc.)</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default N8nIntegration;