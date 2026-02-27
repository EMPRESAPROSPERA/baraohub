import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { AlertCircle, CheckCircle, Save, TestTube } from 'lucide-react';
import { useIntegrationConfig } from "@/modules/plataforma/integracoes/nicho/madereira/hooks/useIntegrationConfig";
import type { EvolutionApiConfig } from "@/modules/plataforma/integracoes/nicho/madereira/hooks/useIntegrationConfig";
import { Badge } from "@/core/ui/library/badge";

const EvolutionApiIntegration: React.FC = () => {
  const { config, isLoading, saveConfig, isSaving, testConfig, isTesting } = 
    useIntegrationConfig('evolution_api');

  const [formData, setFormData] = useState<EvolutionApiConfig>({
    url: '',
    apiKey: '',
    instanceName: '',
  });

  // Carregar dados existentes quando o config é carregado
  useEffect(() => {
    if (config?.config_data) {
      setFormData({
        url: config.config_data.url || '',
        apiKey: config.config_data.apiKey || '',
        instanceName: config.config_data.instanceName || '',
      });
    }
  }, [config]);

  const handleInputChange = (field: keyof EvolutionApiConfig) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value.trim(),
    }));
  };

  const handleSave = () => {
    saveConfig(formData);
  };

  const handleTest = () => {
    testConfig(formData);
  };

  const isFormValid = formData.url && formData.apiKey && formData.instanceName;
  const hasExistingConfig = !!config?.config_data;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Evolution API</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Carregando configurações...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Evolution API - WhatsApp Integration</CardTitle>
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
          <Label htmlFor="evolution_url">URL da Evolution API *</Label>
          <Input
            id="evolution_url"
            type="url"
            value={formData.url}
            onChange={handleInputChange('url')}
            placeholder="https://evolution.minhaapi.com"
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            URL base da sua instância Evolution API
          </p>
        </div>

        <div>
          <Label htmlFor="evolution_token">Token da API *</Label>
          <Input
            id="evolution_token"
            type="password"
            value={formData.apiKey}
            onChange={handleInputChange('apiKey')}
            placeholder="Seu token da Evolution API"
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            Token de autenticação da Evolution API
          </p>
        </div>

        <div>
          <Label htmlFor="evolution_instance">Nome da Instância *</Label>
          <Input
            id="evolution_instance"
            value={formData.instanceName}
            onChange={handleInputChange('instanceName')}
            placeholder="nome-da-instancia"
            required
          />
          <p className="text-xs text-muted-foreground mt-1">
            Nome da instância WhatsApp na Evolution API
          </p>
        </div>

        <div className="flex space-x-2 pt-4">
          <Button 
            onClick={handleSave}
            disabled={!isFormValid || isSaving}
            className="flex-1"
          >
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? 'Salvando...' : 'Salvar Configuração'}
          </Button>
          
          <Button 
            variant="outline"
            onClick={handleTest}
            disabled={!isFormValid || isTesting}
          >
            <TestTube className="h-4 w-4 mr-2" />
            {isTesting ? 'Testando...' : 'Testar'}
          </Button>
        </div>

        {hasExistingConfig && (
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              <CheckCircle className="h-4 w-4 inline mr-1" />
              Configuração salva em {new Date(config?.updated_at || '').toLocaleDateString('pt-BR')}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default EvolutionApiIntegration;