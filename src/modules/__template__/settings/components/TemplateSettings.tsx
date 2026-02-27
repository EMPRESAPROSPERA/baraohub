/**
 * TemplateSettings - Componente de Configurações do Template
 * 
 * Demonstra como criar uma página de settings usando Page System
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Separator } from "@/core/ui/library/separator";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Info, Save, TestTube } from 'lucide-react';
import { toast } from 'sonner';

interface TemplateConfig {
  enabled: boolean;
  apiKey: string;
  webhookUrl: string;
}

/**
 * Componente de configurações do template
 * 
 * NOTA: Este componente é renderizado DENTRO do StandardPage
 * pela DynamicSettingsPage. Você NÃO precisa usar StandardPage aqui.
 */
export function TemplateSettings() {
  const [config, setConfig] = useState<TemplateConfig>({
    enabled: true,
    apiKey: '',
    webhookUrl: ''
  });
  
  const [hasChanges, setHasChanges] = useState(false);

  const handleChange = (field: keyof TemplateConfig, value: unknown) => {
    setConfig(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      // Aqui você salvaria as configurações
      // Exemplo: await saveSettings('template', config);
      
      toast.success('Configurações salvas com sucesso!');
      setHasChanges(false);
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar configurações');
    }
  };

  const handleTest = async () => {
    try {
      toast.info('Testando configurações...');
      
      // Aqui você testaria as configurações
      // Exemplo: await testConnection(config);
      
      toast.success('Configurações válidas!');
    } catch (error) {
      toast.error('Erro no teste de configurações');
    }
  };

  return (
    <div className="space-y-6">
      {/* Informação */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>💡 Dica:</strong> Este componente demonstra uma página de configurações típica.
          Use tabs para organizar configurações complexas.
        </AlertDescription>
      </Alert>

      {/* Tabs de configuração */}
      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="general">Geral</TabsTrigger>
          <TabsTrigger value="api">API</TabsTrigger>
          <TabsTrigger value="advanced">Avançado</TabsTrigger>
        </TabsList>

        {/* Aba Geral */}
        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Configurações Gerais</CardTitle>
              <CardDescription>
                Configurações básicas do módulo
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Status Ativo/Inativo */}
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="enabled">Módulo Ativo</Label>
                  <p className="text-xs text-muted-foreground">
                    Ativar/desativar funcionalidades do módulo
                  </p>
                </div>
                <Switch
                  id="enabled"
                  checked={config.enabled}
                  onCheckedChange={(checked) => handleChange('enabled', checked)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba API */}
        <TabsContent value="api" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Configurações de API</CardTitle>
              <CardDescription>
                Chaves e endpoints de API
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* API Key */}
              <div className="space-y-2">
                <Label htmlFor="api-key">Chave de API</Label>
                <Input
                  id="api-key"
                  type="password"
                  value={config.apiKey}
                  onChange={(e) => handleChange('apiKey', e.target.value)}
                  placeholder="sk_..."
                />
                <p className="text-xs text-muted-foreground">
                  Sua chave de acesso à API
                </p>
              </div>

              <Separator />

              {/* Webhook URL */}
              <div className="space-y-2">
                <Label htmlFor="webhook">URL do Webhook</Label>
                <Input
                  id="webhook"
                  type="url"
                  value={config.webhookUrl}
                  onChange={(e) => handleChange('webhookUrl', e.target.value)}
                  placeholder="https://..."
                />
                <p className="text-xs text-muted-foreground">
                  URL para receber notificações
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba Avançado */}
        <TabsContent value="advanced" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Configurações Avançadas</CardTitle>
              <CardDescription>
                Configurações para usuários avançados
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Configurações avançadas virão aqui...
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Botões de ação */}
      <div className="flex gap-3">
        <Button
          onClick={handleSave}
          disabled={!hasChanges}
          className="flex-1"
        >
          <Save className="h-4 w-4 mr-2" />
          Salvar Configurações
        </Button>
        
        <Button
          onClick={handleTest}
          variant="outline"
          className="flex-1"
        >
          <TestTube className="h-4 w-4 mr-2" />
          Testar Configurações
        </Button>
      </div>

      {/* Alerta de mudanças não salvas */}
      {hasChanges && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            ⚠️ Você tem alterações não salvas!
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

/**
 * IMPORTANTE:
 * 
 * 1. Este componente é renderizado DENTRO do StandardPage pela DynamicSettingsPage
 * 2. NÃO use StandardPage aqui, apenas retorne o conteúdo
 * 3. Use Tabs para organizar settings complexas
 * 4. Sempre mostre feedback (toast) nas ações
 * 5. Indique mudanças não salvas
 */



