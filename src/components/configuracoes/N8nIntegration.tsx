import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, TestTube, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/hooks/useCompanyScope';

interface N8nConfig {
  url: string;
  apiKey: string;
  workflowId: string;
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

const N8nIntegration: React.FC = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [config, setConfig] = useState<N8nConfigData | null>(null);
  const [formData, setFormData] = useState<N8nConfig>({
    url: '',
    apiKey: '',
    workflowId: '',
  });

  // Carregar configuração existente
  useEffect(() => {
    const loadConfig = async () => {
      if (!companyId) return;

      try {
        const { data, error } = await supabase
          .from('integration_configs')
          .select('*')
          .eq('hub_company_id', companyId)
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

    return true;
  };

  const handleSave = async () => {
    if (!companyId || !validateForm()) return;

    setIsSaving(true);
    try {
      const payload = {
        company_id: companyId,
        integration_type: 'n8n',
        config_data: formData as any,
        is_active: true,
      };

      if (config?.id) {
        // Update existing config
        const { data, error } = await supabase
          .from('integration_configs')
          .update({
            config_data: formData as any,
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

  const isFormValid = formData.url && formData.apiKey;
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
          <Input
            id="n8n_api_key"
            type="password"
            value={formData.apiKey}
            onChange={handleInputChange('apiKey')}
            placeholder="Sua chave da API N8N"
            required
          />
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