import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  AlertTriangle, 
  CheckCircle, 
  Code, 
  Download, 
  Eye,
  EyeOff,
  Info,
  Key,
  Save,
  Server,
  Settings,
  TestTube,
  Upload,
  Webhook,
  XCircle,
  Zap
} from 'lucide-react';
import { useToast } from "@/core/ui/hooks/useToast";
import { supabase } from '@/integrations/supabase/client';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { extractContacts, findChats } from '@/modules/plataforma/atendimento/_base/whatsapp-live/services/bootstrap';
import { LastMessageService } from '../../services/LastMessageService';
import N8nIntegration from '@/modules/plataforma/configuracoes/_base/components/N8nIntegration';

// Componente wrapper para N8N Webhook Config
const N8nWebhookConfig: React.FC = () => {
  return <N8nIntegration />;
};

// Importar componente EvolutionN8nSetup do módulo de atendimento
import { EvolutionN8nSetup } from '@/modules/plataforma/atendimento/_base/components/evolution-setup/EvolutionN8nSetup';
import { N8nWebhookPayloadConfig } from '@/modules/plataforma/sistema/_base/settings/components/N8nWebhookPayloadConfig';
import { 
  evolutionAPIService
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
  Status?: string;
  connection_Status?: string;
  is_connected?: boolean;
}

// Lista de eventos disponíveis com descrições
const availableEvents = [
  { name: 'APPLICATION_STARTUP', description: 'Quando a aplicação inicia' },
  { name: 'CALL', description: 'Chamadas de voz/vídeo recebidas' },
  { name: 'CHATS_DELETE', description: 'Quando conversas são deletadas' },
  { name: 'CHATS_SET', description: 'Quando conversas são definidas' },
  { name: 'CHATS_UPDATE', description: 'Quando conversas são atualizadas' },
  { name: 'CHATS_UPSERT', description: 'Quando conversas são inseridas/atualizadas' },
  { name: 'CONNECTION_UPDATE', description: 'Mudanças no Status da conexão' },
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
  { name: 'REMOVE_INSTANCE', description: 'Quando uma Instância é removida' },
  { name: 'SEND_MESSAGE', description: 'Quando uma mensagem é enviada' },
  { name: 'TYPEBOT_CHANGE_STATUS', description: 'Mudanças no Status do Typebot' },
  { name: 'TYPEBOT_START', description: 'Quando o Typebot inicia' },
  { name: 'WEBSOCKET_INSTANCE', description: 'Eventos do WebSocket da Instância' }
];

export function UnifiedEvolutionConfig() {
  const { toast } = useToast();
  
  // Estados globais
  const [searchParams, setSearchParams] = useSearchParams();
  // Usar 'subtab' em vez de 'tab' para evitar conflito com DynamicSettingsPage
  const urlTab = searchParams.get('subtab') || 'credentials';
  const [activeTab, setActiveTab] = useState(urlTab);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  // Sincronizar estado com URL (quando URL muda externamente)
  useEffect(() => {
    const currentUrlTab = searchParams.get('subtab') || 'credentials';
    if (currentUrlTab !== activeTab) {
      setActiveTab(currentUrlTab);
    }
  }, [searchParams, activeTab]);

  // Estados para credenciais
  const [config, setConfig] = useState<EvolutionConfig>({
    api_url: '',
    api_key: '',
    enabled: false
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [hasConfigChanges, setHasConfigChanges] = useState(false);

  // Estados para Configurações das Instâncias
  const { data: companyScopeData } = useCompanyScope();
  const companyId = companyScopeData?.companyId;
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
    // Aguardar companyScope estar pronto antes de carregar integrações
    if (companyScopeData?.isCompanyScopeReady) {
      loadIntegrations();
    }
  }, [companyScopeData?.isCompanyScopeReady]);

  // Carregar Configurações quando trocar de integração
  useEffect(() => {
    if (selectedIntegration) {
      loadFromDatabase();
    }
  }, [selectedIntegration]);

  // Validação de variáveis de ambiente removida
  // Agora as credenciais são gerenciadas via banco de dados (core_settings)
  // e cada instância tem sua própria instance_key na tabela mod_attendance.instances

  // ===== FUNçõeS PARA CREDENCIAIS =====
  const loadConfig = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('vw_core_settings')
        .select('*')
        .eq('key', 'evolution_api_config')
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data && data.value) {
        const savedConfig = data.value as unknown;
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
      console.error('Erro ao carregar Configurações:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as Configurações",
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
          title: "Erro de Validação",
          description: "URL da API é obrigatória",
          variant: "destructive",
        });
        return;
      }

      if (!config.api_key.trim()) {
        toast({
          title: "Erro de Validação", 
          description: "Chave da API é obrigatória",
          variant: "destructive",
        });
        return;
      }

      try {
        new URL(config.api_url);
      } catch {
        toast({
          title: "Erro de Validação",
          description: "URL da API deve ter formato válido (ex: https://api.exemplo.com)",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase
        .from('vw_core_settings')
        .upsert({
          key: 'evolution_api_config',
          value: {
            api_url: config.api_url.trim(),
            api_key: config.api_key.trim(),
            enabled: config.enabled
          },
          description: 'Configurações da Evolution API',
          category: 'integrations',
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'key'
        });

      if (error) throw error;

      setHasConfigChanges(false);
      toast({
        title: "Sucesso",
        description: "Configurações da Evolution API salvas com sucesso",
      });

    } catch (error: unknown) {
      console.error('Erro ao salvar Configurações:', error);
      const errorMessage = error?.message || error?.details || 'Erro desconhecido ao salvar configurações';
      toast({
        title: "Erro",
        description: `Não foi possível salvar as Configurações: ${errorMessage}`,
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
          title: "Configuração Incompleta",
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
          title: "Conexão Bem-sucedida",
          description: "A conexão com a Evolution API está funcionando corretamente",
        });
      } else {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

    } catch (error) {
      console.error('Erro no teste de conexão:', error);
      toast({
        title: "Falha na Conexão",
        description: `Erro: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  // ===== FUNÇÕES PARA INSTÂNCIAS =====
  const loadIntegrations = async () => {
    try {
      setLoading(true);
      // Carregando integrações WhatsApp...
      
      // RLS já filtra automaticamente por hub_company_id ou is_global
      // As policies RLS permitem ver instâncias globais ou da empresa atual
      // Não precisamos validar companyId porque o RLS cuida da segurança
      const { data, error } = await (supabase as unknown)
        .schema('mod_attendance')
        .from('instances')
        .select('id, instance_name, instance_key, is_active, hub_company_id, is_global, status, webhook_url, phone_number')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Erro na query Supabase:', error);
        console.error('Detalhes do erro:', {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        });
        throw new Error(`Erro ao buscar integrações: ${error.message || 'Erro desconhecido'}`);
      }

      // Dados recebidos do Supabase
      // Mapear instance_key para api_key e adicionar api_url padrão para compatibilidade
      const mappedData = data?.map((integration: unknown) => ({
        ...integration,
        api_key: integration.instance_key || '', // Mapear instance_key para api_key
        api_url: 'https://api.chatprospero.com.br', // URL padrão da Evolution API (configurável)
      })) || [];
      
      // Log detalhado dos campos disponíveis
      if (mappedData && mappedData.length > 0) {
        mappedData.forEach((integration: unknown, index: number) => {
          // Integration details logged for debugging
          console.warn(`Integration ${index + 1}:`, {
            id: integration.id,
            instance_name: integration.instance_name,
            is_active: integration.is_active,
            api_url: integration.api_url,
            api_key: integration.api_key ? 'Presente' : 'Ausente'
          });
        });
      }

      // Mapear para o formato esperado pelo componente
      const mappedIntegrations = mappedData.map((integration: unknown) => ({
        ...integration,
        connection_Status: 'unknown', // Status padrão até descobrimos o campo correto
        is_connected: false // Padrão falso até descobrimos o campo correto
      }));

      setIntegrations(mappedIntegrations);
      
      if (!mappedData || mappedData.length === 0) {
        toast({
          title: "Nenhuma Integração Encontrada",
          description: "Não há integrações WhatsApp Ativas cadastradas no sistema",
          variant: "default",
        });
      }
    } catch (error) {
      console.error('? Erro ao carregar integrações:', error);
      toast({
        title: "Erro",
        description: `Não foi possível carregar as integrações WhatsApp: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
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
      console.log('?? Iniciando sincronização da API Evolution...');

      const result = await evolutionAPIService.syncConfigurationFromAPI(integration.instance_name);
      console.log('?? Resultado da sincronização:', result);

      if (result.evolution_settings) {
        console.log('?? Aplicando Configurações:', result.evolution_settings);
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
        description: "Configurações sincronizadas com sucesso da API",
      });
    } catch (error) {
      console.error('? Erro na sincronização:', error);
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
      console.log('?? [UnifiedEvolutionConfig] Iniciando envio de Configurações...');
      console.log('?? [UnifiedEvolutionConfig] Instância:', integration.instance_name);
      console.log('?? [UnifiedEvolutionConfig] Settings:', JSON.stringify(settings, null, 2));
      console.log('?? [UnifiedEvolutionConfig] Webhook original:', JSON.stringify(webhookConfig, null, 2));

      // Validar dados antes de enviar
      if (!integration.instance_name) {
        throw new Error('Nãome da Instância Não encontrado');
      }

      if (!settings || typeof settings !== 'object') {
        throw new Error('Configurações de settings inválidas');
      }

      if (!webhookConfig || typeof webhookConfig !== 'object') {
        throw new Error('Configurações de webhook inválidas');
      }

      const webhookConfigToSend = {
        enabled: Boolean(webhookConfig.enabled),
        url: webhookConfig.url?.trim() || '',
        webhookByEvents: true,
        webhookBase64: false,
        events: Array.isArray(webhookConfig.events) ? webhookConfig.events : []
      };

      const result = await evolutionAPIService.applyFullConfiguration(
        integration.instance_name,
        settings,
        webhookConfigToSend
      );

      console.log('?? [UnifiedEvolutionConfig] Resultado recebido:', JSON.stringify(result, null, 2));

      if (result.success) {
        console.log('? [UnifiedEvolutionConfig] Configurações aplicadas com sucesso');
        
        // Salvar no banco de dados
        await saveToDatabase();
        
        toast({
          title: "Sucesso",
          description: "Configurações aplicadas com sucesso na API e salvas no banco",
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
        const errorMsg = result.message || 'Erro desconhecido ao aplicar Configurações';
        console.error('? [UnifiedEvolutionConfig] Falha ao aplicar Configurações:', result);
        throw new Error(errorMsg);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
      console.error('? [UnifiedEvolutionConfig] Erro crítico:', {
        error,
        errorMessage,
        instanceName: integration.instance_name,
        settingsValid: !!settings,
        webhookValid: !!webhookConfig
      });
      
      toast({
        title: "Erro",
        description: `Erro ao aplicar Configurações: ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const saveToDatabase = async () => {
    if (!selectedIntegration) return;

    try {
      const integration = integrations.find(i => i.id === selectedIntegration);
      if (!integration) throw new Error('Integração Não encontrada');

      const { error } = await (supabase as unknown)
        .schema('mod_attendance')
        .from('instances')
        .update({
          evolution_settings: settings,
          webhook_config: webhookConfig
        } as unknown)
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
      const { data, error } = await (supabase as unknown)
        .schema('mod_attendance')
        .from('instances')
        .select('*')
        .eq('id', selectedIntegration)
        .single();

      if (error) throw error;

      const integration = data as unknown;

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
        description: "Erro ao carregar Configurações salvas",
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

  // Função para criar uma integração de teste
  const creatéeTestIntegratéion = async () => {
    try {
      setSaving(true);
      
      const testIntegration = {
        instance_name: `test-instance-${Date.now()}`,
        api_url: config.api_url || 'https://evolution-api.example.com',
        api_key: 'test-api-key',
        webhook_url: '',
        user_id: null // Pode ser null inicialmente
      };

      const { data, error } = await (supabase as unknown)
        .schema('mod_attendance')
        .from('instances')
        .insert([testIntegration])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Integração de Teste Criada",
        description: "Uma integração de teste foi criada com sucesso",
      });

      // Recarregar a lista
      await loadIntegrations();
      
      // Selecionar a nova integração
      if (data) {
        setSelectedIntegration(data.id);
      }

    } catch (error) {
      console.error('Erro ao criar integração de teste:', error);
      toast({
        title: "Erro",
        description: `Não foi possível criar a integração de teste: ${error instanceof Error ? error.message : 'Erro desconhecido'}`,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const [instanceToSync, setInstanceToSync] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [ignoreGroups, setIgnoreGroups] = useState(false);
  const [fetchAllConversations, setFetchAllConversatéions] = useState(false);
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
  const [contactStates, setContactStates] = useState<{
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

  const loadContactStates = async () => {
    if (!instanceToSync.trim()) {
      toast({
        title: "Erro",
        description: "Nãome da Instância é obrigatório",
        variant: "destructive",
      });
      return;
    }

    try {
      console.log(`?? [LoadContactStates] Carregando estatísticas para Instância: ${instanceToSync}`);
      
      const result = await LastMessageService.getContactStats(instanceToSync.trim());
      
      if (result.success) {
        setContactStates(result.stats);
        console.log(`?? [LoadContactStates] estatísticas carregadas:`, result.stats);
      } else {
        toast({
          title: "Erro",
          description: "Erro ao carregar estatísticas dos contatos",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error(`? [LoadContactStates] Erro:`, error);
      toast({
        title: "Erro",
        description: `Erro ao carregar estatísticas: ${error.message}`,
        variant: "destructive",
      });
    }
  };

  const checkLastMessages = async () => {
    if (!instanceToSync.trim()) {
      toast({
        title: "Erro",
        description: "Por favor, selecione uma Instância para verificar",
        variant: "destructive",
      });
      return;
    }

    setCheckingLastMessages(true);
    setLastMessageProgress({
      current: 0,
      total: 0,
      stage: "Iniciando verificação..."
    });
    
    try {
      console.log(`?? [CheckLastMessages] Iniciando verificação de última mensagem para Instância: ${instanceToSync}`);
      
      // Aplicar limite de teste se Ativado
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
        console.log(`? [CheckLastMessages] Verificação concluída:`, result.stats);
        
        const durationText = result.stats.duration ? ` em ${result.stats.duration}s` : '';
        const updateText = result.updateStats ? ` | ${result.updateStats.updated} atualizados na tabela` : '';
        
        toast({
          title: "Verificação e atualização concluídas",
          description: `Verificados ${result.stats.checkedContacts} contatos${durationText}. ${result.stats.contactsWithMessages} com mensagens, ${result.stats.contactsWithoutMessages} sem mensagens${updateText}.`,
        });
        
        // Log detalhado dos resultados
        console.log(`?? [CheckLastMessages] Resultados detalhados:`, result.contacts);
        
      } else {
        throw new Error("Falha na verificação");
      }
      
    } catch (error) {
      console.error(`? [CheckLastMessages] Erro:`, error);
      toast({
        title: "Erro",
        description: `Erro ao verificar últimas mensagens: ${error.message}`,
        variant: "destructive",
      });
    } finally {
      setCheckingLastMessages(false);
      setLastMessageProgress(null);
    }
  };

  const repopulatée = async () => {
    try {
      if (!config.api_url?.trim() || !config.api_key?.trim()) {
        console.error('[Repopulate] Configuração incompleta: informe URL e API Key');
        console.error('[Repopulate] Config incompleta', { api_url: config.api_url, hasKey: !!config.api_key });
        return;
      }
      if (!instanceToSync.trim()) {
        console.error('[Repopulate] Informe o nome da Instância para repopular');
        console.error('[Repopulate] Instância vazia');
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
      
      let allChats: unknown[] = [];
      
      if (fetchAllConversations) {
        // ?? Estratégia CORRETA: Buscar mensagens e extrair contatos únicos
        console.log('[Repopulate] ?? Modo AVANçaDO: Buscando mensagens para extrair TODOS os contatos...');
        
        try {
          // Usar nova API otimizada do backend
          console.log('[Repopulate] ?? Usando API otimizada do backend...');
          
          setSyncProgress(prev => ({
            ...prev,
            stage: fetchAllPages ? '?? BUSCANDO TODAS AS MENSAGENS (Modo Ilimitado)...' : '?? Extraindo contatos de todas as mensagens...',
            currentPhase: 'searching'
          }));
          
          console.log(`[Repopulate] ?? Configuração:`, {
            mode: fetchAllPages ? 'UNLIMITED' : 'LIMITED',
            maxPages: fetchAllPages ? 'TODAS (999)' : maxPages,
            maxMessagesPerPage: fetchAllPages ? 'TODAS (1000)' : maxMessagesPerPage,
            estimatedMessages: fetchAllPages ? 'TODAS disponíveis' : `${maxPages * maxMessagesPerPage} mensagens`
          });
          
          const result = await extractContacts(instanceToSync.trim(), fetchAllPages ? 999 : maxPages, maxMessagesPerPage);
          
          // extractContacts retorna um array de contatos, não um objeto com success/contacts/stats
          if (Array.isArray(result)) {
            allChats = result;
            const totalContacts = result.length;
            const groups = result.filter((contact: unknown) => contact.is_group).length;
            const individuals = totalContacts - groups;
            
            setSyncProgress(prev => ({
              ...prev,
              stage: `✅ Extração concluída: ${totalContacts} contatos (${individuals} individuais + ${groups} grupos)`,
              currentPhase: 'filtering',
              phaseDetails: {
                messagesProcessed: 0,
                pagesProcessed: 1,
                contactsExtracted: totalContacts,
                groupsFiltered: groups
              }
            }));
          } else {
            console.warn('[Repopulate] ⚠️ Resultado inesperado da extração de contatos');
            allChats = [];
            setSyncProgress(prev => ({
              ...prev,
              stage: '⚠️ Erro na extração de contatos',
              currentPhase: 'error'
            }));
          }
          
        } catch (e) {
          console.log('[Repopulate] ? Erro ao buscar mensagens:', e);
          allChats = [];
          setSyncProgress(prev => ({
            ...prev,
            stage: `? Erro na extração: ${e.message}`,
            currentPhase: 'error'
          }));
        }
        
      } else {
        // ?? Estratégia SIMPLES: Usar apenas findChats
        // Modo SIMPLES: Buscando conversas via findChats...
        const res = await findChats(instanceToSync.trim(), {
          limit: 1000,
          sort: { updated_at: -1 }
        });
        
        // findChats retorna um array diretamente
        if (Array.isArray(res)) {
          allChats = res;
        } else {
          // Fallback caso retorne objeto (não esperado, mas seguro)
          allChats = [];
        }
        
        // ?? ANÁLISE DETALHADA DAS CONVERSAS
        const totalConversas = allChats.length;
        const grupos = allChats.filter((chat: unknown) => {
          const remoteJid = chat.remoteJid || chat.jid || '';
          return remoteJid.includes('@g.us') || 
                 chat.isGroup === true || 
                 chat.conversation_type === 'group' ||
                 (chat.id && chat.id.includes('@g.us'));
        }).length;
        const individuais = totalConversas - grupos;
        
        console.log(`[Repopulate] ?? ANÁLISE DETALHADA:`);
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
      
      // ?? FILTRAR GRUPOS SE OPção ESTIVER atéIVA
      if (ignoreGroups && Array.isArray(chats)) {
        setSyncProgress(prev => ({
          ...prev,
          stage: '?? Aplicando filtro de grupos...',
          currentPhase: 'filtering'
        }));
        
        const beforeFilter = chats.length;
        chats = chats.filter((chat: unknown) => {
          // Verificar se é grupo por diferentes campos possíveis
          const remoteJid = chat.remoteJid || chat.jid || '';
          const isGroup = remoteJid.includes('@g.us') || 
                         chat.isGroup === true || 
                         chat.conversation_type === 'group' ||
                         (chat.id && chat.id.includes('@g.us'));
          
          return !isGroup; // Manter apenas conversas que Não são grupos
        });
        
        const filtered = beforeFilter - chats.length;
        console.log(`?? [Repopulate] FILTRO DE GRUPOS:`);
        console.log(`?? [Repopulate] ?? Antes do filtro: ${beforeFilter} conversas`);
        console.log(`?? [Repopulate] ??? Grupos removidos: ${filtered}`);
        console.log(`?? [Repopulate] ? Após filtro: ${chats.length} conversas individuais`);
        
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
      console.log('?? [Repopulate] chatS FINAIS PROCESSADOS:', {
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
        stage: `?? Iniciando sincronização de ${total} conversas...`,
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
          stage: `? Lote ${chunkIndex}/${totalChunks} concluído`,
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
        stage: `?? Sincronização concluída! ${processed} conversas processadas`,
        currentPhase: 'completed'
      }));
      
      console.log(`[Repopulate] ?? SINCRONIZAÇÃO CONCLUÍDA:`);
      console.log(`[Repopulate] ?? Total processado: ${processed} conversas`);
      console.log(`[Repopulate] ? Inseridos: ${aggInserted}`);
      console.log(`[Repopulate] ?? atualizados: ${aggUpdated}`);
      console.log(`[Repopulate] ?? Upserts: ${aggUpserted}`);
      console.log(`[Repopulate] ?? Contatos: ${aggContacts}`);
      console.log(`[Repopulate] ?? Resumo final:`, { 
        processed, 
        aggInserted, 
        aggUpdated, 
        aggUpserted, 
        aggContacts 
      });
    } catch (e: unknown) {
      console.error('[Repopulate] Erro na repopulação:', e?.message || e);
      console.error('[Repopulate] Error', e);
      
      setSyncProgress(prev => ({
        ...prev,
        stage: `? Erro na sincronização: ${e?.message || 'Erro desconhecido'}`,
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
              Evolution API - Configuração Completa
            </h1>
            <p className="text-muted-foreground dark:text-muted-foreground/80">
              Configure credenciais, Instâncias, webhooks e sincronizações da Evolution API
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <Tabs 
        value={activeTab} 
        onValueChange={(value) => {
          setActiveTab(value);
          // Atualizar URL usando 'subtab' para evitar conflito com DynamicSettingsPage
          const newParams = new URLSearchParams(searchParams);
          newParams.set('subtab', value);
          setSearchParams(newParams, { replace: false });
        }} 
        className="space-y-6"
      >
        <TabsList className="grid w-full grid-cols-5 bg-muted/70 dark:bg-muted/40 border border-border/60 dark:border-border/40 p-1 h-11 rounded-xl">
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
          <TabsTrigger value="payloads" className="flex items-center gap-2 text-xs data-[state=active]:bg-gradient-to-r data-[state=active]:from-primary data-[state=active]:to-primary-gradient data-[state=active]:text-white data-[state=active]:shadow-md rounded-lg font-medium transition-all duration-200 text-foreground/70 dark:text-foreground/90">
            <Code className="h-4 w-4" />
            Payloads N8N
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
                    Carregando configurações...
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
                    URL base da sua instãncia Evolution API
                  </p>
                </div>

                {/* Chave da API */}
                <div className="space-y-2">
                  <Label htmlFor="api-key" className="text-foreground dark:text-foreground font-medium">Chave da API *</Label>
                  <div className="relatéive">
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
                      Ativa a integração com Evolution API no sistema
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

              {/* Botões de Ação */}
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
                        <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animatée-spin" />
                        Testando...
                      </div>
                    ) : (
                      'Testar Conexão'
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
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animatée-spin" />
                        Salvando...
                      </div>
                    ) : (
                      'Salvar Configurações'
                    )}
                </Button>
                </div>
                
                {/* Indicador de Mudanças */}
                {hasConfigChanges && (
                  <div className="mt-3 p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-md">
                    <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
                      <div className="w-2 h-2 bg-amber-500 rounded-full animatée-pulse" />
                      Configurações Não salvas
                    </div>
                  </div>
                )}
              </div>

              {/* Status da Configuração */}
              {config.api_url && config.api_key && (
                <Alert className="border-border/60 dark:border-border/40 bg-muted/30 dark:bg-muted/20">
                  <Info className="h-4 w-4 text-primary dark:text-primary" />
                  <AlertDescription className="text-foreground dark:text-foreground">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                      <div>
                        <strong>URL:</strong> {config.api_url}
                      </div>
                      <div className="flex items-center gap-2">
                        <strong>Status:</strong>
                        {config.enabled ? (
                          <span className="flex items-center gap-1 text-green-600 dark:text-green-500">
                            <CheckCircle className="h-4 w-4" />
                            Habilitado
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-orange-600 dark:text-orange-500">
                            <XCircle className="h-4 w-4" />
                            Desabilitado
                          </span>
                        )}
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Instâncias e Settings */}
        <TabsContent value="instances">
          <div className="space-y-6">
            {/* Seleção de Instância */}
            <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
              <CardHeader>
                <CardTitle className="text-foreground dark:text-foreground">Selecionar Instância</CardTitle>
                <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
                  Escolha a Instância WhatsApp para configurar
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Select value={selectedIntegration} onValueChange={setSelectedIntegration}>
                    <SelectTrigger className="border-border/60 dark:border-border/50 bg-background dark:bg-background/50">
                      <SelectValue placeholder="Selecione uma Instância WhatsApp" />
                    </SelectTrigger>
                    <SelectContent className="bg-card dark:bg-card border-border/60 dark:border-border/40">
                      {integrations.map((integration) => (
                        <SelectItem key={integration.id} value={integration.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{integration.instance_name}</span>
                            <Badge 
                              variant={
                                integration.connection_Status === 'connected' || integration.is_connected 
                                  ? 'default' 
                                  : 'secondary'
                              }
                              className="ml-2"
                            >
                              {integration.connection_Status || (integration.is_connected ? 'conectado' : 'desconectado')}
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
                        Carregando integrações WhatsApp...
                      </AlertDescription>
                    </Alert>
                  )}

                  {integrations.length === 0 && !loading && (
                    <Alert className="border-orange-200 dark:border-orange-800/50 bg-orange-50 dark:bg-orange-950/30">
                      <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                      <AlertDescription className="text-orange-800 dark:text-orange-300">
                        <div className="space-y-2">
                          <p>Nenhuma integração WhatsApp encontrada. Certifique-se de ter pelo menos uma Instância configurada.</p>
                          <Button 
                            onClick={creatéeTestIntegratéion}
                            disabled={saving}
                            size="sm"
                            variant="outline"
                          >
                            {saving ? 'Criando...' : 'Criar Integração de Teste'}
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
                          <span className="text-sm font-medium text-muted-foreground">Ações de Sincronização</span>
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
                                <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animatée-spin" />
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
                                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animatée-spin" />
                                Enviando...
                              </div>
                            ) : (
                              'Enviar para API'
                            )}
                      </Button>
                        </div>
                        
                        <p className="text-xs text-muted-foreground">
                          ?? <strong>Puxar da API:</strong> Sincroniza Configurações da Evolution para o sistema
                          <br />
                          ?? <strong>Enviar para API:</strong> Aplica Configurações do sistema na Evolution
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Configurações da Instância */}
            {selectedIntegration && (
              <Card className="border-border/60 dark:border-border/40 bg-card dark:bg-card/50">
                <CardHeader>
                  <CardTitle className="text-foreground dark:text-foreground">Configurações da Instância</CardTitle>
                  <CardDescription className="text-muted-foreground dark:text-muted-foreground/80">
                    Configure o comportamento geral da Instância Evolution API
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Configurações de Comunicação */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <Label className="text-base font-medium text-foreground dark:text-foreground">Configurações de Comunicação</Label>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Rejeitar Chamadas */}
                      <div className="flex items-center justify-between p-4 border border-border/60 dark:border-border/40 rounded-lg bg-red-50/50 dark:bg-red-950/20">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2 text-foreground dark:text-foreground">
                            ?? Rejeitar Chamadas
                          </Label>
                        <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
                            Rejeita automatéicamente chamadas de voz e vídeo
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
                          Não processa mensagens de grupos automatéicamente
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

                  {/* Configurações de Status */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <Label className="text-base font-medium">Configurações de Status</Label>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Sempre Online */}
                      <div className="flex items-center justify-between p-4 border rounded-lg bg-blue-50/50">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2">
                            ?? Sempre Online
                          </Label>
                        <p className="text-sm text-muted-foreground">
                          Mantém o Status sempre como "online" no WhatsApp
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
                            Permite que outros vejam quando você leu as mensagens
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

                  {/* Configurações de Mensagens */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full" />
                      <Label className="text-base font-medium">Configurações de Mensagens</Label>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Ler Mensagens */}
                      <div className="flex items-center justify-between p-4 border rounded-lg bg-green-50/50">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2">
                            ? Ler Mensagens
                          </Label>
                        <p className="text-sm text-muted-foreground">
                          Automatéicamente marca mensagens como lidas
                        </p>
                      </div>
                      <Switch
                        checked={settings.readMessages}
                        onCheckedChange={(checked) => handleSettingChange('readMessages', checked)}
                      />
                    </div>

                    {/* Sincronizar Histórico Completo */}
                      <div className="flex items-center justify-between p-4 border rounded-lg bg-indigo-50/50">
                      <div className="space-y-1">
                          <Label className="text-base font-medium flex items-center gap-2">
                            ?? Histórico Completo
                          </Label>
                        <p className="text-sm text-muted-foreground">
                          Sincroniza todo o Histórico de mensagens ao conectar
                        </p>
                      </div>
                      <Switch
                        checked={settings.syncFullHistory}
                        onCheckedChange={(checked) => handleSettingChange('syncFullHistory', checked)}
                      />
                      </div>
                    </div>
                    </div>

                  {/* Resumo das Configurações */}
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-2 h-2 bg-gray-500 rounded-full" />
                      <Label className="text-sm font-medium">Resumo das Configurações</Label>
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
                          Histórico Completo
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

            {/* SEção 1: REPOPULAR CONTatéOS */}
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
                  {/* Seção: Seleção da Instância */}
                  <div className="space-y-4 p-4 border rounded-lg bg-muted/30 dark:bg-muted/20">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-gray-600" />
                      <Label className="text-base font-medium">?? Instância para Sincronizar</Label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <Label htmlFor="instance-name" className="text-sm font-medium">Nãome da Instância</Label>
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
                          onClick={repopulatée} 
                          disabled={syncing || checkingLastMessages || !instanceToSync.trim() || !config.api_url || !config.api_key} 
                          className="w-full h-10"
                          size="lg"
                        >
                          {syncing ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animatée-spin" />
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


                  {/* Configurações de Busca */}
                  <div className="space-y-4 p-4 border rounded-lg bg-green-50">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-600" />
                      <Label className="text-base font-medium">?? Configurações de Busca</Label>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label className="text-sm font-medium">Ignorar Grupos</Label>
                        <p className="text-xs text-muted-foreground">Não incluir conversas de grupos na sincronização</p>
                      </div>
                      <Switch
                        checked={ignoreGroups}
                        onCheckedChange={setIgnoreGroups}
                        disabled={syncing || checkingLastMessages}
                        className="scale-90"
                      />
                    </div>
                  </div>
                  
                  {/* Seção: Opções Avançadas */}
                  <div className="space-y-4 p-4 border rounded-lg bg-purple-50">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-purple-600" />
                      <Label className="text-base font-medium">?? Opções Avançadas</Label>
                    </div>
                    
                    {/* Modo Avançado */}
                    <div className="flex items-center justify-between p-3 border rounded-lg bg-background dark:bg-background">
                      <div className="space-y-1">
                        <Label className="text-sm font-medium">Modo Avançado</Label>
                        <p className="text-xs text-muted-foreground">
                          Extrair contatos de TODAS as mensagens com paginação
                        </p>
                      </div>
                      <Switch
                        checked={fetchAllConversations}
                        onCheckedChange={setFetchAllConversatéions}
                        disabled={syncing || checkingLastMessages}
                      />
                    </div>
                    
                    {/* Configurações de Paginação - Só aparece quando Modo Avançado está ativo */}
                    {fetchAllConversations && (
                      <div className="space-y-4">
                        {/* Buscar Tudo */}
                        <div className="flex items-center justify-between p-3 border rounded-lg bg-orange-50">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-orange-500" />
                            <div>
                              <Label className="text-sm font-medium text-orange-700">?? Buscar Tudo</Label>
                              <p className="text-xs text-orange-600">Buscar TODAS as mensagens disponíveis</p>
                            </div>
                          </div>
                          <Switch
                            checked={fetchAllPages}
                            onCheckedChange={setFetchAllPages}
                            disabled={syncing || checkingLastMessages}
                          />
                        </div>
                        
                        {/* Configurações de Paginação */}
                        <div className="p-3 border rounded-lg bg-blue-50">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 rounded-full bg-blue-500" />
                            <Label className="text-sm font-medium">?? Configurações de Paginação</Label>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Máximo de páginas */}
                            <div className="space-y-2">
                              <Label htmlFor="max-pages" className="text-sm font-medium">
                                ?? Máximo de páginas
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
                                {fetchAllPages ? 'Desabilitado - Buscando todas as páginas' : 'Quantas páginas buscar (padrão: 10)'}
                              </p>
                            </div>
                            
                            {/* Mensagens por Página */}
                            <div className="space-y-2">
                              <Label htmlFor="max-messages-per-page" className="text-sm font-medium">
                                ?? Mensagens por Página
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
                                {fetchAllPages ? 'Desabilitado - Buscando todas as mensagens' : 'Mensagens por página (padrão: 50)'}
                              </p>
                            </div>
                          </div>
                          
                          {/* Resumo da Configuração */}
                          <div className={`p-3 rounded-lg ${fetchAllPages ? 'bg-orange-100' : 'bg-blue-100'}`}>
                            <div className="text-sm">
                              <div className="flex items-center gap-2 mb-2">
                                <div className={`w-2 h-2 rounded-full ${fetchAllPages ? 'bg-orange-600' : 'bg-blue-600'}`} />
                                <span className={`font-medium ${fetchAllPages ? 'text-orange-800' : 'text-blue-800'}`}>
                                  {fetchAllPages ? '?? Modo Buscar Tudo' : 'EstimAtiva de Busca'}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-4 text-xs">
                                <div>
                                  <span className={`font-medium ${fetchAllPages ? 'text-orange-700' : 'text-blue-700'}`}>páginas:</span>
                                  <span className="ml-1">{fetchAllPages ? 'TODAS' : maxPages}</span>
                                </div>
                                <div>
                                  <span className={`font-medium ${fetchAllPages ? 'text-orange-700' : 'text-blue-700'}`}>Por página:</span>
                                  <span className="ml-1">{fetchAllPages ? 'TODAS' : maxMessagesPerPage}</span>
                                </div>
                                <div className="col-span-2">
                                  <span className={`font-medium ${fetchAllPages ? 'text-orange-700' : 'text-blue-700'}`}>Total estimado:</span>
                                  <span className="ml-1 font-semibold">
                                    {fetchAllPages ? 'TODAS AS MENSAGENS disponíveis' : `${maxPages * maxMessagesPerPage} mensagens`}
                                  </span>
                                </div>
                              </div>
                              {fetchAllPages && (
                                <div className="mt-2 p-2 bg-orange-200 rounded text-xs text-orange-800">
                                  ?? <strong>atéenção:</strong> Esta operação pode demorar muito tempo e usar muitos recursos!
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Informações sobre Modo Avançado */}
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-blue-500" />
                          <span className="text-sm font-medium">Como funciona:</span>
                        </div>
                        <ul className="text-xs text-muted-foreground space-y-1 ml-4">
                          <li>Busca mensagens globalmente</li>
                          <li>Extrai contatos únicos</li>
                          <li>Processa em lotes otimizados</li>
                          <li>Mais completo que findChats</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                  {/* Progresso Detalhado */}
                  {(syncing || syncProgress.processed > 0) && (
                    <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
                      {/* Status atéual */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-3 h-3 rounded-full ${
                            syncProgress.currentPhase === 'searching' ? 'bg-blue-500 animatée-pulse' :
                            syncProgress.currentPhase === 'filtering' ? 'bg-yellow-500 animatée-pulse' :
                            syncProgress.currentPhase === 'syncing' ? 'bg-green-500 animatée-pulse' :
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
                           syncProgress.currentPhase === 'completed' ? 'Concluído' :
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

                      {/* Configurações Ativas */}
                      <div className="flex flex-wrap gap-2">
                        {ignoreGroups && (
                          <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">
                            ?? Ignorar Grupos
                          </Badge>
                        )}
                        {fetchAllConversations && (
                          <Badge variant="outline" className="text-blue-700 border-blue-300 bg-blue-50">
                            ?? Modo Avançado
                          </Badge>
                        )}
                      </div>

                      {/* estatísticas Detalhadas */}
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
                              <div className="text-muted-foreground">páginas</div>
                            </div>
                          )}
                          {syncProgress.phaseDetails.contactsExtracted && (
                            <div className="text-center">
                              <div className="font-semibold text-purple-600">{syncProgress.phaseDetails.contactsExtracted}</div>
                              <div className="text-muted-foreground">
                                {fetchAllConversations ? 'Contatos únicos' : 'Conversas'}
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
                      
                      {/* Resumo da Análise */}
                      {syncProgress.phaseDetails?.contactsExtracted && syncProgress.phaseDetails?.groupsFiltered !== undefined && (
                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="text-sm">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-2 h-2 bg-blue-500 rounded-full" />
                              <span className="font-medium text-blue-800">Análise das Conversas</span>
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
                          <div className="text-muted-foreground">atualizados</div>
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

            {/* SEção 2: VERIFICAção DE atéIVIDADE */}
            {selectedIntegration && (
              <Card className="w-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="w-5 h-5" />
                    Verificação de atéividade
                  </CardTitle>
                  <CardDescription>Verifica e atualiza na tabela quando foi a última mensagem enviada por cada contato existente.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Seleção da Instância */}
                  <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-600" />
                      <Label className="text-base font-medium">?? Instância para Verificar</Label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <Label htmlFor="instance-check" className="text-sm font-medium">Nãome da Instância</Label>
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
                          onClick={loadContactStates} 
                          disabled={syncing || checkingLastMessages || !instanceToSync.trim()} 
                          className="h-10"
                          size="lg"
                          variant="outline"
                        >
                          <div className="flex items-center gap-2">
                            <Settings className="w-4 h-4" />
                            estatísticas
                          </div>
                        </Button>
                        <Button 
                          onClick={checkLastMessages} 
                          disabled={syncing || checkingLastMessages || !instanceToSync.trim() || !contactStates} 
                          className="flex-1 h-10"
                          size="lg"
                        >
                          {checkingLastMessages ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animatée-spin" />
                              Verificando...
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1">
                              <div className="flex items-center gap-2">
                                <Eye className="w-4 h-4" />
                                Verificar últimas Mensagens
                              </div>
                              {contactStates && (
                                <div className="text-xs opacity-75">
                                  {
                                    useTestLimit && testLimit ? 
                                      Math.min(testLimit, 
                                        (selectedFilters.includeIndividuals ? contactStates.individuals : 0) +
                                        (selectedFilters.includeGroups ? contactStates.groups : 0) +
                                        (selectedFilters.includeUndefined ? contactStates.undefined : 0)
                                      ) :
                                      (selectedFilters.includeIndividuals ? contactStates.individuals : 0) +
                                      (selectedFilters.includeGroups ? contactStates.groups : 0) +
                                      (selectedFilters.includeUndefined ? contactStates.undefined : 0)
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
                          <div className="w-2 h-2 rounded-full bg-blue-600 animatée-pulse" />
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
                              <div className="text-xs text-blue-600 truncatée">
                                Verificando: {lastMessageProgress.currentContact}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}

                    <div className="space-y-4">
                      <p className="text-sm text-muted-foreground">
                        Esta funcionalidade verifica todos os contatos existentes na tabela, busca a última mensagem enviada por cada um e atualiza essas informações na tabela.
                      </p>

                      {/* estatísticas dos Contatos */}
                      {contactStates && (
                        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 rounded-full bg-green-600" />
                            <span className="font-medium text-green-800">?? estatísticas dos Contatos</span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-green-600">{contactStates.total}</div>
                              <div className="text-xs text-green-700">Total</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-600">{contactStates.individuals}</div>
                              <div className="text-xs text-blue-700">Individuais</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-orange-600">{contactStates.groups}</div>
                              <div className="text-xs text-orange-700">Grupos</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-muted-foreground dark:text-muted-foreground/80">{contactStates.undefined}</div>
                              <div className="text-xs text-foreground dark:text-foreground">Indefinidos</div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Opções de Filtro */}
                      {contactStates && (
                        <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-yellow-600" />
                              <span className="font-medium text-yellow-800">?? Opções de Filtro</span>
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
                                    <span className="font-medium text-blue-600">{contactStates.individuals}</span> Individuais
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
                                    <span className="font-medium text-orange-600">{contactStates.groups}</span> Grupos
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
                                    <span className="font-medium text-muted-foreground dark:text-muted-foreground/80">{contactStates.undefined}</span> Indefinidos
                                  </span>
                                </label>
                              </div>
                              
                              <div className="bg-background dark:bg-background p-3 rounded border">
                                <div className="text-sm text-muted-foreground dark:text-muted-foreground/80 space-y-1">
                                  <div>
                                    <strong>Total selecionado:</strong> {
                                      useTestLimit && testLimit ? 
                                        Math.min(testLimit, 
                                          (selectedFilters.includeIndividuals ? contactStates.individuals : 0) +
                                          (selectedFilters.includeGroups ? contactStates.groups : 0) +
                                          (selectedFilters.includeUndefined ? contactStates.undefined : 0)
                                        ) :
                                        (selectedFilters.includeIndividuals ? contactStates.individuals : 0) +
                                        (selectedFilters.includeGroups ? contactStates.groups : 0) +
                                        (selectedFilters.includeUndefined ? contactStates.undefined : 0)
                                    } contatos serão verificados
                                    {useTestLimit && testLimit && (
                                      <span className="text-orange-600 font-medium"> (limitado a {testLimit})</span>
                                    )}
                                  </div>
                                  <div className="text-xs text-muted-foreground dark:text-muted-foreground/70">
                                    Detalhamento:
                                    {selectedFilters.includeIndividuals && (
                                      <span className="ml-1">
                                        {contactStates.individuals} individuais
                                        {selectedFilters.includeGroups || selectedFilters.includeUndefined ? ',' : ''}
                                      </span>
                                    )}
                                    {selectedFilters.includeGroups && (
                                      <span className="ml-1">
                                        {contactStates.groups} grupos
                                        {selectedFilters.includeUndefined ? ',' : ''}
                                      </span>
                                    )}
                                    {selectedFilters.includeUndefined && (
                                      <span className="ml-1">
                                        {contactStates.undefined} indefinidos
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Configuração de Teste */}
                      {contactStates && (
                        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 rounded-full bg-purple-600" />
                            <span className="font-medium text-purple-800">?? Configuração de Teste</span>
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
                                    max={contactStates.total}
                                    value={testLimit || ''}
                                    onChange={(e) => setTestLimit(e.target.value ? parseInt(e.target.value) : null)}
                                    placeholder="Ex: 10"
                                    className="w-20 h-8 text-sm"
                                    disabled={!useTestLimit}
                                  />
                                  <span className="text-xs text-purple-600">
                                    de {contactStates.total} total
                                  </span>
                                </div>
                                <div className="text-xs text-purple-600 bg-purple-100 p-2 rounded">
                                  ?? <strong>Dica:</strong> Comece com 10-50 contatos para testar se tudo está funcionando corretamente antes de processar todos os contatos.
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="bg-blue-100 p-3 rounded-lg">
                        <div className="flex items-center gap-2 text-sm">
                          <div className="w-2 h-2 rounded-full bg-blue-600" />
                          <span className="font-medium text-blue-800">?? Otimizações de Performance:</span>
                        </div>
                        <ul className="text-xs text-blue-700 mt-2 space-y-1">
                          <li>Processamento em lotes de 5 contatos paralelos</li>
                          <li>Filtros personalizáveis por tipo de contato</li>
                          <li>Delays otimizados entre requisições</li>
                          <li>Medição de tempo de execução</li>
                          <li>atualização automática da tabela com resultados</li>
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
                Selecione uma Instância na aba "Instâncias" para configurar webhooks.
              </AlertDescription>
            </Alert>
          ) : (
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
                              {webhookConfig.events.includes(event.name) ? "atéivo" : "Inatéivo"}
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
                      ? {webhookConfig.events.length} evento(s) configurado(s) para receber notificações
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
                      ?? Webhook habilitado mas nenhum evento foi selecionado. Selecione pelo menos um evento para receber notificações.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 4: Setup Automatéizado */}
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
              {/* Nota: O componente EvolutionN8nSetup agora está em 
                  src/modules/plataforma/atendimento/_base/components/evolution-setup/EvolutionN8nSetup.tsx
                  e gerencia o wizard completo de 6 etapas */}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="payloads">
          <N8nWebhookPayloadConfig />
        </TabsContent>
      </Tabs>

      {/* Informação sobre a tabela */}
      <Alert className="mb-6">
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>ℹ️ Informação:</strong> As instâncias WhatsApp são gerenciadas na tabela{' '}
          <code className="ml-1 px-2 py-1 bg-muted rounded">mod_attendance.instances</code>.
          <br />
          <span className="text-sm text-muted-foreground mt-1 block">
            A tabela já está configurada com todos os campos necessários no padrão do sistema.
          </span>
        </AlertDescription>
      </Alert>
    </div>
  );
}



