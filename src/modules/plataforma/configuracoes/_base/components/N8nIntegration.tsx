import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Save, TestTube, CheckCircle, AlertCircle, Loader2, Eye, EyeOff, PlayCircle, Workflow } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { Badge } from "@/core/ui/library/badge";
import { supabase } from '@/integrations/supabase/client';
import { AutomationEngine, AutomationFlowDefinition } from '../../../../../../packages/lib/automation-engine';
import { IntegrationManager, BaseIntegrationAdapter } from '../../../../../../packages/lib/integrations';

interface N8nConfig {
  url: string;
  apiKey: string;
  workflowId: string;
  webhookUrl: string;
}

interface N8nConfigData {
  id?: string;
  n8n_url: string;
  n8n_api_key: string;
  workflow_id?: string | null;
  webhook_url: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface AutomationFlowRow {
  id: string;
  name: string;
  status: 'draft' | 'published';
  version: number;
  variables?: Record<string, any>;
  definition?: Record<string, any>;
}

class PreviewIntegrationAdapter extends BaseIntegrationAdapter {
  async sendMessage(payload: any) {
    return { delivered: true, payload };
  }
}

const N8nIntegration: React.FC = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [config, setConfig] = useState<N8nConfigData | null>(null);
  const [automationFlows, setAutomationFlows] = useState<AutomationFlowRow[]>([]);
  const [isLoadingFlows, setIsLoadingFlows] = useState(false);
  const [previewResult, setPreviewResult] = useState('');
  const [isRunningPreview, setIsRunningPreview] = useState(false);
  const automationEngine = useMemo(() => new AutomationEngine(), []);
  const [formData, setFormData] = useState<N8nConfig>({
    url: '',
    apiKey: '',
    workflowId: '',
    webhookUrl: '',
  });

  // Carregar configuração global existente
  useEffect(() => {
    const loadConfig = async () => {
      try {
        const { data, error } = await supabase
          .from('company_n8n_integrations')
          .select('*')
          .eq('is_active', true)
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
          setFormData({
            url: data.n8n_url || '',
            apiKey: data.n8n_api_key || '',
            workflowId: data.workflow_id || '',
            webhookUrl: data.webhook_url || '',
          });
        }
      } catch (error) {
        console.error('Error loading n8n config:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadConfig();
  }, [toast]);

  useEffect(() => {
    const loadFlows = async () => {
      setIsLoadingFlows(true);
      const { data, error } = await supabase
        .from('automation_flows')
        .select('id, name, status, version, variables, definition')
        .order('version', { ascending: false })
        .limit(5);

      if (error) {
        console.error('[N8nIntegration] Erro ao carregar automações internas', error);
        toast({
          title: 'Erro ao buscar automações',
          description: 'Não foi possível carregar os fluxos internos.',
          variant: 'destructive',
        });
      } else if (data) {
        setAutomationFlows(data as AutomationFlowRow[]);
      }

      setIsLoadingFlows(false);
    };

    loadFlows();
  }, [toast]);

  useEffect(() => {
    try {
      IntegrationManager.getAdapter('automation-preview');
    } catch (error) {
      IntegrationManager.registerAdapter('automation-preview', new PreviewIntegrationAdapter({ baseUrl: '' }));
      console.info('[N8nIntegration] Registrado adapter local para preview de automação interna');
    }
  }, []);

  const handleInputChange = (field: keyof N8nConfig) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value.trim(),
    }));
  };

  const buildAutomationDefinition = (row: AutomationFlowRow): AutomationFlowDefinition => {
    const definition = row.definition as { nodes?: any[]; connections?: any[] } | undefined;

    return {
      id: row.id,
      name: row.name,
      status: row.status,
      version: row.version,
      variables: row.variables || {},
      nodes:
        definition?.nodes ||
        ([
          { id: 'trigger-local', type: 'trigger', label: 'Webhook interno', config: { event: row.name } },
          {
            id: 'action-local',
            type: 'action',
            label: 'Chamada interna',
            integration: 'automation-preview',
            action: 'sendMessage',
            config: { text: 'Fluxo interno executado' },
          },
        ] as any),
      connections:
        definition?.connections ||
        ([
          {
            id: 'edge-local',
            from: 'trigger-local',
            to: 'action-local',
            pathLabel: 'on-receive',
          },
        ] as any),
    };
  };

  const previewInternalFlow = async (flowId: string) => {
    const flowRow = automationFlows.find(flow => flow.id === flowId);
    if (!flowRow) return;

    setIsRunningPreview(true);
    try {
      const definition = buildAutomationDefinition(flowRow);
      const result = await automationEngine.executeFlow(definition, { variables: definition.variables || {} });
      const lines = result.steps.map(step => `• ${step.nodeId} → ${step.status}${step.error ? ` (${step.error})` : ''}`);
      setPreviewResult(lines.join('\n'));
    } catch (error) {
      setPreviewResult(`Erro ao executar fluxo interno: ${(error as Error).message}`);
    }
    setIsRunningPreview(false);
  };

  const registerInternalWebhook = (flowId: string) => {
    const flowRow = automationFlows.find(flow => flow.id === flowId);
    if (!flowRow) return;

    const definition = buildAutomationDefinition(flowRow);
    automationEngine.registerFlowWebhook(flowRow.name || 'internal-webhook', definition);
    toast({
      title: 'Webhook interno pronto',
      description: 'Fluxo registrado na engine interna para chamadas locais.',
    });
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

    if (!formData.webhookUrl) {
      toast({
        title: 'Webhook URL obrigatória',
        description: 'Por favor, insira a URL do webhook do N8N.',
        variant: 'destructive',
      });
      return false;
    }

    if (!formData.webhookUrl.startsWith('http')) {
      toast({
        title: 'Webhook URL inválida',
        description: 'A URL do webhook deve começar com http:// ou https://',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      const payload = {
        n8n_url: formData.url,
        n8n_api_key: formData.apiKey,
        workflow_id: formData.workflowId || null,
        webhook_url: formData.webhookUrl,
        is_active: true, // Sempre ativa para configuração global
      };

      if (config?.id) {
        // Desativar outras configurações (deve haver apenas uma ativa)
        await supabase
          .from('company_n8n_integrations')
          .update({ is_active: false })
          .neq('id', config.id);

        // Update existing config
        const { data, error } = await supabase
          .from('company_n8n_integrations')
          .update({
            n8n_url: formData.url,
            n8n_api_key: formData.apiKey,
            workflow_id: formData.workflowId || null,
            webhook_url: formData.webhookUrl,
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', config.id)
          .select()
          .single();

        if (error) throw error;
        setConfig(data);
      } else {
        // Desativar qualquer configuração existente
        await supabase
          .from('company_n8n_integrations')
          .update({ is_active: false });

        // Create new config
        const { data, error } = await supabase
          .from('company_n8n_integrations')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;
        setConfig(data);
      }

      // Verificar se foi realmente salvo
      const { data: savedConfig, error: verifyError } = await supabase
        .from('company_n8n_integrations')
        .select('*')
        .eq('is_active', true)
        .maybeSingle();
      
      console.log('[N8nIntegration] Configuração salva e verificada:', {
        id: savedConfig?.id,
        hasWebhookUrl: !!savedConfig?.webhook_url,
        webhookUrl: savedConfig?.webhook_url,
        error: verifyError
      });

      toast({
        title: 'Configuração salva!',
        description: 'As configurações globais do N8N foram salvas com sucesso.',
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
      console.log('[N8nIntegration] Testando conexão N8N:', {
        url: formData.url,
        hasApiKey: !!formData.apiKey,
        apiKeyLength: formData.apiKey?.length || 0,
        workflowId: formData.workflowId || 'não informado'
      });
      
      const { data, error } = await supabase.functions.invoke('n8n-test-connection', {
        body: {
          url: formData.url,
          apiKey: formData.apiKey,
          workflowId: formData.workflowId || undefined,
        }
      });
      
      console.log('[N8nIntegration] Resposta da edge function:', { data, error });

      // Se houve erro na invocação da função
      if (error) {
        console.error('Edge function error:', error);
        let errorMessage = 'Erro ao conectar com o serviço de teste.';
        
        // Melhorar mensagem de erro baseado no tipo de erro
        if (error.message) {
          if (error.message.includes('Function not found') || error.message.includes('404')) {
            errorMessage = 'Edge function n8n-test-connection não encontrada. Verifique se a função está implantada no Supabase.';
          } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
            errorMessage = 'Erro de autenticação. Verifique se você está logado corretamente.';
          } else if (error.message.includes('Network') || error.message.includes('fetch')) {
            errorMessage = 'Erro de rede. Verifique sua conexão com a internet.';
          } else {
            errorMessage = `Erro: ${error.message}`;
          }
        }
        
        toast({
          title: 'Erro no teste',
          description: errorMessage,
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
      let errorMessage = 'Erro interno ao testar conexão.';
      
      if (error?.message) {
        if (error.message.includes('Function not found') || error.message.includes('404')) {
          errorMessage = 'Edge function n8n-test-connection não encontrada. Verifique se a função está implantada no Supabase.';
        } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
          errorMessage = 'Erro de autenticação. Verifique se você está logado corretamente.';
        } else if (error.message.includes('Network') || error.message.includes('fetch')) {
          errorMessage = 'Erro de rede. Verifique sua conexão com a internet.';
        } else {
          errorMessage = `Erro: ${error.message}`;
        }
      }
      
      toast({
        title: 'Erro no teste',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const isFormValid = formData.url && formData.apiKey && formData.webhookUrl;
  const hasExistingConfig = !!config?.id;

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
            <Badge variant="default">
              <CheckCircle className="h-3 w-3 mr-1" />
              Configurado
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

        <div>
          <Label htmlFor="webhook_url">URL do Webhook *</Label>
          <Input
            id="webhook_url"
            type="url"
            value={formData.webhookUrl}
            onChange={handleInputChange('webhookUrl')}
            placeholder="https://seu-n8n.com/webhook/evolution"
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            URL do webhook do N8N que receberá os eventos da Evolution API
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

        <div className="rounded-lg border bg-muted/50 p-4 mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium flex items-center gap-2">
                <Workflow className="h-4 w-4" /> Engine interna de automação
              </p>
              <p className="text-xs text-muted-foreground">
                Fluxos versionados no Supabase com execução direta pelo IntegrationManager, sem webhooks externos.
              </p>
            </div>
            <Badge variant="secondary">Beta</Badge>
          </div>

          {isLoadingFlows ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando fluxos...
            </div>
          ) : automationFlows.length > 0 ? (
            <div className="space-y-2">
              {automationFlows.map(flow => (
                <div key={flow.id} className="rounded-md border bg-background p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{flow.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Versão v{flow.version} • {flow.status === 'published' ? 'Publicado' : 'Rascunho'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => registerInternalWebhook(flow.id)}>
                        <Workflow className="h-4 w-4 mr-2" /> Registrar webhook
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => previewInternalFlow(flow.id)}
                        disabled={isRunningPreview}
                      >
                        {isRunningPreview ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <PlayCircle className="h-4 w-4 mr-2" />
                        )}
                        {isRunningPreview ? 'Executando...' : 'Preview interno'}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum fluxo interno publicado ainda. Publique um fluxo na tabela automation_flows para pré-visualizar por aqui.
            </p>
          )}

          {previewResult && (
            <div className="rounded-md border bg-background p-3 text-xs font-mono whitespace-pre-wrap">
              {previewResult}
            </div>
          )}
        </div>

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