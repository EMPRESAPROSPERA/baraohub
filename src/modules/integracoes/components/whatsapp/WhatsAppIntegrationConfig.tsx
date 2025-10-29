import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { MessageCircle, Settings, Phone, CheckCircle, AlertCircle, Activity, Trash2, Copy, Building2, Users, Webhook } from 'lucide-react';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/core/ui/library/dialog';
import { supabase } from '@/integrations/supabase/client';

// Todos os eventos disponíveis da Evolution API
const AVAILABLE_EVENTS = [
  'APPLICATION_STARTUP',
  'CALL',
  'CHATS_DELETE',
  'CHATS_SET',
  'CHATS_UPDATE',
  'CHATS_UPSERT',
  'CONNECTION_UPDATE',
  'CONTACTS_SET',
  'CONTACTS_UPDATE',
  'CONTACTS_UPSERT',
  'GROUP_PARTICIPANTS_UPDATE',
  'GROUP_UPDATE',
  'GROUPS_UPSERT',
  'LABELS_ASSOCIATION',
  'LABELS_EDIT',
  'LOGOUT_INSTANCE',
  'MESSAGES_DELETE',
  'MESSAGES_SET',
  'MESSAGES_UPDATE',
  'MESSAGES_UPSERT',
  'PRESENCE_UPDATE',
  'QRCODE_UPDATED',
  'REMOVE_INSTANCE',
  'SEND_MESSAGE',
  'TYPEBOT_CHANGE_STATUS',
  'TYPEBOT_START',
];

// Eventos recomendados
const RECOMMENDED_EVENTS = ['MESSAGES_UPSERT'];

// Gerar URL do webhook automaticamente baseada na configuração do Supabase
const getWebhookUrl = () => {
  const supabaseUrl = "https://apuamoerskotzllteudx.supabase.co";
  return `${supabaseUrl}/functions/v1/whatsapp-webhook`;
};

export const WhatsAppIntegrationConfig = () => {
  const { integrations, isLoading, saveIntegration, testConnection, deleteIntegration } = useWhatsAppIntegration();

  const [selectedId, setSelectedId] = useState('');
  const [isConnecting, setIsConnecting] = useState<string | null>(null); // Track which integration is being connected
  const [connectionLogs, setConnectionLogs] = useState<Record<string, { error: string; timestamp: Date }>>({});
  const [isNewIntegrationModalOpen, setIsNewIntegrationModalOpen] = useState(false);
  
  // Escutar evento para nova instância vindo do header
  useEffect(() => {
    const handleNewInstanceEvent = (event: CustomEvent) => {
      if (event.detail?.action === 'new') {
        setIsNewIntegrationModalOpen(true);
      }
    };

    window.addEventListener('whatsapp-new-instance', handleNewInstanceEvent as EventListener);
    return () => {
      window.removeEventListener('whatsapp-new-instance', handleNewInstanceEvent as EventListener);
    };
  }, []);

  const [config, setConfig] = useState({
    instance_name: '',
    api_key: '',
    api_url: 'https://api.chatprospero.com.br',
    webhook_url: getWebhookUrl(),
    auto_reply: false,
    auto_reply_message: 'Olá! Recebemos sua mensagem e retornaremos em breve.',
    business_hours_enabled: false,
    business_hours_start: '09:00',
    business_hours_end: '18:00',
    is_connected: false,
    // Controles de acesso
    instance_scope: 'global' as 'global' | 'company' | 'group',
    company_id: null as string | null,
    scope_set_id: null as string | null,
    user_access_type: 'all' as 'all' | 'role' | 'specific',
    allowed_roles: ['admin', 'superadmin'] as string[],
    allowed_users: [] as string[],
  });
  
  const [companies, setCompanies] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'connected' | 'error'>('idle');
  
  // Estados para Settings e Webhooks
  const [evolutionSettings, setEvolutionSettings] = useState({
    reject_call: true,
    msg_call: 'Desculpe, não atendemos chamadas por aqui.',
    groups_ignore: true,
    always_online: true,
    read_messages: false,
    read_status: false,
    sync_full_history: true,
  });
  
  const [webhookConfig, setWebhookConfig] = useState({
    url: '',
    byEvents: false,
    base64: true,
    events: [] as string[],
  });
  
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Carregar empresas
  useEffect(() => {
    const loadCompanies = async () => {
      const { data, error } = await supabase
        .from('core_hub_companies')
        .select('id, trade_name, legal_name, code')
        .eq('status', 'active')
        .order('trade_name');
      
      if (!error && data) {
        setCompanies(data.map(c => ({
          id: c.id,
          name: c.trade_name || c.legal_name || 'Sem nome',
          code: c.code,
        })));
      }
    };
    loadCompanies();
  }, []);

  // Carregar grupos (scope sets)
  useEffect(() => {
    const loadGroups = async () => {
      const { data, error } = await supabase
        .from('core_hub_scope_sets')
        .select('id, name, code, description')
        .eq('is_active', true)
        .order('name');
      
      if (!error && data) {
        setGroups(data);
      }
    };
    loadGroups();
  }, []);

  // Carregar usuários (apenas admins para simplificar)
  useEffect(() => {
    const loadUsers = async () => {
      const { data, error } = await supabase
        .from('core_profiles')
        .select('user_id, first_name, last_name, email, role')
        .in('role', ['admin', 'superadmin', 'manager'])
        .eq('is_active', true)
        .order('first_name');
      
      if (!error && data) {
        setUsers(data.map(u => ({
          id: u.user_id,
          name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email,
          email: u.email,
          role: u.role,
        })));
      }
    };
    loadUsers();
  }, []);

  // Sincronizar configuração com dados da integração selecionada
  useEffect(() => {
    const integration = integrations?.find(i => i.id === selectedId);
    if (integration) {
      setConfig({
        instance_name: integration.instance_name || '',
        api_key: (integration as any).instance_key || '', // Instance Key (hash) retornada pela Evolution API
        api_url: integration.api_url || 'https://api.chatprospero.com.br',
        webhook_url: getWebhookUrl(), // Sempre usar a URL automática do Supabase
        auto_reply: integration.auto_reply || false,
        auto_reply_message: integration.auto_reply_message || 'Olá! Recebemos sua mensagem e retornaremos em breve.',
        business_hours_enabled: integration.business_hours_enabled || false,
        business_hours_start: integration.business_hours_start || '09:00',
        business_hours_end: integration.business_hours_end || '18:00',
        instance_scope: (integration as any).instance_scope || 'global',
        company_id: (integration as any).company_id || null,
        scope_set_id: (integration as any).scope_set_id || null,
        user_access_type: (integration as any).user_access_type || 'all',
        allowed_roles: (integration as any).allowed_roles || ['admin', 'superadmin'],
        allowed_users: (integration as any).allowed_users || [],
        is_connected: integration.is_connected || false,
      });
    }
  }, [selectedId, integrations]);

  // Carregar Settings e Webhooks do banco
  useEffect(() => {
    const loadSettingsAndWebhooks = async () => {
      if (!selectedId || selectedId === 'new') {
        return;
      }

      setIsLoadingSettings(true);
      try {
        // Buscar setup da instância para carregar instance_key (hash)
        const { data: setupData, error } = await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .select('step_create_data, step_settings_data, step_webhooks_data')
          .eq('instance_id', selectedId)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Erro ao carregar settings:', error);
          return;
        }

        // Carregar Settings
        if (setupData?.step_settings_data?.settings_applied) {
          const savedSettings = setupData.step_settings_data.settings_applied;
          setEvolutionSettings({
            reject_call: savedSettings.rejectCall ?? true,
            msg_call: savedSettings.msgCall || 'Desculpe, não atendemos chamadas por aqui.',
            groups_ignore: savedSettings.groupsIgnore ?? true,
            always_online: savedSettings.alwaysOnline ?? true,
            read_messages: savedSettings.readMessages ?? false,
            read_status: savedSettings.readStatus ?? false,
            sync_full_history: savedSettings.syncFullHistory ?? true,
          });
        } else if (setupData?.step_create_data?.ev_settings) {
          // Usar settings iniciais da Evolution API (com prefixo ev_)
          const savedSettings = setupData.step_create_data.ev_settings;
          setEvolutionSettings({
            reject_call: savedSettings.rejectCall ?? true,
            msg_call: savedSettings.msgCall || 'Desculpe, não atendemos chamadas por aqui.',
            groups_ignore: savedSettings.groupsIgnore ?? true,
            always_online: savedSettings.alwaysOnline ?? true,
            read_messages: savedSettings.readMessages ?? false,
            read_status: savedSettings.readStatus ?? false,
            sync_full_history: savedSettings.syncFullHistory ?? true,
          });
        }

        // Carregar Webhooks
        if (setupData?.step_webhooks_data?.webhook_config) {
          const savedWebhook = setupData.step_webhooks_data.webhook_config;
          setWebhookConfig({
            url: savedWebhook.url || '',
            byEvents: savedWebhook.byEvents ?? false,
            base64: savedWebhook.base64 ?? true,
            events: savedWebhook.events || ['MESSAGES_UPSERT'],
          });
        } else if (setupData?.step_create_data?.ev_webhook) {
          // Usar webhook inicial da Evolution API (com prefixo ev_)
          const savedWebhook = setupData.step_create_data.ev_webhook;
          setWebhookConfig({
            url: savedWebhook.webhookUrl || '',
            byEvents: savedWebhook.webhookByEvents ?? false,
            base64: savedWebhook.webhookBase64 ?? true,
            events: savedWebhook.events || ['MESSAGES_UPSERT'],
          });
        }

        // Carregar Instance Key (hash) do setup se disponível
        if (setupData?.step_create_data?.ev_hash) {
          setConfig(prev => ({
            ...prev,
            api_key: setupData.step_create_data.ev_hash, // Instance Key (hash) com prefixo ev_
          }));
        }
      } catch (error) {
        console.error('Erro ao carregar settings/webhooks:', error);
      } finally {
        setIsLoadingSettings(false);
      }
    };

    loadSettingsAndWebhooks();
  }, [selectedId]);

  // Função para atualizar configuração
  const updateConfig = (field: string, value: any) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  // Função para copiar URL do webhook
  const copyWebhookUrl = async () => {
    try {
      await navigator.clipboard.writeText(config.webhook_url);
      toast.success('URL do webhook copiada para a área de transferência!');
    } catch (error) {
      toast.error('Erro ao copiar URL do webhook');
    }
  };

  // Função para salvar configuração
  const handleSave = async () => {
    if (!config.api_key || !config.instance_name) {
      toast.error('Preencha Instance Key e Instance Name primeiro');
      return;
    }

    try {
      // Limpar URL da API (remover trailing slash se houver)
      const cleanApiUrl = config.api_url.replace(/\/$/, '');
      
      // Mapear api_key do config para instance_key no banco
      const configToSave = {
        ...config,
        instance_key: config.api_key, // O campo api_key no estado interno mapeia para instance_key no banco
        api_url: cleanApiUrl,
        webhook_url: config.webhook_url || getWebhookUrl(), // Usar URL padrão se não fornecida
      };
      
      // Remover api_key para evitar confusão (já mapeado para instance_key)
      delete (configToSave as any).api_key;
      
      const savedIntegration = await saveIntegration.mutateAsync(configToSave);
      
      // Se foi uma nova integração, atualizar a seleção para o ID real
      if (selectedId === 'new' && savedIntegration?.id) {
        setSelectedId(savedIntegration.id);
        console.log('✅ Nova integração criada com ID:', savedIntegration.id);
      }
      
      setConfig({ ...config, api_url: cleanApiUrl });
      toast.success(selectedId === 'new' ? 'Nova integração criada com sucesso!' : 'Configurações salvas com sucesso!');
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast.error('Erro ao salvar configurações');
    }
  };

  // Função para salvar Settings
  const handleSaveSettings = async () => {
    if (!selectedId || selectedId === 'new') {
      toast.error('Selecione uma instância primeiro');
      return;
    }

    setIsSavingSettings(true);
    try {
      // Buscar setup da instância
      const { data: setupData, error: fetchError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .select('id, n8n_webhook_url, step_create_data')
        .eq('instance_id', selectedId)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw new Error('Erro ao buscar configuração da instância');
      }

      if (!setupData) {
        toast.error('Setup da instância não encontrado');
        return;
      }

      // Converter para formato Evolution API
      const settingsToSave = {
        rejectCall: evolutionSettings.reject_call,
        msgCall: evolutionSettings.msg_call,
        groupsIgnore: evolutionSettings.groups_ignore,
        alwaysOnline: evolutionSettings.always_online,
        readMessages: evolutionSettings.read_messages,
        readStatus: evolutionSettings.read_status,
        syncFullHistory: evolutionSettings.sync_full_history,
      };

      // Salvar no banco (step_settings_data)
      const { error: updateError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({
          step_settings_data: {
            settings_applied: settingsToSave,
            applied_at: new Date().toISOString(),
          },
          step_settings_status: 'completed',
        })
        .eq('id', setupData.id);

      if (updateError) throw updateError;

      toast.success('Configurações salvas com sucesso!');
      
      // TODO: Chamar N8N para aplicar na Evolution API se necessário
    } catch (error: any) {
      console.error('Erro ao salvar settings:', error);
      toast.error(error.message || 'Erro ao salvar configurações');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Função para salvar Webhooks
  const handleSaveWebhooks = async () => {
    if (!selectedId || selectedId === 'new') {
      toast.error('Selecione uma instância primeiro');
      return;
    }

    if (webhookConfig.events.length === 0) {
      toast.error('Selecione pelo menos um evento');
      return;
    }

    setIsSavingSettings(true);
    try {
      // Buscar setup da instância
      const { data: setupData, error: fetchError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .select('id, n8n_webhook_url, step_create_data')
        .eq('instance_id', selectedId)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        throw new Error('Erro ao buscar configuração da instância');
      }

      if (!setupData) {
        toast.error('Setup da instância não encontrado');
        return;
      }

      // Salvar no banco (step_webhooks_data)
      const { error: updateError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({
          step_webhooks_data: {
            webhook_config: webhookConfig,
            applied_at: new Date().toISOString(),
          },
          step_webhooks_status: 'completed',
        })
        .eq('id', setupData.id);

      if (updateError) throw updateError;

      toast.success('Webhooks salvos com sucesso!');
      
      // TODO: Chamar N8N para aplicar na Evolution API se necessário
    } catch (error: any) {
      console.error('Erro ao salvar webhooks:', error);
      toast.error(error.message || 'Erro ao salvar webhooks');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleTestConnection = async () => {
    if (!config.api_key || !config.instance_name) {
      toast.error('Preencha Instance Key e Instance Name primeiro');
      return;
    }

    setConnectionStatus('testing');
    try {
      const result = await testConnection.mutateAsync(selectedId);

      if (result?.connected) {
        setConnectionStatus('connected');
        toast.success('Conexão testada com sucesso!');
        setConnectionLogs(prev => ({ ...prev, [selectedId]: { error: '', timestamp: new Date() } }));
      } else {
        setConnectionStatus('error');
        toast.error(`Erro na conexão: ${result?.message || 'Erro desconhecido'}`);
        setConnectionLogs(prev => ({ 
          ...prev, 
          [selectedId]: { 
            error: result?.message || 'Erro desconhecido', 
            timestamp: new Date() 
          } 
        }));
      }
    } catch (error) {
      setConnectionStatus('error');
      toast.error('Erro ao testar conexão');
      setConnectionLogs(prev => ({ 
        ...prev, 
        [selectedId]: { 
          error: 'Erro ao executar teste', 
          timestamp: new Date() 
        } 
      }));
    }
  };

  const handleConnect = async (integrationId: string) => {
    setIsConnecting(integrationId);
    try {
      const result = await testConnection.mutateAsync(integrationId);

      if (result?.connected) {
        toast.success('Conexão estabelecida com sucesso!');
        setConnectionLogs(prev => ({ ...prev, [integrationId]: { error: '', timestamp: new Date() } }));
        // Atualizar a lista de integrações
        window.location.reload(); // Solução temporária - ideal seria invalidar a query
      } else {
        toast.error(`Erro na conexão: ${result?.message || 'Erro desconhecido'}`);
        setConnectionLogs(prev => ({ 
          ...prev, 
          [integrationId]: { 
            error: result?.message || 'Erro desconhecido', 
            timestamp: new Date() 
          } 
        }));
      }
    } catch (error) {
      toast.error('Erro ao conectar');
      setConnectionLogs(prev => ({ 
        ...prev, 
        [integrationId]: { 
          error: 'Erro ao executar conexão', 
          timestamp: new Date() 
        } 
      }));
    } finally {
      setIsConnecting(null);
    }
  };

  const handleDisconnect = async (integrationId: string) => {
    try {
      // Aqui você implementaria a lógica para desconectar
      // Por enquanto, apenas mostra uma mensagem
      toast.info('Funcionalidade de desconexão será implementada em breve');
    } catch (error) {
      toast.error('Erro ao desconectar');
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 animate-spin" />
          <span>Carregando configurações...</span>
        </div>
      </div>
    );
  }

  const isConnected = config.is_connected || connectionStatus === 'connected';

  return (
    <div className="space-y-6">
      {/* Lista de Instâncias */}
      <Card className="border-border/50 dark:border-border/30 bg-card dark:bg-card/50 shadow-sm">
        <CardContent className="p-6">
          {integrations && integrations.length > 0 ? (
            <div className="space-y-4">
              {integrations.map((integration) => (
                <div key={integration.id}>
                  <div className="border border-border/60 dark:border-border/40 rounded-lg p-4 space-y-3 bg-background/50 dark:bg-background/30 hover:bg-accent/30 dark:hover:bg-accent/20 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-foreground dark:text-foreground">{integration.instance_name}</h3>
                        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">{integration.api_url}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge 
                          variant={integration.is_connected ? "default" : connectionLogs[integration.id] ? "destructive" : "secondary"}
                          className={
                            integration.is_connected 
                              ? "bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 text-white" 
                              : connectionLogs[integration.id] 
                                ? "bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white" 
                                : "bg-yellow-600 hover:bg-yellow-700 dark:bg-yellow-700 dark:hover:bg-yellow-600 text-white"
                          }
                        >
                          {integration.is_connected ? (
                            <>
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Conectado
                            </>
                          ) : connectionLogs[integration.id] ? (
                            <>
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Erro de Conexão
                            </>
                          ) : (
                            <>
                              <AlertCircle className="h-3 w-3 mr-1" />
                              Desconectado
                            </>
                          )}
                        </Badge>
                        
                        {connectionLogs[integration.id] && (
                          <p className="text-xs text-red-600 dark:text-red-400 max-w-48 text-right">
                            {connectionLogs[integration.id].error}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        size="sm"
                        onClick={() => setSelectedId(selectedId === integration.id ? '' : integration.id)}
                        variant={selectedId === integration.id ? "default" : "outline"}
                      >
                        <Settings className="h-4 w-4 mr-1" />
                        {selectedId === integration.id ? 'Fechar' : 'Configurar'}
                      </Button>
                      
                      {integration.is_connected ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleDisconnect(integration.id)}
                        >
                          <AlertCircle className="h-4 w-4 mr-1" />
                          Desconectar
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          disabled={isConnecting === integration.id || testConnection.isPending}
                        >
                          {isConnecting === integration.id ? (
                            <>
                              <Activity className="h-4 w-4 mr-1 animate-spin" />
                              Testando...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Conectar
                            </>
                          )}
                        </Button>
                      )}
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTestConnection()}
                        disabled={testConnection.isPending}
                      >
                        {testConnection.isPending ? (
                          <>
                            <Activity className="h-4 w-4 mr-1 animate-spin" />
                            Testando...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Testar Conexão
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground dark:text-muted-foreground/80">Nenhuma integração configurada ainda.</p>
              <Button 
                onClick={() => setIsNewIntegrationModalOpen(true)} 
                className="mt-4"
              >
                Adicionar Nova Integração
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Seção: Configuração da Instância */}
      {selectedId && selectedId !== 'new' && (
        <Card className="border-border/50 dark:border-border/30 bg-card dark:bg-card/50 shadow-sm">
          <CardHeader className="bg-gradient-to-r from-accent/30 to-accent/10 dark:from-accent/20 dark:to-accent/10 border-b border-border/40">
              <CardTitle className="flex items-center gap-2 text-foreground dark:text-foreground">
                <Settings className="h-5 w-5 text-primary dark:text-primary" />
                Configuração da Instância
              </CardTitle>
            </CardHeader>

          <CardContent className="p-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-5 mb-6 h-auto">
                <TabsTrigger value="basic" className="flex items-center gap-2 text-xs">
                  <Settings className="h-4 w-4" />
                  Básica
                </TabsTrigger>
                <TabsTrigger value="access" className="flex items-center gap-2 text-xs">
                  <Building2 className="h-4 w-4" />
                  Acesso
                </TabsTrigger>
                <TabsTrigger value="automation" className="flex items-center gap-2 text-xs">
                  <Activity className="h-4 w-4" />
                  Automação
                </TabsTrigger>
                <TabsTrigger value="settings" className="flex items-center gap-2 text-xs">
                  <Settings className="h-4 w-4" />
                  Settings
                </TabsTrigger>
                <TabsTrigger value="webhooks" className="flex items-center gap-2 text-xs">
                  <Webhook className="h-4 w-4" />
                  Webhooks
                </TabsTrigger>
              </TabsList>

              {/* Tab: Configuração Básica */}
              <TabsContent value="basic" className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold mb-4 text-foreground dark:text-foreground">
                      Informações de Conexão
                    </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                        <Label htmlFor="api_key" className="text-foreground dark:text-foreground font-medium">
                          Instance Key *
                        </Label>
                  <Input
                    id="api_key"
                    type="password"
                          placeholder="Instance Key (hash) da Evolution API"
                    value={config.api_key}
                    onChange={(e) => updateConfig('api_key', e.target.value)}
                          className="border-border/60 dark:border-border/50"
                  />
                        <p className="text-xs text-muted-foreground">
                          A Instance Key é retornada automaticamente pela Evolution API ao criar a instância. A API Key global está em Configurações.
                        </p>
                </div>
                
                <div className="space-y-2">
                        <Label htmlFor="instance_name" className="text-foreground dark:text-foreground font-medium">
                          Nome da Instância *
                        </Label>
                  <Input
                    id="instance_name"
                    placeholder="Nome da sua instância WhatsApp"
                    value={config.instance_name}
                    onChange={(e) => updateConfig('instance_name', e.target.value)}
                          className="border-border/60 dark:border-border/50"
                  />
                      </div>
                </div>
              </div>

              <div className="space-y-2">
                    <Label htmlFor="api_url" className="text-foreground dark:text-foreground font-medium">
                      URL da Evolution API
                    </Label>
                <Input
                  id="api_url"
                  placeholder="https://api.chatprospero.com.br"
                  value={config.api_url}
                  onChange={(e) => updateConfig('api_url', e.target.value)}
                      className="border-border/60 dark:border-border/50"
                />
              </div>

              <div className="space-y-2">
                    <Label htmlFor="webhook_url" className="text-foreground dark:text-foreground font-medium">
                      Webhook URL (Automático)
                    </Label>
                <div className="flex gap-2">
                  <Input
                    id="webhook_url"
                    value={config.webhook_url}
                    readOnly
                        className="bg-muted/50 dark:bg-muted/30 cursor-default"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={copyWebhookUrl}
                    className="flex items-center gap-1"
                  >
                    <Copy className="h-4 w-4" />
                    Copiar
                  </Button>
                </div>
                    <p className="text-xs text-muted-foreground">
                  💡 Esta URL é gerada automaticamente baseada na configuração do Supabase
                </p>
                  </div>
              </div>

                {/* Status da Conexão */}
                {connectionStatus !== 'idle' && (
                  <Alert className={
                    connectionStatus === 'connected' 
                      ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800/50' 
                      : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/50'
                  }>
                    {connectionStatus === 'connected' ? (
                      <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-500" />
                    )}
                    <AlertDescription className={
                      connectionStatus === 'connected' 
                        ? 'text-green-800 dark:text-green-300' 
                        : 'text-red-800 dark:text-red-300'
                    }>
                      {connectionStatus === 'connected' 
                        ? 'Conexão estabelecida com sucesso!' 
                        : 'Erro na conexão. Verifique as configurações.'}
                    </AlertDescription>
                  </Alert>
                )}

                {connectionLogs[selectedId] && connectionLogs[selectedId].error && (
                  <Alert className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/50">
                    <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    <AlertDescription className="text-blue-800 dark:text-blue-300">
                      <strong>Último erro:</strong> {connectionLogs[selectedId].error}
                      <br />
                      <span className="text-xs">
                        Ocorreu em: {connectionLogs[selectedId].timestamp.toLocaleString()}
                      </span>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex gap-3 pt-4 border-t">
                  <Button 
                    onClick={handleSave}
                    disabled={saveIntegration.isPending || !config.api_key || !config.instance_name}
                  >
                    {saveIntegration.isPending ? 'Salvando...' : 'Salvar Configurações'}
                  </Button>

                  <Button 
                    onClick={handleTestConnection}
                    variant="outline"
                    disabled={testConnection.isPending || !config.api_key || !config.instance_name}
                  >
                    {testConnection.isPending ? (
                      <>
                        <Activity className="h-4 w-4 mr-2 animate-spin" />
                        Testando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Testar Conexão
                      </>
                    )}
                  </Button>

                  <Button 
                    onClick={() => {
                      if (confirm('Tem certeza que deseja excluir esta integração?')) {
                        deleteIntegration.mutate(selectedId);
                        setSelectedId('');
                      }
                    }}
                    variant="destructive"
                    disabled={deleteIntegration.isPending}
                  >
                    {deleteIntegration.isPending ? (
                      <>
                        <Activity className="h-4 w-4 mr-2 animate-spin" />
                        Excluindo...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4 mr-2" />
                        Excluir
                      </>
                    )}
                  </Button>
                </div>
              </TabsContent>

              {/* Tab: Controle de Acesso */}
              <TabsContent value="access" className="space-y-6">
              <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground dark:text-foreground">
                    Controle de Acesso
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Building2 className="h-4 w-4" />
                          Escopo da Instância
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <Select
                          value={config.instance_scope}
                          onValueChange={(value) => updateConfig('instance_scope', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o escopo" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="global">Global (Todas as empresas)</SelectItem>
                            <SelectItem value="company">Empresa Específica</SelectItem>
                            <SelectItem value="group">Grupo de Empresas</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Define quais empresas podem usar esta instância
                        </p>

                        {config.instance_scope === 'company' && (
                          <div className="space-y-2 mt-4 pt-4 border-t">
                            <Label>Selecionar Empresa *</Label>
                            <Select
                              value={config.company_id || ''}
                              onValueChange={(value) => updateConfig('company_id', value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione a empresa" />
                              </SelectTrigger>
                              <SelectContent>
                                {companies.map(company => (
                                  <SelectItem key={company.id} value={company.id}>
                                    {company.name} {company.code && `(${company.code})`}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        {config.instance_scope === 'group' && (
                          <div className="space-y-2 mt-4 pt-4 border-t">
                            <Label>Selecionar Grupo *</Label>
                            <Select
                              value={config.scope_set_id || ''}
                              onValueChange={(value) => updateConfig('scope_set_id', value)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione o grupo" />
                              </SelectTrigger>
                              <SelectContent>
                                {groups.map(group => (
                                  <SelectItem key={group.id} value={group.id}>
                                    {group.name} {group.code && `(${group.code})`}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {groups.length === 0 && (
                              <p className="text-xs text-amber-600 mt-1">
                                Nenhum grupo encontrado. Crie grupos em Configurações.
                              </p>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          Acesso de Usuários
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <Select
                          value={config.user_access_type}
                          onValueChange={(value) => updateConfig('user_access_type', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o acesso" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Todos os Usuários</SelectItem>
                            <SelectItem value="role">Apenas Admins</SelectItem>
                            <SelectItem value="specific">Usuários Específicos</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          {config.user_access_type === 'all' && 'Qualquer usuário poderá usar'}
                          {config.user_access_type === 'role' && 'Apenas Admin e Superadmin'}
                          {config.user_access_type === 'specific' && 'Apenas usuários selecionados'}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {config.user_access_type === 'specific' && (
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm">
                          Selecionar Usuários ({config.allowed_users.length} selecionados)
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="border rounded-md p-3 max-h-64 overflow-y-auto space-y-2">
                          {users.map(user => (
                            <div key={user.id} className="flex items-center space-x-2 py-1">
                              <Checkbox
                                id={`user_${user.id}`}
                                checked={config.allowed_users.includes(user.id)}
                                onCheckedChange={(checked) => {
                                  const newUsers = checked
                                    ? [...config.allowed_users, user.id]
                                    : config.allowed_users.filter(id => id !== user.id);
                                  updateConfig('allowed_users', newUsers);
                                }}
                              />
                              <Label htmlFor={`user_${user.id}`} className="text-sm cursor-pointer flex-1">
                                {user.name}
                                <span className="text-xs text-muted-foreground ml-2">({user.email})</span>
                                <Badge variant="outline" className="ml-2 text-xs">{user.role}</Badge>
                              </Label>
                            </div>
                          ))}
                          {users.length === 0 && (
                            <p className="text-xs text-muted-foreground text-center py-2">
                              Nenhum usuário disponível
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              {/* Tab: Automações */}
              <TabsContent value="automation" className="space-y-6">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground dark:text-foreground">
                    Automações
                  </h3>

                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <MessageCircle className="h-4 w-4" />
                          Resposta Automática
                        </CardTitle>
                  <Switch
                    id="auto_reply"
                    checked={config.auto_reply}
                    onCheckedChange={(checked) => updateConfig('auto_reply', checked)}
                  />
                </div>
                    </CardHeader>
                {config.auto_reply && (
                      <CardContent className="space-y-2">
                        <Label htmlFor="auto_reply_message">Mensagem de Resposta Automática</Label>
                    <Input
                      id="auto_reply_message"
                      placeholder="Mensagem automática para novas conversas"
                      value={config.auto_reply_message}
                      onChange={(e) => updateConfig('auto_reply_message', e.target.value)}
                        />
                      </CardContent>
                    )}
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <Activity className="h-4 w-4" />
                          Horário Comercial
                        </CardTitle>
                  <Switch
                    id="business_hours"
                    checked={config.business_hours_enabled}
                    onCheckedChange={(checked) => updateConfig('business_hours_enabled', checked)}
                  />
                </div>
                    </CardHeader>
                {config.business_hours_enabled && (
                      <CardContent>
                        <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                            <Label htmlFor="business_hours_start">Horário de Início</Label>
                      <Input
                        id="business_hours_start"
                        type="time"
                        value={config.business_hours_start}
                        onChange={(e) => updateConfig('business_hours_start', e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                            <Label htmlFor="business_hours_end">Horário de Fim</Label>
                      <Input
                        id="business_hours_end"
                        type="time"
                        value={config.business_hours_end}
                        onChange={(e) => updateConfig('business_hours_end', e.target.value)}
                      />
                    </div>
                  </div>
                      </CardContent>
                )}
                  </Card>
              </div>
              </TabsContent>

              {/* Tab: Settings (Evolution) */}
              <TabsContent value="settings" className="space-y-4">
                      <Card>
                        <CardContent className="pt-6 space-y-4">
                          {isLoadingSettings ? (
                            <div className="text-center py-4">Carregando configurações...</div>
                          ) : (
                            <>
                              <div className="space-y-4">
                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id="reject_call"
                                    checked={evolutionSettings.reject_call}
                                    onCheckedChange={(checked) =>
                                      setEvolutionSettings(prev => ({ ...prev, reject_call: checked as boolean }))
                                    }
                                  />
                                  <Label htmlFor="reject_call">Rejeitar chamadas</Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id="groups_ignore"
                                    checked={evolutionSettings.groups_ignore}
                                    onCheckedChange={(checked) =>
                                      setEvolutionSettings(prev => ({ ...prev, groups_ignore: checked as boolean }))
                                    }
                                  />
                                  <Label htmlFor="groups_ignore">Ignorar grupos</Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id="always_online"
                                    checked={evolutionSettings.always_online}
                                    onCheckedChange={(checked) =>
                                      setEvolutionSettings(prev => ({ ...prev, always_online: checked as boolean }))
                                    }
                                  />
                                  <Label htmlFor="always_online">Sempre online</Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id="read_messages"
                                    checked={evolutionSettings.read_messages}
                                    onCheckedChange={(checked) =>
                                      setEvolutionSettings(prev => ({ ...prev, read_messages: checked as boolean }))
                                    }
                                  />
                                  <Label htmlFor="read_messages">Ler mensagens automaticamente</Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id="read_status"
                                    checked={evolutionSettings.read_status}
                                    onCheckedChange={(checked) =>
                                      setEvolutionSettings(prev => ({ ...prev, read_status: checked as boolean }))
                                    }
                                  />
                                  <Label htmlFor="read_status">Ler status automaticamente</Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id="sync_full_history"
                                    checked={evolutionSettings.sync_full_history}
                                    onCheckedChange={(checked) =>
                                      setEvolutionSettings(prev => ({ ...prev, sync_full_history: checked as boolean }))
                                    }
                                  />
                                  <Label htmlFor="sync_full_history">Sincronizar histórico completo</Label>
                                </div>

                                <div className="space-y-2">
                                  <Label htmlFor="msg_call">Mensagem de Chamada</Label>
                                  <Input
                                    id="msg_call"
                                    value={evolutionSettings.msg_call}
                                    onChange={(e) => setEvolutionSettings(prev => ({ ...prev, msg_call: e.target.value }))}
                                    placeholder="Mensagem quando uma chamada for rejeitada"
                                  />
                                </div>
                              </div>

                <Button 
                                onClick={handleSaveSettings}
                                disabled={isSavingSettings}
                                className="w-full mt-4"
                >
                                {isSavingSettings ? 'Salvando...' : 'Salvar Configurações'}
                </Button>
                            </>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

              {/* Tab: Webhooks */}
              <TabsContent value="webhooks" className="space-y-4">
                      <Card>
                        <CardContent className="pt-6 space-y-4">
                          {isLoadingSettings ? (
                            <div className="text-center py-4">Carregando webhooks...</div>
                          ) : (
                            <>
                              <div className="space-y-4">
                                <div>
                                  <Label htmlFor="webhook_url">URL do Webhook (Opcional)</Label>
                                  <Input
                                    id="webhook_url"
                                    value={webhookConfig.url}
                                    onChange={(e) => setWebhookConfig(prev => ({ ...prev, url: e.target.value }))}
                                    placeholder="Deixe vazio se não usar webhook"
                                  />
                                  <p className="text-xs text-muted-foreground mt-1">
                                    URL onde o Evolution enviará os eventos
                                  </p>
                                </div>

                                <div className="flex items-center space-x-2">
                                  <Checkbox
                                    id="base64"
                                    checked={webhookConfig.base64}
                                    onCheckedChange={(checked) => 
                                      setWebhookConfig(prev => ({ ...prev, base64: checked as boolean }))
                                    }
                                  />
                                  <Label htmlFor="base64">Converter mídias para Base64</Label>
                                </div>

                                <div className="space-y-3">
                                  <div className="flex items-center justify-between">
                                    <Label className="text-sm font-medium">
                                      Eventos * ({webhookConfig.events.length} selecionados)
                                    </Label>
                                    <div className="flex gap-2">
                <Button 
                                        type="button"
                  variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setWebhookConfig(prev => ({
                                            ...prev,
                                            events: RECOMMENDED_EVENTS,
                                          }));
                                        }}
                >
                                        Recomendados
                </Button>
                <Button 
                                        type="button"
                                        variant="outline"
                                        size="sm"
                  onClick={() => {
                                          setWebhookConfig(prev => ({
                                            ...prev,
                                            events: AVAILABLE_EVENTS,
                                          }));
                                        }}
                                      >
                                        Todos
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setWebhookConfig(prev => ({
                                            ...prev,
                                            events: [],
                                          }));
                                        }}
                                      >
                                        Limpar
                </Button>
              </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2 p-3 border rounded-md">
                                    {AVAILABLE_EVENTS.map(event => {
                                      const isSelected = webhookConfig.events.includes(event);
                                      const isRecommended = RECOMMENDED_EVENTS.includes(event);
                                      
                                      return (
                                        <div
                                          key={event}
                                          className={`flex items-center space-x-2 p-2 rounded ${
                                            isRecommended ? 'bg-blue-50 dark:bg-blue-950/20' : ''
                                          }`}
                                        >
                                          <Checkbox
                                            id={`event_${event}`}
                                            checked={isSelected}
                                            onCheckedChange={(checked) => {
                                              if (checked) {
                                                setWebhookConfig(prev => ({
                                                  ...prev,
                                                  events: [...prev.events, event],
                                                }));
                                              } else {
                                                setWebhookConfig(prev => ({
                                                  ...prev,
                                                  events: prev.events.filter(e => e !== event),
                                                }));
                                              }
                                            }}
                                          />
                                          <Label
                                            htmlFor={`event_${event}`}
                                            className="text-xs cursor-pointer flex-1"
                                          >
                                            {event}
                                            {isRecommended && (
                                              <span className="ml-1 text-blue-600 dark:text-blue-400">★</span>
                                            )}
                                          </Label>
                  </div>
                                      );
                                    })}
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    ★ = MESSAGES_UPSERT (recomendado)
                  </p>
                </div>
                              </div>

                              <Button
                                onClick={handleSaveWebhooks}
                                disabled={isSavingSettings || webhookConfig.events.length === 0}
                                className="w-full mt-4"
                              >
                                {isSavingSettings ? 'Salvando...' : 'Salvar Webhooks'}
                              </Button>
                            </>
              )}
            </CardContent>
                      </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Modal para Nova Integração */}
      <Dialog open={isNewIntegrationModalOpen} onOpenChange={setIsNewIntegrationModalOpen}>
        <DialogContent className="max-w-2xl bg-card dark:bg-card border-border/50 dark:border-border/30">
          <DialogHeader>
            <DialogTitle className="text-foreground dark:text-foreground">➕ Nova Integração Evolution API</DialogTitle>
            <DialogDescription className="text-muted-foreground dark:text-muted-foreground/80">
              Preencha os dados para criar uma nova integração Evolution API
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="modal-api-key" className="text-foreground dark:text-foreground font-medium">API Key *</Label>
                <Input
                  id="modal-api-key"
                  type="password"
                  placeholder="Sua API Key da Evolution API"
                  value={config.api_key}
                  onChange={(e) => updateConfig('api_key', e.target.value)}
                  className="border-border/60 dark:border-border/50 bg-background dark:bg-background/50 text-foreground dark:text-foreground placeholder:text-muted-foreground/50 focus:ring-primary dark:focus:ring-primary"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="modal-instance-name" className="text-foreground dark:text-foreground font-medium">Nome da Instância *</Label>
                <Input
                  id="modal-instance-name"
                  placeholder="Nome da sua instância WhatsApp"
                  value={config.instance_name}
                  onChange={(e) => updateConfig('instance_name', e.target.value)}
                  className="border-border/60 dark:border-border/50 bg-background dark:bg-background/50 text-foreground dark:text-foreground placeholder:text-muted-foreground/50 focus:ring-primary dark:focus:ring-primary"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="modal-api-url" className="text-foreground dark:text-foreground font-medium">URL da Evolution API</Label>
              <Input
                id="modal-api-url"
                placeholder="https://api.chatprospero.com.br"
                value={config.api_url}
                onChange={(e) => updateConfig('api_url', e.target.value)}
                className="border-border/60 dark:border-border/50 bg-background dark:bg-background/50 text-foreground dark:text-foreground placeholder:text-muted-foreground/50 focus:ring-primary dark:focus:ring-primary"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="modal-webhook-url" className="text-foreground dark:text-foreground font-medium">Webhook URL (Automático)</Label>
              <div className="flex gap-2">
                <Input
                  id="modal-webhook-url"
                  value={config.webhook_url}
                  readOnly
                  className="bg-muted/50 dark:bg-muted/30 cursor-default border-border/40 dark:border-border/30 text-muted-foreground dark:text-muted-foreground/80"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={copyWebhookUrl}
                >
                  <Copy className="h-4 w-4" />
                  Copiar
                </Button>
              </div>
              <p className="text-xs text-blue-600 dark:text-blue-400">
                💡 Esta URL é gerada automaticamente baseada na configuração do Supabase
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsNewIntegrationModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button 
              onClick={() => {
                handleSave();
                setIsNewIntegrationModalOpen(false);
              }}
              disabled={saveIntegration.isPending || !config.api_key || !config.instance_name}
            >
              {saveIntegration.isPending ? 'Criando...' : 'Criar Nova Integração'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
