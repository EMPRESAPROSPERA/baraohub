/**
 * N8N Webhook Configuration
 * Configuração simples do webhook base do N8N para setup Evolution
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Save, Zap, CheckCircle, AlertCircle, Loader2, Eye, EyeOff, TestTube } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { Badge } from "@/core/ui/library/badge";
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

interface N8nWebhookConfig {
  webhookUrl: string;
  apiKey?: string;
}

const N8nWebhookConfig: React.FC = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [config, setConfig] = useState<any | null>(null);
  const [formData, setFormData] = useState<N8nWebhookConfig>({
    webhookUrl: '',
    apiKey: '',
  });

  // Carregar configuração existente
  useEffect(() => {
    const loadConfig = async () => {
      if (!companyId) return;

      try {
        const { data, error } = await supabase
          .from('integration_configs')
          .select('*')
          .eq('company_id', companyId)
          .eq('integration_type', 'n8n_webhook')
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Error loading n8n webhook config:', error);
          return;
        }

        if (data) {
          setConfig(data);
          const configData = data.config_data as N8nWebhookConfig;
          setFormData({
            webhookUrl: configData?.webhookUrl || '',
            apiKey: configData?.apiKey || '',
          });
        }
      } catch (error) {
        console.error('Error loading n8n webhook config:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadConfig();
  }, [companyId]);

  const handleInputChange = (field: keyof N8nWebhookConfig) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const validateForm = (): boolean => {
    if (!formData.webhookUrl) {
      toast({
        title: 'Webhook URL obrigatória',
        description: 'Por favor, insira a URL do webhook N8N.',
        variant: 'destructive',
      });
      return false;
    }

    if (!formData.webhookUrl.startsWith('http')) {
      toast({
        title: 'URL inválida',
        description: 'A URL deve começar com http:// ou https://',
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
        integration_type: 'n8n_webhook',
        config_data: formData,
        is_active: true,
      };

      if (config?.id) {
        const { data, error } = await supabase
          .from('integration_configs')
          .update({
            config_data: formData,
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('id', config.id)
          .select()
          .single();

        if (error) throw error;
        setConfig(data);
      } else {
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
        description: 'O webhook N8N foi configurado com sucesso.',
      });
    } catch (error: any) {
      console.error('Error saving n8n webhook config:', error);
      toast({
        title: 'Erro ao salvar',
        description: error.message || 'Erro ao salvar configurações.',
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
      const response = await fetch(formData.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(formData.apiKey && { 'Authorization': `Bearer ${formData.apiKey}` }),
        },
        body: JSON.stringify({
          action: 'test',
          message: 'Test connection from Baron Uni Nexus',
          timestamp: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        toast({
          title: 'Teste bem-sucedido!',
          description: 'O webhook N8N está respondendo corretamente.',
        });
      } else {
        toast({
          title: 'Erro no teste',
          description: `O webhook retornou status ${response.status}`,
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Erro no teste',
        description: error.message || 'Não foi possível conectar ao webhook.',
        variant: 'destructive',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const isFormValid = !!formData.webhookUrl;
  const hasExistingConfig = !!config?.config_data;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex items-center space-x-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Carregando configurações...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Webhook N8N</h3>
          <p className="text-sm text-muted-foreground">
            Configure o webhook do N8N para automatizar o setup de instâncias Evolution
          </p>
        </div>
        {hasExistingConfig && (
          <Badge variant={config?.is_active ? "default" : "secondary"}>
            {config?.is_active ? (
              <>
                <CheckCircle className="h-3 w-3 mr-1" />
                Ativo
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

      <div className="space-y-4">
        <div>
          <Label htmlFor="webhook_url">URL do Webhook N8N *</Label>
          <Input
            id="webhook_url"
            type="url"
            value={formData.webhookUrl}
            onChange={handleInputChange('webhookUrl')}
            placeholder="https://n8n.minhaempresa.com/webhook/evolution-setup"
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            URL do webhook configurado no N8N para receber ações de setup
          </p>
        </div>

        <div>
          <Label htmlFor="api_key">API Key (Opcional)</Label>
          <div className="relative">
            <Input
              id="api_key"
              type={showApiKey ? 'text' : 'password'}
              value={showApiKey ? formData.apiKey : (formData.apiKey && formData.apiKey.length > 0 ? `${formData.apiKey.substring(0, 5)}••••••••` : '')}
              onChange={handleInputChange('apiKey')}
              placeholder="Chave de autenticação (opcional)"
              className="pr-10 font-mono"
              onFocus={(e) => {
                if (!showApiKey && formData.apiKey && formData.apiKey.length > 0) {
                  e.target.value = formData.apiKey;
                }
              }}
            />
            {formData.apiKey && (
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
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Chave de autenticação se seu N8N exigir (será enviada no header Authorization)
          </p>
        </div>

        <div className="flex space-x-2 pt-2">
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
            <p className="text-sm text-muted-foreground flex items-center">
              <CheckCircle className="h-4 w-4 inline mr-2" />
              Configuração salva em {new Date(config?.updated_at || '').toLocaleDateString('pt-BR')}
            </p>
          </div>
        )}

        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-900">
          <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100 flex items-center mb-2">
            <Zap className="h-4 w-4 mr-2" />
            Como funciona:
          </h4>
          <ul className="text-xs text-blue-800 dark:text-blue-200 space-y-1">
            <li>• Este webhook será usado para criar e configurar instâncias Evolution</li>
            <li>• Cada ação (criar, conectar, configurar, etc) será enviada para este endpoint</li>
            <li>• O N8N processará cada ação usando um switch baseado no campo "action"</li>
            <li>• Configure o workflow N8N para receber: action, instance_name, company_id, data</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default N8nWebhookConfig;



