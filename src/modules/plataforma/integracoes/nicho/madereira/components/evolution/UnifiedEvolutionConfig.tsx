import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Switch } from "@/core/ui/library/switch";
import { Input } from "@/core/ui/library/input";
import { Button } from "@/core/ui/library/button";
import { Label } from "@/core/ui/library/label";
import { Progress } from "@/core/ui/library/progress";
import { Badge } from "@/core/ui/library/badge";
import { Separator } from "@/core/ui/library/separator";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { 
  Settings, 
  TestTube, 
  Save, 
  Download, 
  Upload, 
  Eye, 
  EyeOff, 
  AlertTriangle, 
  Info,
  Server,
  Webhook,
  Key,
  BarChart3,
  Zap
} from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from '@/integrations/supabase/client';
// import { findChats, findMessages, findContacts, extractContacts } from '@/modules/plataforma/atendimento/_base/whatsapp-live/services/bootstrap'; // Módulo isolado
// import { EvolutionN8nSetup, N8nWebhookConfig } from '@/modules/plataforma/atendimento/_base/components/evolution-setup'; // Módulo isolado
import { LastMessageService } from '../../services/LastMessageService';

// Componentes stub para N8N (módulo isolado)
const N8nWebhookConfig: React.FC = () => {
  return (
    <div className="p-4 text-center text-muted-foreground">
      <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
      <p className="text-sm">Configuração de Webhook N8N não disponível no momento.</p>
      <p className="text-xs mt-1">Este módulo foi isolado e será implementado em versão futura.</p>
    </div>
  );
};

const EvolutionN8nSetup: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5" />
          Setup Evolution via N8N
        </CardTitle>
        <CardDescription>
          Configuração de automação via N8N
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="p-4 text-center text-muted-foreground">
          <AlertTriangle className="h-8 w-8 mx-auto mb-2 text-yellow-500" />
          <p className="text-sm">Setup Evolution via N8N não disponível no momento.</p>
          <p className="text-xs mt-1">Este módulo foi isolado e será implementado em versão futura.</p>
        </div>
      </CardContent>
    </Card>
  );
};
import { 
  evolutionAPIService, 
  type WebhookConfig as APIWebhookConfig, 
  type EvolutionSettings as APIEvolutionSettings
} from '@/integrations/evolution/services/evolutionAPI';

// Interfaces
interface EvolutionConfig {
  api_url: string;
  api_key: string;
  enabled: boolean;
}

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
  is_connected?: boolean;
}

// Lista de eventos dispon�veis com descri��es
const availableEvents = [
  { name: 'APPLICATION_STARTUP', description: 'Quando a aplica��o inicia' },
  { name: 'CALL', description: 'Chamadas de voz/v�deo recebidas' },
  { name: 'CHATS_DELETE', description: 'Quando conversas s�o deletadas' },
  { name: 'CHATS_SET', description: 'Quando conversas s�o definidas' },
  { name: 'CHATS_UPDATE', description: 'Quando conversas s�o atualizadas' },
  { name: 'CHATS_UPSERT', description: 'Quando conversas s�o inseridas/atualizadas' },
  { name: 'CONNECTION_UPDATE', description: 'Mudan�as no status da conex�o' },
  { name: 'CONTACTS_SET', description: 'Quando contatos s�o definidos' },
  { name: 'CONTACTS_UPDATE', description: 'Quando contatos s�o atualizados' },
  { name: 'CONTACTS_UPSERT', description: 'Quando contatos s�o inseridos/atualizados' },
  { name: 'GROUP_PARTICIPANTS_UPDATE', description: 'Mudan�as em participantes de grupos' },
  { name: 'GROUP_UPDATE', description: 'Atualiza��es em grupos' },
  { name: 'GROUPS_UPSERT', description: 'Quando grupos s�o inseridos/atualizados' },
  { name: 'LABELS_ASSOCIATION', description: 'Associa��es de etiquetas' },
  { name: 'LABELS_EDIT', description: 'Edi��o de etiquetas' },
  { name: 'MESSAGES_DELETE', description: 'Quando mensagens s�o deletadas' },
  { name: 'MESSAGES_SET', description: 'Quando mensagens s�o definidas' },
  { name: 'MESSAGES_UPDATE', description: 'Quando mensagens s�o atualizadas' },
  { name: 'MESSAGES_UPSERT', description: 'Quando mensagens s�o inseridas/atualizadas' },
  { name: 'PRESENCE_UPDATE', description: 'Mudan�as de presen�a (online/offline)' },
  { name: 'QRCODE_UPDATED', description: 'Quando o QR Code � atualizado' },
  { name: 'REMOVE_INSTANCE', description: 'Quando uma inst�ncia � removida' },
  { name: 'SEND_MESSAGE', description: 'Quando uma mensagem � enviada' },
  { name: 'TYPEBOT_CHANGE_STATUS', description: 'Mudan�as no status do Typebot' },
  { name: 'TYPEBOT_START', description: 'Quando o Typebot inicia' },
  { name: 'WEBSOCKET_INSTANCE', description: 'Eventos do WebSocket da inst�ncia' }
];

export function UnifiedEvolutionConfig() {
  const { toast } = useToast();
  
  // Estados globais
  const [activeTab, setActiveTab] = useState('credentials');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  // Estados para credenciais
  const [config, setConfig] = useState<EvolutionConfig>({
    api_url: '',
    api_key: '',
    enabled: false
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [hasConfigChanges, setHasConfigChanges] = useState(false);

  // Estados para configura��es das inst�ncias
  const [integrations, setIntegrations] = useState<WhatsAppIntegration[]>([]);
  const [selectedIntegration, setSelectedIntegration] = useState<string>('');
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

  // Carregar dados iniciais
  useEffect(() => {
    loadConfig();
    loadIntegrations();
  }, []);

  // Carregar configura��es quando trocar de integra��o
  useEffect(() => {
    if (selectedIntegration) {
      loadFromDatabase();
    }
  }, [selectedIntegration]);

  // Validar vari�veis de ambiente
  useEffect(() => {
    const evolutionApiUrl = import.meta.env.VITE_EVOLUTION_API_URL;
    const evolutionApiKey = import.meta.env.VITE_EVOLUTION_API_KEY;

    if (!evolutionApiUrl || !evolutionApiKey) {
      toast({
        title: "Configura��o Incompleta",
        description: "Configure as credenciais da Evolution API na aba 'Credenciais'",
        variant: "destructive",
      });
    }
  }, [toast]);

  // ===== FUN��ES PARA CREDENCIAIS =====
  const loadConfig = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('core_settings')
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
        const envUrl = import.meta.env.VITE_EVOLUTION_API_URL || '';
        const envKey = import.meta.env.VITE_EVOLUTION_API_KEY || '';
        
        setConfig({
          api_url: envUrl,
          api_key: envKey,
          enabled: !!(envUrl && envKey)
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configura��es:', error);
      toast({
        title: "Erro",
        description: "N�o foi poss�vel carregar as configura��es",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    try {
      setLoading(true);

      if (!config.api_url.trim()) {
        toast({
          title: "Erro de Valida��o",
          description: "URL da API � obrigat�ria",
          variant: "destructive",
        });
        return;
      }

      if (!config.api_key.trim()) {
        toast({
          title: "Erro de Valida��o", 
          description: "Chave da API � obrigat�ria",
          variant: "destructive",
        });
        return;
      }

      try {
        new URL(config.api_url);
      } catch {
        toast({
          title: "Erro de Valida��o",
          description: "URL da API deve ter formato v�lido (ex: https://api.exemplo.com)",
          variant: "destructive",
        });
        return;
      }

      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        throw new Error('Usu�rio n�o autenticado');
      }

      const { error } = await supabase
        .from('core_settings')
        .upsert({
          key: 'evolution_api_config',
          value: {
            api_url: config.api_url.trim(),
            api_key: config.api_key.trim(),
            enabled: config.enabled
          },
          description: 'Configura��es da Evolution API',
          category: 'integrations',
          user_id: userData.user.id,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'key'
        });

      if (error) throw error;

      setHasConfigChanges(false);
      toast({
        title: "Sucesso",
        description: "Configura��es da Evolution API salvas com sucesso",
      });

    } catch (error) {
      console.error('Erro ao salvar configura��es:', error);
      toast({
        title: "Erro",
        description: "N�o foi poss�vel salvar as configura��es",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async () => {
    try {
      setTesting(true);

      if (!config.api_url.trim() || !config.api_key.trim()) {
        toast({
          title: "Configura��o Incompleta",
          description: "Preencha URL e Chave da API antes de testar",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch(`${config.api_url.replace(/\/$/, '')}/instance/fetchInstances`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'apikey': config.api_key.trim()
        }
      });

      if (response.ok) {
        toast({
          title: "Conex�o Bem-sucedida",
          description: "A conex�o com a Evolution API est� funcionando corretamente",
        });
      } else {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

    } catch (error) {
      console.error('Erro no teste de conex�o:', error);
      toast({
        title: "Falha na Conex�o",
        description: `Erro: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  // ===== FUN��ES PARA INST�NCIAS =====
  const loadIntegrations = async () => {
    try {
      setLoading(true);
      console.log('?? Carregando integra��es WhatsApp...');
      
      const { data, error } = await (supabase as any)
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('id, instance_name, api_key, is_active, api_url')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('? Erro na query Supabase:', error);
        throw error;
      }

      console.log('?? Dados recebidos do Supabase:', data);
      console.log(`?? Total de integra��es encontradas: ${data?.length || 0}`);
      
      // Log detalhado dos campos dispon�veis
      if (data && data.length > 0) {
        data.forEach((integration, index) => {
          console.log(`Integration ${index + 1}:`, {
            id: integration.id,
            instance_name: integration.instance_name,
            is_active: integration.is_active,
            api_url: integration.api_url,
            api_key: integration.api_key ? 'Presente' : 'Ausente'
          });
        });
      }

      // Mapear para o formato esperado pelo componente
      const mappedIntegrations = (data || []).map(integration => ({
        ...integration,
        connection_status: 'unknown', // Status padr�o at� descobrirmos o campo correto
        is_connected: false // Padr�o falso at� descobrirmos o campo correto
      }));

      setIntegrations(mappedIntegrations);
      
      if (!data || data.length === 0) {
        toast({
          title: "Nenhuma Integra��o Encontrada",
          description: "N�o h� integra��es WhatsApp ativas cadastradas no sistema",
          variant: "default",
        });
      }
    } catch (error) {
      console.error('? Erro ao carregar integra��es:', error);
      toast({
        title: "Erro",
        description: `N�o foi poss�vel carregar as integra��es WhatsApp: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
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
      console.log('?? Iniciando sincroniza��o da API Evolution...');

      const result = await evolutionAPIService.syncConfigurationFromAPI(integration.instance_name);
      console.log('?? Resultado da sincroniza��o:', result);

      if (result.evolution_settings) {
        console.log('?? Aplicando configura��es:', result.evolution_settings);
        setSettings(result.evolution_settings);
      }

      if (result.webhook_config) {
        console.log('?? Aplicando webhook config:', result.webhook_config);
        setWebhookConfig({
          url: result.webhook_config.url,
          enabled: result.webhook_config.enabled,
          events: result.webhook_config.events,
          headers: {}
        });
      }

      await saveToDatabase();

      toast({
        title: "Sucesso",
        description: "Configura��es sincronizadas com sucesso da API",
      });
    } catch (error) {
      console.error('? Erro na sincroniza��o:', error);
      toast({
        title: "Erro na Sincroniza��o",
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
      console.log('?? [UnifiedEvolutionConfig] Iniciando envio de configura��es...');
      console.log('?? [UnifiedEvolutionConfig] Inst�ncia:', integration.instance_name);
      console.log('?? [UnifiedEvolutionConfig] Settings:', JSON.stringify(settings, null, 2));
      console.log('?? [UnifiedEvolutionConfig] Webhook original:', JSON.stringify(webhookConfig, null, 2));

      // Validar dados antes de enviar
      if (!integration.instance_name) {
        throw new Error('Nome da inst�ncia n�o encontrado');
      }

      if (!settings || typeof settings !== 'object') {
        throw new Error('Configura��es de settings inv�lidas');
      }

      if (!webhookConfig || typeof webhookConfig !== 'object') {
        throw new Error('Configura��es de webhook inv�lidas');
      }

      const webhookConfigToSend = {
        enabled: Boolean(webhookConfig.enabled),
        url: webhookConfig.url?.trim() || '',
        webhookByEvents: true,
        webhookBase64: false,
        events: Array.isArray(webhookConfig.events) ? webhookConfig.events : []
      };

      console.log('?? [UnifiedEvolutionConfig] Webhook processado:', JSON.stringify(webhookConfigToSend, null, 2));

      console.log('?? [UnifiedEvolutionConfig] Chamando evolutionAPIService.applyFullConfiguration...');
      const result = await evolutionAPIService.applyFullConfiguration(
        integration.instance_name,
        settings,
        webhookConfigToSend
      );

      console.log('?? [UnifiedEvolutionConfig] Resultado recebido:', JSON.stringify(result, null, 2));

      if (result.success) {
        console.log('? [UnifiedEvolutionConfig] Configura��es aplicadas com sucesso');
        
        // Salvar no banco de dados
        await saveToDatabase();
        
        toast({
          title: "Sucesso",
          description: "Configura��es aplicadas com sucesso na API e salvas no banco",
        });
        
        // Log adicional se houve warnings
        if (result.warnings && result.warnings.length > 0) {
          console.warn('?? [UnifiedEvolutionConfig] Aplicado com warnings:', result.warnings);
          toast({
            title: "Configurado com Avisos",
            description: `${result.warnings.join(', ')}`,
          });
        }
      } else {
        const errorMsg = result.message || 'Erro desconhecido ao aplicar configura��es';
        console.error('? [UnifiedEvolutionConfig] Falha ao aplicar configura��es:', result);
        throw new Error(errorMsg);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      console.error('? [UnifiedEvolutionConfig] Erro cr�tico:', {
        error,
        errorMessage,
        instanceName: integration.instance_name,
        settingsValid: !!settings,
        webhookValid: !!webhookConfig
      });
      
      toast({
        title: "Erro",
        description: `Erro ao aplicar configura��es: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
      console.log('?? [UnifiedEvolutionConfig] Processo finalizado');
    }
  };

  const saveToDatabase = async () => {
    if (!selectedIntegration) return;

    try {
      const integration = integrations.find(i => i.id === selectedIntegration);
      if (!integration) throw new Error('Integra��o n�o encontrada');

      const { error } = await (supabase as any)
        .from('mod_comercial_atendimento_whatsapp_instances')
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
      const { data, error } = await (supabase as any)
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('*')
        .eq('id', selectedIntegration)
        .single();

      if (error) throw error;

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
        description: "Erro ao carregar configura��es salvas",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // ===== HANDLERS =====
  const handleConfigChange = (field: keyof EvolutionConfig, value: string | boolean) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }));
    setHasConfigChanges(true);
  };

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

  // Fun��o para criar uma integra��o de teste
  const createTestIntegration = async () => {
    try {
      setSaving(true);
      
      const testIntegration = {
        instance_name: `test-instance-${Date.now()}`,
        api_url: config.api_url || 'https://evolution-api.example.com',
        api_key: 'test-api-key',
        webhook_url: '',
        user_id: null // Pode ser null inicialmente
      };

      const { data, error } = await (supabase as any)
        .from('mod_comercial_atendimento_whatsapp_instances')
        .insert([testIntegration])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Integra��o de Teste Criada",
        description: "Uma integra��o de teste foi criada com sucesso",
      });

      // Recarregar a lista
      await loadIntegrations();
      
      // Selecionar a nova integra��o
      if (data) {
        setSelectedIntegration(data.id);
      }

    } catch (error) {
      console.error('Erro ao criar integra��o de teste:', error);
      toast({
        title: "Erro",
        description: `N�o foi poss�vel criar a integra��o de teste: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const [instanceToSync, setInstanceToSync] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [ignoreGroups, setIgnoreGroups] = useState(false);
  const [fetchAllConversations, setFetchAllConversations] = useState(false);
  const [maxPages, setMaxPages] = useState(10);
  const [maxMessagesPerPage, setMaxMessagesPerPage] = useState(50);
  const [fetchAllPages, setFetchAllPages] = useState(false);
  const [checkingLastMessages, setCheckingLastMessages] = useState(false);
  const [lastMessageProgress, setLastMessageProgress] = useState<{
    current: number;
    total: number;
    stage: string;
    currentContact?: string;
  } | null>(null);
  const [contactStats, setContactStats] = useState<{
    total: number;
    individuals: number;
    groups: number;
    undefined: number;
  } | null>(null);
  const [selectedFilters, setSelectedFilters] = useState({
    includeIndividuals: true,
    includeGroups: false,
    includeUndefined: false
  });
  const [showFilterOptions, setShowFilterOptions] = useState(false);
  const [testLimit, setTestLimit] = useState<number | null>(null);
  const [useTestLimit, setUseTestLimit] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ 
    stage: string; 
    processed: number; 
    total: number; 
    inserted: number; 
    updated: number; 
    upserted: number; 
    contacts: number;
    currentPhase: 'searching' | 'filtering' | 'syncing' | 'completed' | 'error';
    phaseDetails?: {
      messagesProcessed?: number;
      pagesProcessed?: number;
      contactsExtracted?: number;
      groupsFiltered?: number;
      chunksProcessed?: number;
      totalChunks?: number;
    };
  }>({ 
    stage: '', 
    processed: 0, 
    total: 0, 
    inserted: 0, 
    updated: 0, 
    upserted: 0, 
    contacts: 0,
    currentPhase: 'searching'
  });

  useEffect(() => {
    if (selectedIntegration) {
      const it = integrations.find((i) => i.id === selectedIntegration);
      if (it?.instance_name) setInstanceToSync(it.instance_name);
    }
  }, [selectedIntegration, integrations]);

  const loadContactStats = async () => {
    if (!instanceToSync.trim()) {
      toast({
        title: "Erro",
        description: "Nome da inst�ncia � obrigat�rio",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log(`?? [LoadContactStats] Carregando estat�sticas para inst�ncia: ${instanceToSync}`);
      
      const result = await LastMessageService.getContactStats(instanceToSync.trim());
      
      if (result.success) {
        setContactStats(result.stats);
        console.log(`?? [LoadContactStats] Estat�sticas carregadas:`, result.stats);
      } else {
        toast({
          title: "Erro",
          description: "Erro ao carregar estat�sticas dos contatos",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error(`? [LoadContactStats] Erro:`, error);
      toast({
        title: "Erro",
        description: `Erro ao carregar estat�sticas: ${error.message}`,
        variant: "destructive",
      });
    }
  };

  const checkLastMessages = async () => {
    if (!instanceToSync.trim()) {
      toast({
        title: "Erro",
        description: "Por favor, selecione uma inst�ncia para verificar",
        variant: "destructive",
      });
      return;
    }

    setCheckingLastMessages(true);
    setLastMessageProgress({
      current: 0,
      total: 0,
      stage: "Iniciando verifica��o..."
    });
    
    try {
      console.log(`?? [CheckLastMessages] Iniciando verifica��o de �ltima mensagem para inst�ncia: ${instanceToSync}`);
      
      // Aplicar limite de teste se ativado
      const finalFilters = useTestLimit && testLimit ? {
        ...selectedFilters,
        testLimit: testLimit
      } : selectedFilters;

      const result = await LastMessageService.checkAndUpdateLastMessagesForAllContacts(
        instanceToSync.trim(), 
        50,
        finalFilters,
        (progress) => {
          setLastMessageProgress(progress);
        }
      );
      
      if (result.success) {
        console.log(`? [CheckLastMessages] Verifica��o conclu�da:`, result.stats);
        
        const durationText = result.stats.duration ? ` em ${result.stats.duration}s` : '';
        const updateText = result.updateStats ? ` | ${result.updateStats.updated} atualizados na tabela` : '';
        
        toast({
          title: "Verifica��o e Atualiza��o Conclu�das",
          description: `Verificados ${result.stats.checkedContacts} contatos${durationText}. ${result.stats.contactsWithMessages} com mensagens, ${result.stats.contactsWithoutMessages} sem mensagens${updateText}.`,
        });
        
        // Log detalhado dos resultados
        console.log(`?? [CheckLastMessages] Resultados detalhados:`, result.contacts);
        
      } else {
        throw new Error("Falha na verifica��o");
      }
      
    } catch (error) {
      console.error(`? [CheckLastMessages] Erro:`, error);
      toast({
        title: "Erro",
        description: `Erro ao verificar �ltimas mensagens: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setCheckingLastMessages(false);
      setLastMessageProgress(null);
    }
  };

  const repopulate = async () => {
    try {
      if (!config.api_url?.trim() || !config.api_key?.trim()) {
        console.error('[Repopulate] Configura��o incompleta: informe URL e API Key');
        console.error('[Repopulate] Config incompleta', { api_url: config.api_url, hasKey: !!config.api_key });
        return;
      }
      if (!instanceToSync.trim()) {
        console.error('[Repopulate] Informe o nome da inst�ncia para repopular');
        console.error('[Repopulate] Inst�ncia vazia');
        return;
      }
      setSyncing(true);
      setSyncProgress({ 
        stage: 'Buscando conversas na Evolution...', 
        processed: 0, 
        total: 0, 
        inserted: 0, 
        updated: 0, 
        upserted: 0, 
        contacts: 0,
        currentPhase: 'searching'
      });
      
      let allChats: any[] = [];
      
      if (fetchAllConversations) {
        // ?? ESTRAT�GIA CORRETA: Buscar mensagens e extrair contatos �nicos
        console.log('[Repopulate] ?? Modo AVAN�ADO: Buscando mensagens para extrair TODOS os contatos...');
        
        try {
          // Usar nova API otimizada do backend
          console.log('[Repopulate] ?? Usando API otimizada do backend...');
          
          setSyncProgress(prev => ({
            ...prev,
            stage: fetchAllPages ? '?? BUSCANDO TODAS AS MENSAGENS (Modo Ilimitado)...' : '?? Extraindo contatos de todas as mensagens...',
            currentPhase: 'searching'
          }));
          
          console.log(`[Repopulate] ?? Configura��o:`, {
            mode: fetchAllPages ? 'UNLIMITED' : 'LIMITED',
            maxPages: fetchAllPages ? 'TODAS (999)' : maxPages,
            maxMessagesPerPage: fetchAllPages ? 'TODAS (1000)' : maxMessagesPerPage,
            estimatedMessages: fetchAllPages ? 'TODAS DISPON�VEIS' : `${maxPages * maxMessagesPerPage} mensagens`
          });
          
          const result = await extractContacts(instanceToSync.trim(), fetchAllPages ? 999 : maxPages, maxMessagesPerPage);
          
          if (result.success && Array.isArray(result.contacts)) {
            allChats = result.contacts;
            console.log(`[Repopulate] ? Backend processou: ${result.stats.totalMessages} mensagens em ${result.stats.pagesProcessed} p�ginas`);
            console.log(`[Repopulate] ? ${result.stats.totalContacts} contatos �nicos (${result.stats.individuals} individuais + ${result.stats.groups} grupos)`);
            
            setSyncProgress(prev => ({
              ...prev,
              stage: `? Extra��o conclu�da: ${result.stats.totalMessages} mensagens ? ${result.stats.totalContacts} contatos`,
              currentPhase: 'filtering',
              phaseDetails: {
                messagesProcessed: result.stats.totalMessages,
                pagesProcessed: result.stats.pagesProcessed,
                contactsExtracted: result.stats.totalContacts,
                groupsFiltered: result.stats.groups
              }
            }));
          } else {
            console.log('[Repopulate] ? Erro na API do backend');
            allChats = [];
            setSyncProgress(prev => ({
              ...prev,
              stage: '? Erro na extra��o de contatos',
              currentPhase: 'error'
            }));
          }
          
        } catch (e) {
          console.log('[Repopulate] ? Erro ao buscar mensagens:', e);
          allChats = [];
          setSyncProgress(prev => ({
            ...prev,
            stage: `? Erro na extra��o: ${e.message}`,
            currentPhase: 'error'
          }));
        }
        
      } else {
        // ?? ESTRAT�GIA SIMPLES: Usar apenas findChats
        console.log('[Repopulate] ?? Modo SIMPLES: Buscando conversas via findChats...');
        const res = await findChats(instanceToSync.trim(), {
          limit: 1000,
          sort: { updatedAt: -1 }
        });
        
        if (Array.isArray(res)) {
          allChats = res;
        } else if (res?.chats && Array.isArray(res.chats)) {
          allChats = res.chats;
        } else if (res?.data && Array.isArray(res.data)) {
          allChats = res.data;
        } else {
          allChats = [];
        }
        
        // ?? AN�LISE DETALHADA DAS CONVERSAS
        const totalConversas = allChats.length;
        const grupos = allChats.filter((chat: any) => {
          const remoteJid = chat.remoteJid || chat.jid || '';
          return remoteJid.includes('@g.us') || 
                 chat.isGroup === true || 
                 chat.conversation_type === 'group' ||
                 (chat.id && chat.id.includes('@g.us'));
        }).length;
        const individuais = totalConversas - grupos;
        
        console.log(`[Repopulate] ?? AN�LISE DETALHADA:`);
        console.log(`[Repopulate] ?? Total de conversas: ${totalConversas}`);
        console.log(`[Repopulate] ?? Grupos: ${grupos}`);
        console.log(`[Repopulate] ?? Individuais: ${individuais}`);
        console.log(`[Repopulate] ?? Amostra de conversas:`, allChats.slice(0, 3));
        
        setSyncProgress(prev => ({
          ...prev,
          stage: `? Encontradas ${totalConversas} conversas (${individuais} individuais + ${grupos} grupos)`,
          currentPhase: 'filtering',
          phaseDetails: {
            messagesProcessed: totalConversas,
            contactsExtracted: totalConversas,
            groupsFiltered: grupos
          }
        }));
      }
      
      // ?? LOG DETALHADO DO RETORNO
      console.log('?? [Repopulate] CONVERSAS FINAIS COLETADAS:', {
        total: allChats.length,
        tipo: typeof allChats,
        isArray: Array.isArray(allChats),
        amostra: allChats.slice(0, 2)
      });
      
      let chats = allChats;
      
      // ?? FILTRAR GRUPOS SE OP��O ESTIVER ATIVA
      if (ignoreGroups && Array.isArray(chats)) {
        setSyncProgress(prev => ({
          ...prev,
          stage: '?? Aplicando filtro de grupos...',
          currentPhase: 'filtering'
        }));
        
        const beforeFilter = chats.length;
        chats = chats.filter((chat: any) => {
          // Verificar se � grupo por diferentes campos poss�veis
          const remoteJid = chat.remoteJid || chat.jid || '';
          const isGroup = remoteJid.includes('@g.us') || 
                         chat.isGroup === true || 
                         chat.conversation_type === 'group' ||
                         (chat.id && chat.id.includes('@g.us'));
          
          return !isGroup; // Manter apenas conversas que N�O s�o grupos
        });
        
        const filtered = beforeFilter - chats.length;
        console.log(`?? [Repopulate] FILTRO DE GRUPOS:`);
        console.log(`?? [Repopulate] ?? Antes do filtro: ${beforeFilter} conversas`);
        console.log(`?? [Repopulate] ??? Grupos removidos: ${filtered}`);
        console.log(`?? [Repopulate] ? Ap�s filtro: ${chats.length} conversas individuais`);
        
        setSyncProgress(prev => ({
          ...prev,
          stage: `? Filtro aplicado: ${filtered} grupos removidos (${beforeFilter} ? ${chats.length})`,
          phaseDetails: {
            ...prev.phaseDetails,
            groupsFiltered: filtered,
            contactsExtracted: chats.length
          }
        }));
      }
      
      const raw = chats;
      console.log('?? [Repopulate] CHATS FINAIS PROCESSADOS:', {
        length: Array.isArray(chats) ? chats.length : 'not-array',
        tipo: typeof chats,
        ignoreGroups,
        amostra: Array.isArray(chats) ? chats.slice(0, 2) : raw
      });
      const total = Array.isArray(chats) ? chats.length : 0;
      const chunkSize = 400;
      const totalChunks = Math.ceil(total / chunkSize);
      
      setSyncProgress(prev => ({ 
        ...prev, 
        total, 
        stage: `?? Iniciando sincroniza��o de ${total} conversas...`,
        currentPhase: 'syncing',
        phaseDetails: {
          ...prev.phaseDetails,
          totalChunks,
          chunksProcessed: 0
        }
      }));
      
      let processed = 0;
      let aggInserted = 0, aggUpdated = 0, aggUpserted = 0, aggContacts = 0;
      
      for (let i = 0; i < total; i += chunkSize) {
        const chunk = chats.slice(i, i + chunkSize);
        const chunkIndex = Math.floor(i / chunkSize) + 1;
        
        setSyncProgress(prev => ({
          ...prev,
          stage: `?? Processando lote ${chunkIndex}/${totalChunks} (${chunk.length} conversas)...`,
          currentPhase: 'syncing'
        }));
        
        console.log('[Repopulate] Invoking bulk-sync-chats', { i, chunkSize: chunk.length, ignoreGroups });
        const { data, error } = await supabase.functions.invoke('bulk-sync-chats', {
          body: { instance: instanceToSync.trim(), chats: chunk, ignoreGroups },
        });
        if (error) throw error;
        console.log('[Repopulate] bulk-sync result', data);
        
        processed += chunk.length;
        aggInserted += Number(data?.inserted || 0);
        aggUpdated += Number(data?.updated || 0);
        aggUpserted += Number(data?.upserted || 0);
        aggContacts += Number(data?.contacts || 0);
        
        setSyncProgress(prev => ({
          ...prev,
          stage: `? Lote ${chunkIndex}/${totalChunks} conclu�do`,
          processed,
          inserted: aggInserted,
          updated: aggUpdated,
          upserted: aggUpserted,
          contacts: aggContacts,
          phaseDetails: {
            ...prev.phaseDetails,
            chunksProcessed: chunkIndex
          }
        }));
      }
      
      setSyncProgress(prev => ({
        ...prev,
        stage: `?? Sincroniza��o conclu�da! ${processed} conversas processadas`,
        currentPhase: 'completed'
      }));
      
      console.log(`[Repopulate] ?? SINCRONIZA��O CONCLU�DA:`);
      console.log(`[Repopulate] ?? Total processado: ${processed} conversas`);
      console.log(`[Repopulate] ? Inseridos: ${aggInserted}`);
      console.log(`[Repopulate] ?? Atualizados: ${aggUpdated}`);
      console.log(`[Repopulate] ?? Upserts: ${aggUpserted}`);
      console.log(`[Repopulate] ?? Contatos: ${aggContacts}`);
      console.log(`[Repopulate] ?? Resumo final:`, { 
        processed, 
        aggInserted, 
        aggUpdated, 
        aggUpserted, 
        aggContacts 
      });
    } catch (e: any) {
      console.error('[Repopulate] Erro na repopula��o:', e?.message || e);
      console.error('[Repopulate] Error', e);
      
      setSyncProgress(prev => ({
        ...prev,
        stage: `? Erro na sincroniza��o: ${e?.message || 'Erro desconhecido'}`,
        currentPhase: 'error'
      }));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary to-primary-gradient flex items-center justify-center shadow-lg">
            <Settings className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary-gradient bg-clip-text text-transparent">
              Evolution API - Configura��o Completa
            </h1>
            <p className="text-muted-foreground dark:text-muted-foreground/80">
              Configure credenciais, inst�ncias, webhooks e sincroniza��es da Evolution API
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 bg-muted/70 dark:bg-muted/40 border border-border/60 dark:border-border/40 p-1 h-11 rounded-xl">
          <TabsTrigger value="credentials" className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary-gradient data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-foreground/70 dark:text-foreground/90">
            <Key className="h-4 w-4" />
            Credenciais
          </TabsTrigger>
          <TabsTrigger value="instances" className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary-gradient data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-foreground/70 dark:text-foreground/90">
            <Server className="h-4 w-4" />
            Instâncias
          </TabsTrigger>
          <TabsTrigger value="webhooks" className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary-gradient data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-foreground/70 dark:text-foreground/90">
            <Webhook className="h-4 w-4" />
            Webhooks
          </TabsTrigger>
          <TabsTrigger value="n8n" className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary-gradient data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-foreground/70 dark:text-foreground/90">
            <Zap className="h-4 w-4" />
            N8N
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Credenciais */}
        <TabsContent value="credentials">
          <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
            <CardHeader>
              <CardTitle className="text-foreground dark:text-foreground">Credenciais da Evolution API</CardTitle>
              <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
                Configure a URL base e chave de acesso da sua Evolution API
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {loading && (
                <Alert className="border-border/60 dark:border-border/40 bg-muted/30 dark:bg-muted/20">
                  <AlertDescription className="text-foreground dark:text-foreground">
                    Carregando configura��es...
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-4">
                {/* URL da API */}
                <div className="space-y-2">
                  <Label htmlFor="api-url" className="text-foreground dark:text-foreground font-medium">URL da Evolution API *</Label>
                  <Input
                    id="api-url"
                    placeholder="https://api.chatprospero.com.br"
                    value={config.api_url}
                    onChange={(e) => handleConfigChange('api_url', e.target.value)}
                    disabled={loading}
                    className="border-border/60 dark:border-border/50 bg-background dark:bg-background/50 text-foreground dark:text-foreground"
                  />
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                    URL base da sua inst�ncia Evolution API
                  </p>
                </div>

                {/* Chave da API */}
                <div className="space-y-2">
                  <Label htmlFor="api-key" className="text-foreground dark:text-foreground font-medium">Chave da API *</Label>
                  <div className="relative">
                    <Input
                      id="api-key"
                      type={showApiKey ? "text" : "password"}
                      placeholder="Sua chave de API"
                      value={config.api_key}
                      onChange={(e) => handleConfigChange('api_key', e.target.value)}
                      disabled={loading}
                      className="pr-10 border-border/60 dark:border-border/50 bg-background dark:bg-background/50 text-foreground dark:text-foreground"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowApiKey(!showApiKey)}
                    >
                      {showApiKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                    Chave de API global configurada no servidor Evolution
                  </p>
                </div>

                {/* Status */}
                <div className="flex items-center justify-between p-4 border border-border/60 dark:border-border/40 rounded-lg bg-muted/20 dark:bg-muted/10">
                  <div className="space-y-1">
                    <Label className="text-base font-medium text-foreground dark:text-foreground">Habilitar Evolution API</Label>
                    <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                      Ativa a integra��o com Evolution API no sistema
                    </p>
                  </div>
                  <Button
                    variant={config.enabled ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleConfigChange('enabled', !config.enabled)}
                    disabled={loading}
                  >
                    {config.enabled ? "Habilitado" : "Desabilitado"}
                  </Button>
                </div>
              </div>

              {/* Bot�es de A��o */}
              <div className="pt-4 border-t border-border/60 dark:border-border/40">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Button
                  onClick={testConnection}
                  disabled={testing || loading || !config.api_url || !config.api_key}
                  variant="outline"
                    className="h-11"
                >
                  <TestTube className="w-4 h-4 mr-2" />
                    {testing ? (
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Testando...
                      </div>
                    ) : (
                      'Testar Conex�o'
                    )}
                </Button>
                
                <Button
                  onClick={saveConfig}
                  disabled={loading || !hasConfigChanges}
                    className="h-11"
                >
                  <Save className="w-4 h-4 mr-2" />
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Salvando...
                      </div>
                    ) : (
                      'Salvar Configura��es'
                    )}
                </Button>
                </div>
                
                {/* Indicador de Mudan�as */}
                {hasConfigChanges && (
                  <div className="mt-3 p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-md">
                    <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
                      <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                      Configura��es n�o salvas
                    </div>
                  </div>
                )}
              </div>

              {/* Status da Configura��o */}
              {config.api_url && config.api_key && (
                <Alert className="border-border/60 dark:border-border/40 bg-muted/30 dark:bg-muted/20">
                  <Info className="h-4 w-4 text-primary dark:text-primary" />
                  <AlertDescription className="text-foreground dark:text-foreground">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                      <div>
                        <strong>URL:</strong> {config.api_url}
                      </div>
                      <div>
                        <strong>Status:</strong>{' '}
                        <span className={config.enabled ? 'text-green-600 dark:text-green-500' : 'text-orange-600 dark:text-orange-500'}>
                          {config.enabled ? '? Habilitado' : '?? Desabilitado'}
                        </span>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Inst�ncias e Settings */}
        <TabsContent value="instances">
          <div className="space-y-6">
            {/* Sele��o de Inst�ncia */}
            <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
              <CardHeader>
                <CardTitle className="text-foreground dark:text-foreground">Selecionar Inst�ncia</CardTitle>
                <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
                  Escolha a inst�ncia WhatsApp para configurar
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Select value={selectedIntegration} onValueChange={setSelectedIntegration}>
                    <SelectTrigger className="border-border/60 dark:border-border/50 bg-background dark:bg-background/50">
                      <SelectValue placeholder="Selecione uma inst�ncia WhatsApp" />
                    </SelectTrigger>
                    <SelectContent className="bg-card dark:bg-card border-border/60 dark:border-border/40">
                      {integrations.map((integration) => (
                        <SelectItem key={integration.id} value={integration.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{integration.instance_name}</span>
                            <Badge 
                              variant={
                                integration.connection_status === 'connected' || integration.is_connected 
                                  ? 'default' 
                                  : 'secondary'
                              }
                              className="ml-2"
                            >
                              {integration.connection_status || (integration.is_connected ? 'conectado' : 'desconectado')}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {loading && (
                    <Alert className="border-border/60 dark:border-border/40 bg-muted/30 dark:bg-muted/20">
                      <Info className="h-4 w-4 text-primary dark:text-primary" />
                      <AlertDescription className="text-foreground dark:text-foreground">
                        Carregando integra��es WhatsApp...
                      </AlertDescription>
                    </Alert>
                  )}

                  {integrations.length === 0 && !loading && (
                    <Alert className="border-orange-200 dark:border-orange-800/50 bg-orange-50 dark:bg-orange-950/30">
                      <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                      <AlertDescription className="text-orange-800 dark:text-orange-300">
                        <div className="space-y-2">
                          <p>Nenhuma integra��o WhatsApp encontrada. Certifique-se de ter pelo menos uma inst�ncia configurada.</p>
                          <Button 
                            onClick={createTestIntegration}
                            disabled={saving}
                            size="sm"
                            variant="outline"
                          >
                            {saving ? 'Criando...' : 'Criar Integra��o de Teste'}
                          </Button>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}

                  {selectedIntegration && (
                    <div className="pt-4 border-t">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-blue-500 rounded-full" />
                          <span className="text-sm font-medium text-muted-foreground">A��es de Sincroniza��o</span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Button
                        onClick={syncFromAPI}
                        disabled={loading}
                        variant="outline"
                            className="h-10"
                      >
                        <Download className="w-4 h-4 mr-2" />
                            {loading ? (
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                Sincronizando...
                              </div>
                            ) : (
                              'Puxar da API'
                            )}
                      </Button>
                          
                      <Button
                        onClick={syncToAPI}
                        disabled={saving}
                            className="h-10"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                            {saving ? (
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                Enviando...
                              </div>
                            ) : (
                              'Enviar para API'
                            )}
                      </Button>
                        </div>
                        
                        <p className="text-xs text-muted-foreground">
                          ?? <strong>Puxar da API:</strong> Sincroniza configura��es da Evolution para o sistema
                          <br />
                          ?? <strong>Enviar para API:</strong> Aplica configura��es do sistema na Evolution
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Configura��es da Inst�ncia */}
            {selectedIntegration && (
              <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
                <CardHeader>
                  <CardTitle className="text-foreground dark:text-foreground">Configura��es da Inst�ncia</CardTitle>
                  <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
                    Configure o comportamento geral da inst�ncia Evolution API
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Configura��es de Comunica��o */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <Label className="text-base font-medium text-foreground dark:text-foreground">Configura��es de Comunica��o</Label>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Rejeitar Chamadas */}
                      <div className="flex items-center justify-between p-4 border border-border/60 dark:border-border/40 rounded-lg bg-red-50/50 dark:bg-red-950/20">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2 text-foreground dark:text-foreground">
                            ?? Rejeitar Chamadas
                          </Label>
                        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                            Rejeita automaticamente chamadas de voz e v�deo
                        </p>
                      </div>
                      <Switch
                        checked={settings.rejectCalls}
                        onCheckedChange={(checked) => handleSettingChange('rejectCalls', checked)}
                      />
                    </div>

                    {/* Ignorar Grupos */}
                      <div className="flex items-center justify-between p-4 border border-border/60 dark:border-border/40 rounded-lg bg-amber-50/50 dark:bg-amber-950/20">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2 text-foreground dark:text-foreground">
                            ?? Ignorar Grupos
                          </Label>
                        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                          N�o processa mensagens de grupos automaticamente
                        </p>
                      </div>
                      <Switch
                        checked={settings.ignoreGroups}
                        onCheckedChange={(checked) => handleSettingChange('ignoreGroups', checked)}
                      />
                      </div>
                    </div>
                    </div>

                  <Separator />

                  {/* Configura��es de Status */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <Label className="text-base font-medium">Configura��es de Status</Label>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Sempre Online */}
                      <div className="flex items-center justify-between p-4 border rounded-lg bg-blue-50/50">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2">
                            ?? Sempre Online
                          </Label>
                        <p className="text-sm text-muted-foreground">
                          Mant�m o status sempre como "online" no WhatsApp
                        </p>
                      </div>
                      <Switch
                        checked={settings.alwaysOnline}
                        onCheckedChange={(checked) => handleSettingChange('alwaysOnline', checked)}
                      />
                    </div>

                      {/* Status de Leitura */}
                      <div className="flex items-center justify-between p-4 border rounded-lg bg-purple-50/50">
                        <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2">
                            ??? Status de Leitura
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            Permite que outros vejam quando voc� leu as mensagens
                          </p>
                        </div>
                        <Switch
                          checked={settings.readStatus}
                          onCheckedChange={(checked) => handleSettingChange('readStatus', checked)}
                        />
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Configura��es de Mensagens */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full" />
                      <Label className="text-base font-medium">Configura��es de Mensagens</Label>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Ler Mensagens */}
                      <div className="flex items-center justify-between p-4 border rounded-lg bg-green-50/50">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2">
                            ? Ler Mensagens
                          </Label>
                        <p className="text-sm text-muted-foreground">
                          Automaticamente marca mensagens como lidas
                        </p>
                      </div>
                      <Switch
                        checked={settings.readMessages}
                        onCheckedChange={(checked) => handleSettingChange('readMessages', checked)}
                      />
                    </div>

                    {/* Sincronizar Hist�rico Completo */}
                      <div className="flex items-center justify-between p-4 border rounded-lg bg-indigo-50/50">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2">
                            ?? Hist�rico Completo
                          </Label>
                        <p className="text-sm text-muted-foreground">
                          Sincroniza todo o hist�rico de mensagens ao conectar
                        </p>
                      </div>
                      <Switch
                        checked={settings.syncFullHistory}
                        onCheckedChange={(checked) => handleSettingChange('syncFullHistory', checked)}
                      />
                      </div>
                    </div>
                    </div>

                  {/* Resumo das Configura��es */}
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-2 h-2 bg-gray-500 rounded-full" />
                      <Label className="text-sm font-medium">Resumo das Configura��es</Label>
                      </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${settings.rejectCalls ? 'bg-red-500' : 'bg-gray-300'}`} />
                        <span className={settings.rejectCalls ? 'text-red-700' : 'text-muted-foreground'}>
                          Rejeitar Chamadas
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${settings.ignoreGroups ? 'bg-amber-500' : 'bg-gray-300'}`} />
                        <span className={settings.ignoreGroups ? 'text-amber-700' : 'text-muted-foreground'}>
                          Ignorar Grupos
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${settings.alwaysOnline ? 'bg-blue-500' : 'bg-gray-300'}`} />
                        <span className={settings.alwaysOnline ? 'text-blue-700' : 'text-muted-foreground'}>
                          Sempre Online
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${settings.readMessages ? 'bg-green-500' : 'bg-gray-300'}`} />
                        <span className={settings.readMessages ? 'text-green-700' : 'text-muted-foreground'}>
                          Ler Mensagens
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${settings.syncFullHistory ? 'bg-indigo-500' : 'bg-gray-300'}`} />
                        <span className={settings.syncFullHistory ? 'text-indigo-700' : 'text-muted-foreground'}>
                          Hist�rico Completo
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${settings.readStatus ? 'bg-purple-500' : 'bg-gray-300'}`} />
                        <span className={settings.readStatus ? 'text-purple-700' : 'text-muted-foreground'}>
                          Status de Leitura
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* SE��O 1: REPOPULAR CONTATOS */}
            {selectedIntegration && (
              <Card className="w-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="w-5 h-5" />
                    Repopular Contatos
                  </CardTitle>
                  <CardDescription>Busca novos contatos na Evolution API e salva na tabela chat_conversations.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Se��o: Sele��o da Inst�ncia */}
                  <div className="space-y-4 p-4 border rounded-lg bg-muted/30 dark:bg-muted/20">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-gray-600" />
                      <Label className="text-base font-medium">?? Inst�ncia para Sincronizar</Label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <Label htmlFor="instance-name" className="text-sm font-medium">Nome da Inst�ncia</Label>
                        <Input 
                          id="instance-name" 
                          placeholder="Ex.: ANNAMP" 
                          value={instanceToSync} 
                          onChange={(e) => setInstanceToSync(e.target.value)} 
                          disabled={syncing || checkingLastMessages}
                          className="h-10 mt-1"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button 
                          onClick={repopulate} 
                          disabled={syncing || checkingLastMessages || !instanceToSync.trim() || !config.api_url || !config.api_key} 
                          className="w-full h-10"
                          size="lg"
                        >
                          {syncing ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              Repopulando...
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Download className="w-4 h-4" />
                              Repopular Contatos
                            </div>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>


                  {/* Configura��es de Busca */}
                  <div className="space-y-4 p-4 border rounded-lg bg-green-50">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-600" />
                      <Label className="text-base font-medium">?? Configura��es de Busca</Label>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label className="text-sm font-medium">Ignorar Grupos</Label>
                        <p className="text-xs text-muted-foreground">N�o incluir conversas de grupos na sincroniza��o</p>
                      </div>
                      <Switch
                        checked={ignoreGroups}
                        onCheckedChange={setIgnoreGroups}
                        disabled={syncing || checkingLastMessages}
                        className="scale-90"
                      />
                    </div>
                  </div>
                  
                  {/* Se��o: Op��es Avan�adas */}
                  <div className="space-y-4 p-4 border rounded-lg bg-purple-50">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-purple-600" />
                      <Label className="text-base font-medium">?? Op��es Avan�adas</Label>
                    </div>
                    
                    {/* Modo Avan�ado */}
                    <div className="flex items-center justify-between p-3 border rounded-lg bg-background dark:bg-background">
                      <div className="space-y-1">
                        <Label className="text-sm font-medium">Modo Avan�ado</Label>
                        <p className="text-xs text-muted-foreground">
                          Extrair contatos de TODAS as mensagens com pagina��o
                        </p>
                      </div>
                      <Switch
                        checked={fetchAllConversations}
                        onCheckedChange={setFetchAllConversations}
                        disabled={syncing || checkingLastMessages}
                      />
                    </div>
                    
                    {/* Configura��es de Pagina��o - S� aparece quando Modo Avan�ado est� ativo */}
                    {fetchAllConversations && (
                      <div className="space-y-4">
                        {/* Buscar Tudo */}
                        <div className="flex items-center justify-between p-3 border rounded-lg bg-orange-50">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-orange-500" />
                            <div>
                              <Label className="text-sm font-medium text-orange-700">?? Buscar Tudo</Label>
                              <p className="text-xs text-orange-600">Buscar TODAS as mensagens dispon�veis</p>
                            </div>
                          </div>
                          <Switch
                            checked={fetchAllPages}
                            onCheckedChange={setFetchAllPages}
                            disabled={syncing || checkingLastMessages}
                          />
                        </div>
                        
                        {/* Configura��es de Pagina��o */}
                        <div className="p-3 border rounded-lg bg-blue-50">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                            <Label className="text-sm font-medium">?? Configura��es de Pagina��o</Label>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* M�ximo de P�ginas */}
                            <div className="space-y-2">
                              <Label htmlFor="max-pages" className="text-sm font-medium">
                                ?? M�ximo de P�ginas
                              </Label>
                              <Input
                                id="max-pages"
                                type="number"
                                min="1"
                                max="100"
                                value={maxPages}
                                onChange={(e) => setMaxPages(parseInt(e.target.value) || 10)}
                                disabled={syncing || fetchAllPages}
                                className={`h-10 ${fetchAllPages ? 'bg-gray-100' : ''}`}
                              />
                              <p className="text-xs text-muted-foreground">
                                {fetchAllPages ? 'Desabilitado - Buscando todas as p�ginas' : 'Quantas p�ginas buscar (padr�o: 10)'}
                              </p>
                            </div>
                            
                            {/* Mensagens por P�gina */}
                            <div className="space-y-2">
                              <Label htmlFor="max-messages-per-page" className="text-sm font-medium">
                                ?? Mensagens por P�gina
                              </Label>
                              <Input
                                id="max-messages-per-page"
                                type="number"
                                min="10"
                                max="1000"
                                value={maxMessagesPerPage}
                                onChange={(e) => setMaxMessagesPerPage(parseInt(e.target.value) || 50)}
                                disabled={syncing || fetchAllPages}
                                className={`h-10 ${fetchAllPages ? 'bg-gray-100' : ''}`}
                              />
                              <p className="text-xs text-muted-foreground">
                                {fetchAllPages ? 'Desabilitado - Buscando todas as mensagens' : 'Mensagens por p�gina (padr�o: 50)'}
                              </p>
                            </div>
                          </div>
                          
                          {/* Resumo da Configura��o */}
                          <div className={`p-3 rounded-lg ${fetchAllPages ? 'bg-orange-100' : 'bg-blue-100'}`}>
                            <div className="text-sm">
                              <div className="flex items-center gap-2 mb-2">
                                <div className={`w-2 h-2 rounded-full ${fetchAllPages ? 'bg-orange-600' : 'bg-blue-600'}`} />
                                <span className={`font-medium ${fetchAllPages ? 'text-orange-800' : 'text-blue-800'}`}>
                                  {fetchAllPages ? '?? Modo Buscar Tudo' : 'Estimativa de Busca'}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-xs">
                                <div>
                                  <span className={`font-medium ${fetchAllPages ? 'text-orange-700' : 'text-blue-700'}`}>P�ginas:</span>
                                  <span className="ml-1">{fetchAllPages ? 'TODAS' : maxPages}</span>
                                </div>
                                <div>
                                  <span className={`font-medium ${fetchAllPages ? 'text-orange-700' : 'text-blue-700'}`}>Por p�gina:</span>
                                  <span className="ml-1">{fetchAllPages ? 'TODAS' : maxMessagesPerPage}</span>
                                </div>
                                <div className="col-span-2">
                                  <span className={`font-medium ${fetchAllPages ? 'text-orange-700' : 'text-blue-700'}`}>Total estimado:</span>
                                  <span className="ml-1 font-semibold">
                                    {fetchAllPages ? 'TODAS AS MENSAGENS DISPON�VEIS' : `${maxPages * maxMessagesPerPage} mensagens`}
                                  </span>
                                </div>
                              </div>
                              {fetchAllPages && (
                                <div className="mt-2 p-2 bg-orange-200 rounded text-xs text-orange-800">
                                  ?? <strong>Aten��o:</strong> Esta opera��o pode demorar muito tempo e usar muitos recursos!
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Informa��es sobre Modo Avan�ado */}
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                          <span className="text-sm font-medium">Como funciona:</span>
                        </div>
                        <ul className="text-xs text-muted-foreground space-y-1 ml-4">
                          <li>� Busca mensagens globalmente</li>
                          <li>� Extrai contatos �nicos</li>
                          <li>� Processa em lotes otimizados</li>
                          <li>� Mais completo que findChats</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                  {/* Progresso Detalhado */}
                  {(syncing || syncProgress.processed > 0) && (
                    <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                      {/* Status Atual */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${
                            syncProgress.currentPhase === 'searching' ? 'bg-blue-500 animate-pulse' :
                            syncProgress.currentPhase === 'filtering' ? 'bg-yellow-500 animate-pulse' :
                            syncProgress.currentPhase === 'syncing' ? 'bg-green-500 animate-pulse' :
                            syncProgress.currentPhase === 'completed' ? 'bg-green-600' :
                            'bg-red-500'
                          }`} />
                          <span className="font-medium">{syncProgress.stage}</span>
                        </div>
                        <Badge variant={
                          syncProgress.currentPhase === 'completed' ? 'default' :
                          syncProgress.currentPhase === 'error' ? 'destructive' :
                          'secondary'
                        }>
                          {syncProgress.currentPhase === 'searching' ? 'Buscando' :
                           syncProgress.currentPhase === 'filtering' ? 'Filtrando' :
                           syncProgress.currentPhase === 'syncing' ? 'Sincronizando' :
                           syncProgress.currentPhase === 'completed' ? 'Conclu�do' :
                           'Erro'}
                        </Badge>
                      </div>

                      {/* Barra de Progresso Principal */}
                      {syncProgress.total > 0 && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Progresso Geral</span>
                            <span>{syncProgress.processed}/{syncProgress.total} ({Math.round((syncProgress.processed / syncProgress.total) * 100)}%)</span>
                          </div>
                          <Progress value={(syncProgress.processed / syncProgress.total) * 100} className="h-2" />
                        </div>
                      )}

                      {/* Configura��es Ativas */}
                      <div className="flex flex-wrap gap-2">
                        {ignoreGroups && (
                          <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">
                            ?? Ignorar Grupos
                          </Badge>
                        )}
                        {fetchAllConversations && (
                          <Badge variant="outline" className="text-blue-700 border-blue-300 bg-blue-50">
                            ?? Modo Avan�ado
                          </Badge>
                        )}
                      </div>

                      {/* Estat�sticas Detalhadas */}
                      {syncProgress.phaseDetails && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          {syncProgress.phaseDetails.messagesProcessed && (
                            <div className="text-center">
                              <div className="font-semibold text-blue-600">{syncProgress.phaseDetails.messagesProcessed.toLocaleString()}</div>
                              <div className="text-muted-foreground">
                                {fetchAllConversations ? 'Mensagens' : 'Conversas'}
                              </div>
                            </div>
                          )}
                          {syncProgress.phaseDetails.pagesProcessed && (
                            <div className="text-center">
                              <div className="font-semibold text-green-600">{syncProgress.phaseDetails.pagesProcessed}</div>
                              <div className="text-muted-foreground">P�ginas</div>
                            </div>
                          )}
                          {syncProgress.phaseDetails.contactsExtracted && (
                            <div className="text-center">
                              <div className="font-semibold text-purple-600">{syncProgress.phaseDetails.contactsExtracted}</div>
                              <div className="text-muted-foreground">
                                {fetchAllConversations ? 'Contatos �nicos' : 'Conversas'}
                              </div>
                            </div>
                          )}
                          {syncProgress.phaseDetails.groupsFiltered !== undefined && (
                            <div className="text-center">
                              <div className="font-semibold text-amber-600">{syncProgress.phaseDetails.groupsFiltered}</div>
                              <div className="text-muted-foreground">Grupos Removidos</div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Resumo da An�lise */}
                      {syncProgress.phaseDetails?.contactsExtracted && syncProgress.phaseDetails?.groupsFiltered !== undefined && (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="text-sm">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-2 h-2 bg-blue-500 rounded-full" />
                              <span className="font-medium text-blue-800">An�lise das Conversas</span>
                            </div>
                            <div className="grid grid-cols-2 gap-4 text-xs">
                              <div>
                                <span className="text-blue-700 font-medium">Total encontrado:</span>
                                <span className="ml-1">{syncProgress.phaseDetails.contactsExtracted + syncProgress.phaseDetails.groupsFiltered}</span>
                              </div>
                              <div>
                                <span className="text-green-700 font-medium">Individuais:</span>
                                <span className="ml-1">{syncProgress.phaseDetails.contactsExtracted}</span>
                              </div>
                              <div>
                                <span className="text-amber-700 font-medium">Grupos:</span>
                                <span className="ml-1">{syncProgress.phaseDetails.groupsFiltered}</span>
                              </div>
                              <div>
                                <span className="text-purple-700 font-medium">Taxa de grupos:</span>
                                <span className="ml-1">
                                  {Math.round((syncProgress.phaseDetails.groupsFiltered / (syncProgress.phaseDetails.contactsExtracted + syncProgress.phaseDetails.groupsFiltered)) * 100)}%
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Progresso dos Lotes */}
                      {syncProgress.phaseDetails?.totalChunks && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Lotes Processados</span>
                            <span>{syncProgress.phaseDetails.chunksProcessed}/{syncProgress.phaseDetails.totalChunks}</span>
                          </div>
                          <Progress 
                            value={(syncProgress.phaseDetails.chunksProcessed / syncProgress.phaseDetails.totalChunks) * 100} 
                            className="h-1" 
                          />
                        </div>
                      )}

                      {/* Resultados Finais */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm pt-2 border-t">
                        <div className="text-center">
                          <div className="font-semibold text-green-600">{syncProgress.inserted}</div>
                          <div className="text-muted-foreground">Inseridos</div>
                        </div>
                        <div className="text-center">
                          <div className="font-semibold text-blue-600">{syncProgress.updated}</div>
                          <div className="text-muted-foreground">Atualizados</div>
                        </div>
                        <div className="text-center">
                          <div className="font-semibold text-purple-600">{syncProgress.upserted}</div>
                          <div className="text-muted-foreground">Upserts</div>
                        </div>
                        <div className="text-center">
                          <div className="font-semibold text-orange-600">{syncProgress.contacts}</div>
                          <div className="text-muted-foreground">Contatos</div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* SE��O 2: VERIFICA��O DE ATIVIDADE */}
            {selectedIntegration && (
              <Card className="w-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    Verifica��o de Atividade
                  </CardTitle>
                  <CardDescription>Verifica e atualiza na tabela quando foi a �ltima mensagem enviada por cada contato existente.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Sele��o da Inst�ncia */}
                  <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-600" />
                      <Label className="text-base font-medium">?? Inst�ncia para Verificar</Label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <Label htmlFor="instance-check" className="text-sm font-medium">Nome da Inst�ncia</Label>
                        <Input 
                          id="instance-check" 
                          placeholder="Ex.: ANNAMP" 
                          value={instanceToSync} 
                          onChange={(e) => setInstanceToSync(e.target.value)} 
                          disabled={syncing || checkingLastMessages}
                          className="h-10 mt-1"
                        />
                      </div>
                      <div className="flex items-end gap-2">
                        <Button 
                          onClick={loadContactStats} 
                          disabled={syncing || checkingLastMessages || !instanceToSync.trim()} 
                          className="h-10"
                          size="lg"
                          variant="outline"
                        >
                          <div className="flex items-center gap-2">
                            <Settings className="w-4 h-4" />
                            Estat�sticas
                          </div>
                        </Button>
                        <Button 
                          onClick={checkLastMessages} 
                          disabled={syncing || checkingLastMessages || !instanceToSync.trim() || !contactStats} 
                          className="flex-1 h-10"
                          size="lg"
                        >
                          {checkingLastMessages ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                              Verificando...
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1">
                              <div className="flex items-center gap-2">
                                <Eye className="w-4 h-4" />
                                Verificar �ltimas Mensagens
                              </div>
                              {contactStats && (
                                <div className="text-xs opacity-75">
                                  {
                                    useTestLimit && testLimit ? 
                                      Math.min(testLimit, 
                                        (selectedFilters.includeIndividuals ? contactStats.individuals : 0) +
                                        (selectedFilters.includeGroups ? contactStats.groups : 0) +
                                        (selectedFilters.includeUndefined ? contactStats.undefined : 0)
                                      ) :
                                      (selectedFilters.includeIndividuals ? contactStats.individuals : 0) +
                                      (selectedFilters.includeGroups ? contactStats.groups : 0) +
                                      (selectedFilters.includeUndefined ? contactStats.undefined : 0)
                                  } contatos selecionados
                                  {useTestLimit && testLimit && (
                                    <span className="text-orange-600"> (teste: {testLimit})</span>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </Button>
                      </div>
                    </div>

                    {/* Barra de Progresso */}
                    {lastMessageProgress && (
                      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                          <span className="font-medium text-blue-800">?? {lastMessageProgress.stage}</span>
                        </div>
                        
                        {lastMessageProgress.total > 0 && (
                          <>
                            <div className="flex justify-between text-sm text-blue-700 mb-2">
                              <span>Progresso: {lastMessageProgress.current}/{lastMessageProgress.total}</span>
                              <span>{Math.round((lastMessageProgress.current / lastMessageProgress.total) * 100)}%</span>
                            </div>
                            <Progress 
                              value={(lastMessageProgress.current / lastMessageProgress.total) * 100} 
                              className="h-2 mb-2"
                            />
                            {lastMessageProgress.currentContact && (
                              <div className="text-xs text-blue-600 truncate">
                                Verificando: {lastMessageProgress.currentContact}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}

                    <div className="space-y-4">
                      <p className="text-sm text-muted-foreground">
                        Esta funcionalidade verifica todos os contatos existentes na tabela, busca a �ltima mensagem enviada por cada um e atualiza essas informa��es na tabela.
                      </p>

                      {/* Estat�sticas dos Contatos */}
                      {contactStats && (
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 rounded-full bg-green-600" />
                            <span className="font-medium text-green-800">?? Estat�sticas dos Contatos</span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-green-600">{contactStats.total}</div>
                              <div className="text-xs text-green-700">Total</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-600">{contactStats.individuals}</div>
                              <div className="text-xs text-blue-700">Individuais</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-orange-600">{contactStats.groups}</div>
                              <div className="text-xs text-orange-700">Grupos</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-muted-foreground dark:text-muted-foreground/80">{contactStats.undefined}</div>
                              <div className="text-xs text-foreground dark:text-foreground">Indefinidos</div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Op��es de Filtro */}
                      {contactStats && (
                        <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-yellow-600" />
                              <span className="font-medium text-yellow-800">?? Op��es de Filtro</span>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowFilterOptions(!showFilterOptions)}
                              className="text-yellow-700 hover:text-yellow-800"
                            >
                              {showFilterOptions ? 'Ocultar' : 'Mostrar'}
                            </Button>
                          </div>
                          
                          {showFilterOptions && (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <label className="flex items-center space-x-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={selectedFilters.includeIndividuals}
                                    onChange={(e) => setSelectedFilters(prev => ({
                                      ...prev,
                                      includeIndividuals: e.target.checked
                                    }))}
                                    className="rounded border-gray-300"
                                  />
                                  <span className="text-sm">
                                    <span className="font-medium text-blue-600">{contactStats.individuals}</span> Individuais
                                  </span>
                                </label>
                                
                                <label className="flex items-center space-x-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={selectedFilters.includeGroups}
                                    onChange={(e) => setSelectedFilters(prev => ({
                                      ...prev,
                                      includeGroups: e.target.checked
                                    }))}
                                    className="rounded border-gray-300"
                                  />
                                  <span className="text-sm">
                                    <span className="font-medium text-orange-600">{contactStats.groups}</span> Grupos
                                  </span>
                                </label>
                                
                                <label className="flex items-center space-x-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={selectedFilters.includeUndefined}
                                    onChange={(e) => setSelectedFilters(prev => ({
                                      ...prev,
                                      includeUndefined: e.target.checked
                                    }))}
                                    className="rounded border-gray-300"
                                  />
                                  <span className="text-sm">
                                    <span className="font-medium text-muted-foreground dark:text-muted-foreground/80">{contactStats.undefined}</span> Indefinidos
                                  </span>
                                </label>
                              </div>
                              
                              <div className="bg-background dark:bg-background p-3 rounded border">
                                <div className="text-sm text-muted-foreground dark:text-muted-foreground/80 space-y-1">
                                  <div>
                                    <strong>Total selecionado:</strong> {
                                      useTestLimit && testLimit ? 
                                        Math.min(testLimit, 
                                          (selectedFilters.includeIndividuals ? contactStats.individuals : 0) +
                                          (selectedFilters.includeGroups ? contactStats.groups : 0) +
                                          (selectedFilters.includeUndefined ? contactStats.undefined : 0)
                                        ) :
                                        (selectedFilters.includeIndividuals ? contactStats.individuals : 0) +
                                        (selectedFilters.includeGroups ? contactStats.groups : 0) +
                                        (selectedFilters.includeUndefined ? contactStats.undefined : 0)
                                    } contatos ser�o verificados
                                    {useTestLimit && testLimit && (
                                      <span className="text-orange-600 font-medium"> (limitado a {testLimit})</span>
                                    )}
                                  </div>
                                  <div className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                                    Detalhamento:
                                    {selectedFilters.includeIndividuals && (
                                      <span className="ml-1">
                                        {contactStats.individuals} individuais
                                        {selectedFilters.includeGroups || selectedFilters.includeUndefined ? ',' : ''}
                                      </span>
                                    )}
                                    {selectedFilters.includeGroups && (
                                      <span className="ml-1">
                                        {contactStats.groups} grupos
                                        {selectedFilters.includeUndefined ? ',' : ''}
                                      </span>
                                    )}
                                    {selectedFilters.includeUndefined && (
                                      <span className="ml-1">
                                        {contactStats.undefined} indefinidos
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Configura��o de Teste */}
                      {contactStats && (
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 rounded-full bg-purple-600" />
                            <span className="font-medium text-purple-800">?? Configura��o de Teste</span>
                          </div>
                          
                          <div className="space-y-3">
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={useTestLimit}
                                onChange={(e) => setUseTestLimit(e.target.checked)}
                                className="rounded border-gray-300"
                              />
                              <span className="text-sm text-purple-700">
                                Limitar quantidade para teste (recomendado para primeiros testes)
                              </span>
                            </label>
                            
                            {useTestLimit && (
                              <div className="space-y-2">
                                <Label htmlFor="test-limit" className="text-sm text-purple-700">
                                  Quantidade de contatos para testar:
                                </Label>
                                <div className="flex items-center gap-2">
                                  <Input
                                    id="test-limit"
                                    type="number"
                                    min="1"
                                    max={contactStats.total}
                                    value={testLimit || ''}
                                    onChange={(e) => setTestLimit(e.target.value ? parseInt(e.target.value) : null)}
                                    placeholder="Ex: 10"
                                    className="w-20 h-8 text-sm"
                                    disabled={!useTestLimit}
                                  />
                                  <span className="text-xs text-purple-600">
                                    de {contactStats.total} total
                                  </span>
                                </div>
                                <div className="text-xs text-purple-600 bg-purple-100 p-2 rounded">
                                  ?? <strong>Dica:</strong> Comece com 10-50 contatos para testar se tudo est� funcionando corretamente antes de processar todos os contatos.
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="bg-blue-100 p-3 rounded-lg">
                        <div className="flex items-center gap-2 text-sm">
                          <div className="w-2 h-2 rounded-full bg-blue-600" />
                          <span className="font-medium text-blue-800">?? Otimiza��es de Performance:</span>
                        </div>
                        <ul className="text-xs text-blue-700 mt-2 space-y-1">
                          <li>� Processamento em lotes de 5 contatos paralelos</li>
                          <li>� Filtros personaliz�veis por tipo de contato</li>
                          <li>� Delays otimizados entre requisi��es</li>
                          <li>� Medi��o de tempo de execu��o</li>
                          <li>� Atualiza��o autom�tica da tabela com resultados</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Tab 3: Webhooks */}
        <TabsContent value="webhooks">
          {!selectedIntegration ? (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Selecione uma inst�ncia na aba "Inst�ncias" para configurar webhooks.
              </AlertDescription>
            </Alert>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Configura��o de Webhooks</CardTitle>
                <CardDescription>
                  Configure a URL e eventos para receber notifica��es em tempo real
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
                    URL onde os eventos ser�o enviados via POST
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
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-orange-500 rounded-full" />
                    <Label className="text-base font-medium">Eventos do Webhook</Label>
                  </div>
                    <p className="text-sm text-muted-foreground">
                      Selecione quais eventos deseja receber no seu webhook
                    </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {availableEvents.map((event) => (
                      <div key={event.name} className={`flex items-center justify-between p-3 border rounded-lg transition-colors ${
                        webhookConfig.events.includes(event.name) 
                          ? 'bg-green-50 border-green-200' 
                          : 'bg-muted/30 dark:bg-muted/20 border-gray-200'
                      }`}>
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
                  <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <Label className="text-sm font-medium text-green-800">
                        Eventos Selecionados ({webhookConfig.events.length})
                      </Label>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {webhookConfig.events.map((eventName) => (
                        <Badge key={eventName} variant="default" className="text-xs bg-green-600 hover:bg-green-700">
                          {eventName}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-green-700 mt-2">
                      ? {webhookConfig.events.length} evento(s) configurado(s) para receber notifica��es
                    </p>
                  </div>
                )}
                
                {/* Aviso se nenhum evento selecionado */}
                {webhookConfig.events.length === 0 && webhookConfig.enabled && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 bg-amber-500 rounded-full" />
                      <Label className="text-sm font-medium text-amber-800">
                        Nenhum Evento Selecionado
                      </Label>
                    </div>
                    <p className="text-xs text-amber-700">
                      ?? Webhook habilitado mas nenhum evento foi selecionado. Selecione pelo menos um evento para receber notifica��es.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 4: Setup Automatizado */}
        <TabsContent value="n8n">
          <div className="space-y-6">
            {/* Configuração do Webhook N8N */}
            <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-foreground dark:text-foreground">
                  <Zap className="h-5 w-5" />
                  Webhook N8N
                </CardTitle>
                <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
                  Configure o webhook N8N para automação de setup Evolution
                </CardDescription>
              </CardHeader>
              <CardContent>
                <N8nWebhookConfig />
              </CardContent>
            </Card>

            {/* Setup Evolution via N8N */}
            <div>
              <EvolutionN8nSetup />
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Alerta sobre Script SQL */}
      <Alert className="mb-6">
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>ℹ️ Importante:</strong> Para o funcionamento completo, execute o script SQL: 
          <code className="ml-1 px-2 py-1 bg-muted rounded">ADD_EVOLUTION_CONFIG_FIELDS.sql</code>
          <br />
          Este script adiciona os campos necessários na tabela <code>whatsapp_instances</code>.
        </AlertDescription>
      </Alert>
    </div>
  );
}

