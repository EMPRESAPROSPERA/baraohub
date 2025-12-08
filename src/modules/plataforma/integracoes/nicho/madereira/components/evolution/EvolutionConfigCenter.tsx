import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Switch } from "@/core/ui/library/switch";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Separator } from "@/core/ui/library/separator";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Badge } from "@/core/ui/library/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { AlertTriangle, Save, RotateCcw, Download, Upload, Info, TestTube } from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from '@/integrations/supabase/client';
import { 
  evolutionAPIService, 
  type WebhookConfig as APIWebhookConfig, 
  type EvolutionSettings as APIEvolutionSettings
} from '@/integrations/evolution';

// Definindo tipos locais para evitar conflitos de TypeScript
interface LocalEvolutionSettings {
  rejectCalls: boolean;
  ignoreGroups: boolean;
  alwaysOnline: boolean;
  readMessages: boolean;
  syncFullHistory: boolean;
  readStatus: boolean;
}

interface LocalWebhookConfig {
  url: string;
  enabled: boolean;
  events: string[];
  headers?: Record<string, string>;
}

interface WhatsAppIntegration {
  id: string;
  name?: string;
  instance_name: string;
  api_key: string;
  status?: string;
  connection_status?: string;
}

// Lista de eventos disponíveis com descrições
const availableEvents = [
  { name: 'APPLICATION_STARTUP', description: 'Quando a aplicação inicia' },
  { name: 'CALL', description: 'Chamadas de voz/vídeo recebidas' },
  { name: 'CHATS_DELETE', description: 'Quando conversas são deletadas' },
  { name: 'CHATS_SET', description: 'Quando conversas são definidas' },
  { name: 'CHATS_UPDATE', description: 'Quando conversas são atualizadas' },
  { name: 'CHATS_UPSERT', description: 'Quando conversas são inseridas/atualizadas' },
  { name: 'CONNECTION_UPDATE', description: 'Mudanças no status da conexão' },
  { name: 'CONTACTS_SET', description: 'Quando contatos são definidos' },
  { name: 'CONTACTS_UPDATE', description: 'Quando contatos são atualizados' },
  { name: 'CONTACTS_UPSERT', description: 'Quando contatos são inseridos/atualizados' },
  { name: 'GROUP_PARTICIPANTS_UPDATE', description: 'Mudanças em participantes de grupos' },
  { name: 'GROUP_UPDATE', description: 'Atualizações em grupos' },
  { name: 'GROUPS_UPSERT', description: 'Quando grupos são inseridos/atualizados' },
  { name: 'LABELS_ASSOCIATION', description: 'Associações de etiquetas' },
  { name: 'LABELS_EDIT', description: 'Edição de etiquetas' },
  { name: 'MESSAGES_DELETE', description: 'Quando mensagens são deletadas' },
  { name: 'MESSAGES_SET', description: 'Quando mensagens são definidas' },
  { name: 'MESSAGES_UPDATE', description: 'Quando mensagens são atualizadas' },
  { name: 'MESSAGES_UPSERT', description: 'Quando mensagens são inseridas/atualizadas' },
  { name: 'PRESENCE_UPDATE', description: 'Mudanças de presença (online/offline)' },
  { name: 'QRCODE_UPDATED', description: 'Quando o QR Code é atualizado' },
  { name: 'REMOVE_INSTANCE', description: 'Quando uma instância é removida' },
  { name: 'SEND_MESSAGE', description: 'Quando uma mensagem é enviada' },
  { name: 'TYPEBOT_CHANGE_STATUS', description: 'Mudanças no status do Typebot' },
  { name: 'TYPEBOT_START', description: 'Quando o Typebot inicia' },
  { name: 'WEBSOCKET_INSTANCE', description: 'Eventos do WebSocket da instância' }
];

export function EvolutionConfigCenter() {
  const { toast } = useToast();
  const [integrations, setIntegrations] = useState<WhatsAppIntegration[]>([]);
  const [selectedIntegration, setSelectedIntegration] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  // Estados para configurações
  const [settings, setSettings] = useState<LocalEvolutionSettings>({
    rejectCalls: false,
    ignoreGroups: false,
    alwaysOnline: false,
    readMessages: true,
    syncFullHistory: false,
    readStatus: true
  });

  const [webhookConfig, setWebhookConfig] = useState<LocalWebhookConfig>({
    url: '',
    enabled: false,
    events: [],
    headers: {}
  });

  // Carregar integrações do WhatsApp
  useEffect(() => {
    loadIntegrations();
  }, []);

  // Validar variáveis de ambiente necessárias
  useEffect(() => {
    const evolutionApiUrl = import.meta.env.VITE_EVOLUTION_API_URL;
    const evolutionApiKey = import.meta.env.VITE_EVOLUTION_API_KEY;

    if (!evolutionApiUrl || !evolutionApiKey) {
      toast({
        title: "Configuração Incompleta",
        description: "Variáveis de ambiente VITE_EVOLUTION_API_URL e VITE_EVOLUTION_API_KEY são obrigatórias",
        variant: "destructive",
      });
    }
  }, [toast]);

  const loadIntegrations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('id, instance_name, api_key, connection_status')
        .eq('connection_status', 'connected');

      if (error) throw error;
      setIntegrations(data || []);
    } catch (error) {
      console.error('Erro ao carregar integrações:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as integrações WhatsApp",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const syncFromAPI = async () => {
    if (!selectedIntegration) return;

    const integration = integrations.find(i => i.id === selectedIntegration);
    if (!integration) return;

    try {
      setLoading(true);
      console.log('🔄 Iniciando sincronização da API Evolution...');
      console.log('Integração selecionada:', integration.instance_name);

      const result = await evolutionAPIService({
        baseURL: '', apiKey: '', instanceName: integration.instance_name
      }).syncConfigurationFromAPI(integration.instance_name);
      console.log('📥 Resultado da sincronização:', result);

      if (result.evolution_settings) {
        console.log('⚙️ Aplicando configurações:', result.evolution_settings);
        setSettings(result.evolution_settings);
      }

      if (result.webhook_config) {
        console.log('🔗 Aplicando webhook config:', result.webhook_config);
        // Mapear para estrutura local
        setWebhookConfig({
          url: result.webhook_config.url,
          enabled: result.webhook_config.enabled,
          events: result.webhook_config.events,
          headers: {}
        });
      }

      // Salvar no banco de dados
      await saveToDatabase();

      toast({
        title: "Sucesso",
        description: "Configurações sincronizadas com sucesso da API",
      });
    } catch (error) {
      console.error('❌ Erro na sincronização:', error);
      toast({
        title: "Erro na Sincronização",
        description: `Erro ao sincronizar: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const syncToAPI = async () => {
    if (!selectedIntegration) return;

    const integration = integrations.find(i => i.id === selectedIntegration);
    if (!integration) return;

    try {
      setSaving(true);
      console.log('📤 Enviando configurações para API Evolution...');

      const configToSend = {
        settings,
        webhook: {
          enabled: webhookConfig.enabled,
          url: webhookConfig.url,
          webhookByEvents: true,
          webhookBase64: false,
          events: webhookConfig.events
        }
      };
      console.log('📦 Configurações a enviar:', configToSend);

      const result = await evolutionAPIService({
        baseURL: '', apiKey: '', instanceName: integration.instance_name
      }).applyFullConfiguration(
        integration.instance_name,
        configToSend.settings,
        configToSend.webhook
      );

      if (result.success) {
        // Salvar no banco de dados também
        await saveToDatabase();

        toast({
          title: "Sucesso",
          description: "Configurações aplicadas com sucesso na API",
        });
      } else {
        throw new Error('Erro ao aplicar configurações');
      }
    } catch (error) {
      console.error('❌ Erro ao enviar para API:', error);
      toast({
        title: "Erro",
        description: `Erro ao aplicar na API: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    if (!selectedIntegration) return;

    const integration = integrations.find(i => i.id === selectedIntegration);
    if (!integration) return;

    try {
      setTesting(true);
      console.log('🧪 Testando conexão com API Evolution...');

      // Tentar buscar configurações como teste de conectividade
      const result = await evolutionAPIService({
        baseURL: '', apiKey: '', instanceName: integration.instance_name
      }).syncConfigurationFromAPI(integration.instance_name);
      
      if (result) {
        toast({
          title: "Conexão OK",
          description: "Conexão com a API Evolution está funcionando",
        });
      } else {
        throw new Error('Falha na conexão');
      }
    } catch (error) {
      console.error('❌ Erro no teste de conexão:', error);
      toast({
        title: "Falha na Conexão",
        description: `Erro: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  const saveToDatabase = async () => {
    if (!selectedIntegration) return;

    try {
      const integration = integrations.find(i => i.id === selectedIntegration);
      if (!integration) throw new Error('Integração não encontrada');

      // Usar casting para evitar erro de TypeScript até o script SQL ser executado
      const { error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .update({
          evolution_settings: settings,
          webhook_config: webhookConfig
        } as any)
        .eq('id', selectedIntegration);

      if (error) throw error;
    } catch (error) {
      console.error('Erro ao salvar no banco:', error);
      throw error;
    }
  };

  const loadFromDatabase = async () => {
    if (!selectedIntegration) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_integrations')
        .select('*')
        .eq('id', selectedIntegration)
        .single();

      if (error) throw error;

      // Usar casting para evitar erro de TypeScript
      const integration = data as any;

      if (integration.evolution_settings) {
        setSettings(integration.evolution_settings);
      }

      if (integration.webhook_config) {
        setWebhookConfig(integration.webhook_config);
      }
    } catch (error) {
      console.error('Erro ao carregar do banco:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar configurações salvas",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Carregar configurações quando trocar de integração
  useEffect(() => {
    if (selectedIntegration) {
      loadFromDatabase();
    }
  }, [selectedIntegration]);

  const handleEventToggle = (eventName: string, enabled: boolean) => {
    setWebhookConfig(prev => ({
      ...prev,
      events: enabled
        ? [...prev.events, eventName]
        : prev.events.filter(e => e !== eventName)
    }));
  };

  const handleSettingChange = (key: keyof LocalEvolutionSettings, value: boolean) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Centro de Configuração Evolution API</h1>
          <p className="text-muted-foreground">
            Configure webhooks, settings e sincronize com a Evolution API
          </p>
        </div>
      </div>

      {/* Seleção de Integração */}
      <Card>
        <CardHeader>
          <CardTitle>Selecionar Instância</CardTitle>
          <CardDescription>
            Escolha a instância WhatsApp para configurar
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Select value={selectedIntegration} onValueChange={setSelectedIntegration}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione uma instância WhatsApp" />
              </SelectTrigger>
              <SelectContent>
                {integrations.map((integration) => (
                  <SelectItem key={integration.id} value={integration.id}>
                    {integration.instance_name} ({integration.connection_status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedIntegration && (
              <div className="flex gap-2">
                <Button
                  onClick={testConnection}
                  disabled={testing}
                  variant="outline"
                  size="sm"
                >
                  <TestTube className="w-4 h-4 mr-2" />
                  {testing ? 'Testando...' : 'Testar Conexão'}
                </Button>
                <Button
                  onClick={syncFromAPI}
                  disabled={loading}
                  variant="outline"
                  size="sm"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {loading ? 'Sincronizando...' : 'Puxar da API'}
                </Button>
                <Button
                  onClick={syncToAPI}
                  disabled={saving}
                  size="sm"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {saving ? 'Enviando...' : 'Enviar para API'}
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Verificação de Integrações */}
      {loading ? (
        <div className="text-center py-8">
          <p>Carregando integrações...</p>
        </div>
      ) : (
        <>
        {integrations.length === 0 ? (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Nenhuma integração WhatsApp conectada encontrada. 
              Conecte uma instância primeiro para configurar.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            {/* Alerta sobre Script SQL */}
            <Alert className="mb-6">
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>⚠️ Importante:</strong> Para funcionar corretamente, execute primeiro o script SQL: 
                <code className="ml-1 px-2 py-1 bg-muted rounded">ADD_EVOLUTION_CONFIG_FIELDS.sql</code>
                <br />
                Este script adiciona os campos necessários na tabela <code>whatsapp_integrations</code>.
              </AlertDescription>
            </Alert>

            {selectedIntegration && (
              <Tabs defaultValue="settings" className="space-y-6">
                <TabsList>
                  <TabsTrigger value="settings">Configurações Gerais</TabsTrigger>
                  <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
                </TabsList>

                {/* Configurações Gerais */}
                <TabsContent value="settings">
                  <Card>
                    <CardHeader>
                      <CardTitle>Configurações da Instância</CardTitle>
                      <CardDescription>
                        Configure o comportamento geral da instância Evolution API
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Rejeitar Chamadas */}
                        <div className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="space-y-1">
                            <Label className="text-base font-medium">Rejeitar Chamadas</Label>
                            <p className="text-sm text-muted-foreground">
                              Rejeita automaticamente chamadas de voz e vídeo recebidas
                            </p>
                          </div>
                          <Switch
                            checked={settings.rejectCalls}
                            onCheckedChange={(checked) => handleSettingChange('rejectCalls', checked)}
                          />
                        </div>

                        {/* Ignorar Grupos */}
                        <div className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="space-y-1">
                            <Label className="text-base font-medium">Ignorar Grupos</Label>
                            <p className="text-sm text-muted-foreground">
                              Não processa mensagens de grupos automaticamente
                            </p>
                          </div>
                          <Switch
                            checked={settings.ignoreGroups}
                            onCheckedChange={(checked) => handleSettingChange('ignoreGroups', checked)}
                          />
                        </div>

                        {/* Sempre Online */}
                        <div className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="space-y-1">
                            <Label className="text-base font-medium">Sempre Online</Label>
                            <p className="text-sm text-muted-foreground">
                              Mantém o status sempre como "online" no WhatsApp
                            </p>
                          </div>
                          <Switch
                            checked={settings.alwaysOnline}
                            onCheckedChange={(checked) => handleSettingChange('alwaysOnline', checked)}
                          />
                        </div>

                        {/* Ler Mensagens */}
                        <div className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="space-y-1">
                            <Label className="text-base font-medium">Ler Mensagens</Label>
                            <p className="text-sm text-muted-foreground">
                              Automaticamente marca mensagens como lidas
                            </p>
                          </div>
                          <Switch
                            checked={settings.readMessages}
                            onCheckedChange={(checked) => handleSettingChange('readMessages', checked)}
                          />
                        </div>

                        {/* Sincronizar Histórico Completo */}
                        <div className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="space-y-1">
                            <Label className="text-base font-medium">Sincronizar Histórico Completo</Label>
                            <p className="text-sm text-muted-foreground">
                              Sincroniza todo o histórico de mensagens ao conectar
                            </p>
                          </div>
                          <Switch
                            checked={settings.syncFullHistory}
                            onCheckedChange={(checked) => handleSettingChange('syncFullHistory', checked)}
                          />
                        </div>

                        {/* Status de Leitura */}
                        <div className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="space-y-1">
                            <Label className="text-base font-medium">Status de Leitura</Label>
                            <p className="text-sm text-muted-foreground">
                              Permite que outros vejam quando você leu as mensagens
                            </p>
                          </div>
                          <Switch
                            checked={settings.readStatus}
                            onCheckedChange={(checked) => handleSettingChange('readStatus', checked)}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Configuração de Webhooks */}
                <TabsContent value="webhooks">
                  <Card>
                    <CardHeader>
                      <CardTitle>Configuração de Webhooks</CardTitle>
                      <CardDescription>
                        Configure a URL e eventos para receber notificações em tempo real
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* URL do Webhook */}
                      <div className="space-y-2">
                        <Label htmlFor="webhook-url">URL do Webhook</Label>
                        <Input
                          id="webhook-url"
                          placeholder="https://seu-servidor.com/webhook"
                          value={webhookConfig.url}
                          onChange={(e) => setWebhookConfig(prev => ({ ...prev, url: e.target.value }))}
                        />
                        <p className="text-sm text-muted-foreground">
                          URL onde os eventos serão enviados via POST
                        </p>
                      </div>

                      {/* Habilitar Webhook */}
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <Label className="text-base font-medium">Habilitar Webhook</Label>
                          <p className="text-sm text-muted-foreground">
                            Ativa o envio de eventos para a URL configurada
                          </p>
                        </div>
                        <Switch
                          checked={webhookConfig.enabled}
                          onCheckedChange={(checked) => setWebhookConfig(prev => ({ ...prev, enabled: checked }))}
                        />
                      </div>

                      <Separator />

                      {/* Eventos do Webhook */}
                      <div className="space-y-4">
                        <div>
                          <Label className="text-base font-medium">Eventos do Webhook</Label>
                          <p className="text-sm text-muted-foreground">
                            Selecione quais eventos deseja receber no seu webhook
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {availableEvents.map((event) => (
                            <div key={event.name} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="space-y-1 flex-1">
                                <div className="flex items-center gap-2">
                                  <Label className="text-sm font-medium">{event.name}</Label>
                                  <Badge 
                                    variant={webhookConfig.events.includes(event.name) ? "default" : "secondary"}
                                    className="text-xs"
                                  >
                                    {webhookConfig.events.includes(event.name) ? "Ativo" : "Inativo"}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">{event.description}</p>
                              </div>
                              <Switch
                                checked={webhookConfig.events.includes(event.name)}
                                onCheckedChange={(checked) => handleEventToggle(event.name, checked)}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Resumo dos Eventos Selecionados */}
                      {webhookConfig.events.length > 0 && (
                        <div className="p-4 bg-muted/50 rounded-lg">
                          <Label className="text-sm font-medium">Eventos Selecionados ({webhookConfig.events.length})</Label>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {webhookConfig.events.map((eventName) => (
                              <Badge key={eventName} variant="outline" className="text-xs">
                                {eventName}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            )}
          </>
        )}
        </>
      )}
    </div>
  );
}
