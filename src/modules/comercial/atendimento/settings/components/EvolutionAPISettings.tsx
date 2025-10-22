/**
 * Configurações da Evolution API - Módulo de Atendimento
 * Movido de src/components/settings/EvolutionAPISettings.tsx
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Save, TestTube, Settings, Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '../../services/database';

interface EvolutionConfig {
  api_url: string;
  api_key: string;
  enabled: boolean;
}

export function EvolutionAPISettings() {
  const { toast } = useToast();
  const [config, setConfig] = useState<EvolutionConfig>({
    api_url: '',
    api_key: '',
    enabled: false
  });
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Carregar configurações salvas
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      
      // Buscar configurações salvas no banco
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .eq('key', 'evolution_api_config')
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data && data.value) {
        const savedConfig = data.value as any;
        setConfig({
          api_url: savedConfig.api_url || '',
          api_key: savedConfig.api_key || '',
          enabled: savedConfig.enabled || false
        });
      } else {
        // Se não existir, usar valores das variáveis de ambiente como padrão
        const envUrl = import.meta.env.VITE_EVOLUTION_API_URL || '';
        const envKey = import.meta.env.VITE_EVOLUTION_API_KEY || '';
        
        setConfig({
          api_url: envUrl,
          api_key: envKey,
          enabled: !!(envUrl && envKey)
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as configurações",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    try {
      setLoading(true);

      // Upsert na tabela settings
      const { error } = await supabase
        .from('settings')
        .upsert({
          category: 'integration',
          key: 'evolution_api_config',
          value: config,
          description: 'Configurações da Evolution API'
        }, {
          onConflict: 'key'
        });

      if (error) throw error;

      toast({
        title: "Sucesso!",
        description: "Configurações salvas com sucesso",
      });
      
      setHasChanges(false);
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar as configurações",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async () => {
    try {
      setTesting(true);

      const response = await fetch(`${config.api_url}/instance/fetchInstances`, {
        method: 'GET',
        headers: {
          'apikey': config.api_key,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      toast({
        title: "Conexão bem-sucedida!",
        description: `Conectado à Evolution API. ${data.length || 0} instâncias encontradas.`,
      });
    } catch (error: any) {
      console.error('Erro ao testar conexão:', error);
      toast({
        title: "Erro na conexão",
        description: error.message || "Não foi possível conectar à Evolution API",
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleConfigChange = (field: keyof EvolutionConfig, value: any) => {
    setConfig(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Evolution API</h3>
        <p className="text-sm text-muted-foreground">
          Configure a conexão com a Evolution API para integração WhatsApp
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configurações de Conexão
          </CardTitle>
          <CardDescription>
            Configure a URL e chave de API para conectar ao servidor Evolution
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* URL da API */}
          <div className="space-y-2">
            <Label htmlFor="api_url">URL da API</Label>
            <Input
              id="api_url"
              placeholder="https://api.evolution.com.br"
              value={config.api_url}
              onChange={(e) => handleConfigChange('api_url', e.target.value)}
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              URL base do servidor Evolution API
            </p>
          </div>

          {/* API Key */}
          <div className="space-y-2">
            <Label htmlFor="api_key">Chave da API</Label>
            <div className="flex gap-2">
              <Input
                id="api_key"
                type={showApiKey ? 'text' : 'password'}
                placeholder="Sua chave de API"
                value={config.api_key}
                onChange={(e) => handleConfigChange('api_key', e.target.value)}
                disabled={loading}
                className="flex-1"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowApiKey(!showApiKey)}
              >
                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Chave de autenticação global da Evolution API
            </p>
          </div>

          {/* Status */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <p className="font-medium">Status da Integração</p>
              <p className="text-sm text-muted-foreground">
                {config.enabled ? 'Ativa' : 'Inativa'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {config.enabled ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <XCircle className="h-5 w-5 text-gray-400" />
              )}
            </div>
          </div>

          {/* Botões de ação */}
          <div className="flex gap-2 pt-4">
            <Button
              onClick={testConnection}
              disabled={!config.api_url || !config.api_key || testing || loading}
              variant="outline"
              className="flex items-center gap-2"
            >
              <TestTube className="h-4 w-4" />
              {testing ? 'Testando...' : 'Testar Conexão'}
            </Button>
            <Button
              onClick={saveConfig}
              disabled={!hasChanges || loading}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {loading ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Alerta informativo */}
      <Alert>
        <AlertDescription>
          <strong>Importante:</strong> As configurações da Evolution API são compartilhadas
          entre todas as instâncias do WhatsApp. Configure a URL e chave de API corretamente
          para garantir a comunicação com o servidor.
        </AlertDescription>
      </Alert>
    </div>
  );
}


