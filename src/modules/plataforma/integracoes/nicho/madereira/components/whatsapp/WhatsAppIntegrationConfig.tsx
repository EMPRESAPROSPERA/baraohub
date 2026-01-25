import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { EvolutionN8nSetup } from '@/modules/plataforma/atendimento/_base/components/evolution-setup/EvolutionN8nSetup';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Switch } from "@/core/ui/library/switch";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Checkbox } from "@/core/ui/library/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { MessageCircle, Settings, Phone, CheckCircle, AlertCircle, Activity, Trash2, Copy, Building2, Users, Webhook, MessageSquare, Loader2, RefreshCw, AlertTriangle, Info, Calendar, Clock, Tag, FileText, Search, Filter, X, Plus } from 'lucide-react';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/core/ui/library/dialog";
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { executeSetupStep, createSetupProcess } from '@/modules/plataforma/atendimento/_base/services/n8nSetupService';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
// import { getContactsByInstance, deleteContact, deleteAllContactsFromInstance, getContactHistory } from '@/modules/plataforma/atendimento/_base/services/contactsService'; // Módulo isolado
// import { saveMessagesInBatches, normalizeMessagesFromN8n } from '@/modules/plataforma/atendimento/_base/services/messageImportService'; // Módulo isolado
import { Separator } from "@/core/ui/library/separator";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { getLovableConfig } from '@/modules/plataforma/sistema/_base/configs/lovable-loader';
import { getAllSupabaseCredentials } from '@/core/systems/database/helpers/getSupabaseCredentials';
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';

// Helper functions for contacts
async function getContactsByInstance(instanceId: string, options?: { activeOnly?: boolean; limit?: number }) {
  let query = supabase
    .schema('mod_attendance')
    .from(TABLES.ATTENDANCE_CONTACTS_INTERNAL)
    .select('*', { count: 'exact' })
    .eq('instance_id', instanceId);
  
  if (options?.activeOnly) {
    query = query.eq('is_active', true);
  }
  
  // ✅ CORREÇÃO: Se não há limite especificado, buscar TODOS os registros usando range
  // O Supabase tem limite padrão de 1000, então precisamos fazer paginação automática
  if (!options?.limit) {
    // Buscar todos os registros em lotes de 1000 (limite do Supabase)
    const allContacts: any[] = [];
    let from = 0;
    const batchSize = 1000;
    let hasMore = true;
    
    while (hasMore) {
      const batchQuery = supabase
        .schema('mod_attendance')
        .from(TABLES.ATTENDANCE_CONTACTS_INTERNAL)
        .select('*', { count: 'exact' })
        .eq('instance_id', instanceId)
        .order('ev_updated_at', { ascending: false })
        .range(from, from + batchSize - 1);
      
      if (options?.activeOnly) {
        batchQuery.eq('is_active', true);
      }
      
      const batchResult = await batchQuery;
      
      if (batchResult.data && batchResult.data.length > 0) {
        allContacts.push(...batchResult.data);
        from += batchSize;
        hasMore = batchResult.data.length === batchSize;
      } else {
        hasMore = false;
      }
    }
    
    // Retornar resultado no mesmo formato
    return {
      data: allContacts,
      count: allContacts.length,
      error: null
    };
  }
  
  // Se há limite, usar query normal
  if (options.limit) {
    query = query.limit(options.limit);
  }
  
  const result = await query.order('ev_updated_at', { ascending: false });
  return result;
}

async function deleteContact(contactId: string) {
  return await supabase
    .schema('mod_attendance')
    .from(TABLES.ATTENDANCE_CONTACTS_INTERNAL)
    .delete()
    .eq('id', contactId);
}

async function deleteAllContactsFromInstance(instanceId: string) {
  return await supabase
    .schema('mod_attendance')
    .from(TABLES.ATTENDANCE_CONTACTS_INTERNAL)
    .delete()
    .eq('instance_id', instanceId);
}

async function getContactHistory(contactId: string, limit: number = 10) {
  return await supabase
    .schema('mod_attendance')
    .from(TABLES.ATTENDANCE_CONTACTS_HISTORY)
    .select('*')
    .eq('contact_id', contactId)
    .order('changed_at', { ascending: false })
    .limit(limit);
}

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

// ✅ Usar função helper centralizada para obter URL do N8N
// Alias para manter compatibilidade com código existente
const getWebhookUrl = getN8nWebhookUrl;

export const WhatsAppIntegrationConfig = () => {
  const { integrations, isLoading, saveIntegration, testConnection, deleteIntegration } = useWhatsAppIntegration();

  const [selectedId, setSelectedId] = useState('');
  const [isConnecting, setIsConnecting] = useState<string | null>(null); // Track which integration is being connected
  const [connectionLogs, setConnectionLogs] = useState<Record<string, { error: string; timestamp: Date }>>({});
  const [isNewIntegrationModalOpen, setIsNewIntegrationModalOpen] = useState(false);
  const [isImportInstanceModalOpen, setIsImportInstanceModalOpen] = useState(false);
  const [availableInstances, setAvailableInstances] = useState<any[]>([]);
  const [isLoadingInstances, setIsLoadingInstances] = useState(false);
  const [selectedInstanceToImport, setSelectedInstanceToImport] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importMode, setImportMode] = useState<'auto' | 'manual'>('auto');
  const [manualInstanceData, setManualInstanceData] = useState({
    instance_name: '',
    instance_key: '',
    instance_id: '',
    status: 'disconnected' as 'connected' | 'disconnected',
  });

  // Função para fechar todos os modais
  const closeAllModals = () => {
    setIsNewIntegrationModalOpen(false);
    setIsImportInstanceModalOpen(false);
    setIsSetupDialogOpen(false);
  };

  // Handler para garantir que apenas um modal esteja aberto por vez
  const handleModalOpenChange = (modalType: 'new' | 'import' | 'setup', open: boolean) => {
    console.log('[WhatsAppConfig] 🔄 handleModalOpenChange:', { modalType, open });
    
    if (open) {
      // Fechar todos os outros modais antes de abrir este
      // Mas não fechar o modal que está sendo aberto
      if (modalType !== 'new') setIsNewIntegrationModalOpen(false);
      if (modalType !== 'import') setIsImportInstanceModalOpen(false);
      if (modalType !== 'setup') setIsSetupDialogOpen(false);
    }
    
    switch (modalType) {
      case 'new':
        setIsNewIntegrationModalOpen(open);
        break;
      case 'import':
        setIsImportInstanceModalOpen(open);
        break;
      case 'setup':
        console.log('[WhatsAppConfig] 🔄 Abrindo/fechando dialog de setup:', open);
        setIsSetupDialogOpen(open);
        if (!open) {
          // Quando fechar, limpar o instanceId também
          setSetupDialogInstanceId(null);
        }
        break;
    }
  };
  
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
    webhook_url: '', // Será preenchido dinamicamente
    auto_reply: false,
    auto_reply_message: 'Olá! Recebemos sua mensagem e retornaremos em breve.',
    business_hours_enabled: false,
    business_hours_start: '09:00',
    business_hours_end: '18:00',
    is_connected: false,
    // Sistema Novo de Multi-Tenancy
    hub_company_id: null as string | null,
    scope_set_id: null as string | null,
    is_global: true,
    effective_scope: 'global' as 'global' | 'per_company' | 'per_unit' | 'hybrid',
  });
  
  const [groups, setGroups] = useState<any[]>([]); // Scope Sets disponíveis
  const { companies } = useCompanyScope(); // Empresas disponíveis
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
  
  // Estados para Contatos e Mensagens
  const [contactsData, setContactsData] = useState<any>(null);
  const [messagesData, setMessagesData] = useState<any>(null);
  const [setupId, setSetupId] = useState<string | null>(null);
  const [n8nWebhookUrl, setN8nWebhookUrl] = useState<string | null>(null);
  const [setupStepCreateData, setSetupStepCreateData] = useState<any>(null);
  const [isImportingContacts, setIsImportingContacts] = useState(false);
  const [isImportingMessages, setIsImportingMessages] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [contactDetailsOpen, setContactDetailsOpen] = useState(false);
  const [deleteInstanceDialogOpen, setDeleteInstanceDialogOpen] = useState(false);
  const [instanceToDelete, setInstanceToDelete] = useState<string | null>(null);
  const [selectedContact, setSelectedContact] = useState<any | null>(null);
  const [contactHistory, setContactHistory] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  
  // Estados para busca e filtros de contatos
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'individual' | 'group'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [incompleteSetups, setIncompleteSetups] = useState<Record<string, { setupId: string; overallStatus: string }>>({});
  const [isSetupDialogOpen, setIsSetupDialogOpen] = useState(false);
  const [setupDialogInstanceId, setSetupDialogInstanceId] = useState<string | null>(null);
  
  const { data: companyData } = useCompanyScope();
  const userId = companyData?.userId;
  const companyId = companyData?.companyId;
  const queryClient = useQueryClient();

  // Carregar Scope Sets disponíveis
  useEffect(() => {
    const loadGroups = async () => {
      const { data, error } = await supabase
        .from(TABLES.SCOPE_SETS)
        .select('id, name, code, description')
        .order('name');
      
      if (!error && data) {
        setGroups(data);
      }
    };
    loadGroups();
  }, []);

  // Buscar setups incompletos para todas as instâncias (do banco de dados)
  useEffect(() => {
    const loadIncompleteSetups = async () => {
      if (!companyId || !integrations || integrations.length === 0) return;

      try {
        // ✅ Buscar diretamente da view do banco de dados
        // A view vw_whatsapp_incomplete_setups já filtra apenas setups incompletos
        const { data: incompleteSetupsData, error } = await supabase
          .from(TABLES.VW_WHATSAPP_INCOMPLETE_SETUPS)
          .select('instance_id, setup_id, overall_status, instance_name')
          .eq('hub_company_id', companyId);

        if (error) {
          console.error('Erro ao buscar setups incompletos do banco:', error);
          // Fallback: buscar diretamente das tabelas se a view não existir
          const { data: setups, error: fallbackError } = await supabase
            .schema('mod_attendance')
            .from(TABLES.ATTENDANCE_N8N_SETUPS)
            .select('id, instance_id, overall_status')
            .eq('hub_company_id', companyId)
            .or('overall_status.is.null,overall_status.neq.completed');

          if (fallbackError) {
            console.error('Erro no fallback ao buscar setups incompletos:', fallbackError);
            return;
          }

          const incompleteMap: Record<string, { setupId: string; overallStatus: string }> = {};
          setups?.forEach((setup: any) => {
            if (setup.instance_id) {
              incompleteMap[setup.instance_id] = {
                setupId: setup.id,
                overallStatus: setup.overall_status || 'not_started'
              };
            }
          });
          setIncompleteSetups(incompleteMap);
          return;
        }

        // Construir mapa de setups incompletos a partir da view
        const incompleteMap: Record<string, { setupId: string; overallStatus: string }> = {};
        incompleteSetupsData?.forEach((item: any) => {
          if (item.instance_id) {
            incompleteMap[item.instance_id] = {
              setupId: item.setup_id,
              overallStatus: item.overall_status || 'not_started'
            };
          }
        });

        setIncompleteSetups(incompleteMap);
        console.log('[WhatsAppConfig] ✅ Setups incompletos carregados do banco:', {
          total: incompleteSetupsData?.length || 0,
          map: incompleteMap,
          rawData: incompleteSetupsData,
          instanceIds: Object.keys(incompleteMap)
        });
      } catch (error) {
        console.error('[WhatsAppConfig] ❌ Erro ao carregar setups incompletos:', error);
      }
    };

    loadIncompleteSetups();
  }, [integrations, companyId]);

  // Removido auto-seleção: a seção de configuração só aparece quando o usuário seleciona explicitamente uma instância

  // Sincronizar configuração com dados da integração selecionada
  useEffect(() => {
    const integration = integrations?.find(i => i.id === selectedId);
    if (integration) {
      console.log('🔄 Sincronizando config com integração:', {
        id: integration.id,
        hub_company_id: (integration as any).hub_company_id,
        scope_set_id: (integration as any).scope_set_id,
        is_global: (integration as any).is_global,
        effective_scope: (integration as any).effective_scope,
      });
      
      setConfig(prev => ({
        ...prev,
        instance_name: integration.instance_name || prev.instance_name,
        api_key: (integration as any).instance_key || prev.api_key,
        api_url: integration.api_url || prev.api_url || 'https://api.chatprospero.com.br',
        webhook_url: prev.webhook_url || '',
        auto_reply: integration.auto_reply ?? prev.auto_reply,
        auto_reply_message: integration.auto_reply_message || prev.auto_reply_message,
        business_hours_enabled: integration.business_hours_enabled ?? prev.business_hours_enabled,
        business_hours_start: integration.business_hours_start || prev.business_hours_start,
        business_hours_end: integration.business_hours_end || prev.business_hours_end,
        // Sistema Novo de Multi-Tenancy - sempre atualizar do banco
        hub_company_id: (integration as any).hub_company_id ?? null,
        scope_set_id: (integration as any).scope_set_id ?? null,
        is_global: (integration as any).is_global !== undefined ? (integration as any).is_global : true,
        effective_scope: (integration as any).effective_scope || 'global',
        is_connected: integration.is_connected ?? prev.is_connected,
      }));
    }
  }, [selectedId, integrations]);

  // Carregar Settings e Webhooks do banco
  useEffect(() => {
    const loadSettingsAndWebhooks = async () => {
      if (!selectedId || selectedId === 'new') {
        // Limpar dados quando não há instância selecionada
        setContactsData(null);
        setMessagesData(null);
        setSetupId(null);
        setN8nWebhookUrl(null);
        setSetupStepCreateData(null);
        setWebhookConfig({ url: '', byEvents: false, base64: true, events: ['MESSAGES_UPSERT'] });
        setEvolutionSettings({
          reject_call: true,
          msg_call: 'Desculpe, não atendemos chamadas por aqui.',
          groups_ignore: true,
          always_online: true,
          read_messages: false,
          read_status: false,
          sync_full_history: true,
        });
        setIsLoadingSettings(false);
        return;
      }

      setIsLoadingSettings(true);
      
      // Limpar dados anteriores antes de carregar novos
      setContactsData(null);
      setMessagesData(null);
      
      try {
        // Buscar setup da instância selecionada para carregar instance_key (hash)
        const { data: setupData, error } = await supabase
          .schema('mod_attendance')
          .from(TABLES.ATTENDANCE_N8N_SETUPS)
          .select('id, n8n_webhook_url, step_create_data, step_settings_data, step_webhooks_data, step_contacts_data, step_messages_data, step_contacts_total, step_contacts_imported, step_messages_total, step_messages_imported, step_contacts_status, step_messages_status, step_connect_status')
          .eq('instance_id', selectedId)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') {
          console.error('Erro ao carregar settings:', error);
          return;
        }

        // Salvar setup_id e webhook_url para uso nas importações
        if (setupData) {
          setSetupId(setupData.id);
          
          // ✅ CORREÇÃO: Verificar se a URL é do Supabase Functions e corrigir
          let webhookUrl = setupData.n8n_webhook_url;
          
          // Se não há URL no banco ou é uma URL incorreta (Supabase Functions), buscar/corrigir
          if (!webhookUrl || (webhookUrl && webhookUrl.includes('supabase.co/functions/v1/whatsapp-webhook'))) {
            if (webhookUrl && webhookUrl.includes('supabase.co/functions/v1/whatsapp-webhook')) {
              console.warn('[loadSettingsAndWebhooks] ⚠️ URL incorreta detectada (Supabase Functions), corrigindo...');
            } else {
              console.warn('[loadSettingsAndWebhooks] ⚠️ URL do webhook N8N não encontrada no banco, buscando...');
            }
            
            // Obter URL correta do N8N
            try {
              const correctUrl = await getWebhookUrl();
              webhookUrl = correctUrl;
              
              // Atualizar no banco
              await supabase
                .schema('mod_attendance')
                .from(TABLES.ATTENDANCE_N8N_SETUPS)
                .update({ n8n_webhook_url: correctUrl })
                .eq('id', setupData.id);
              
              console.log('[loadSettingsAndWebhooks] ✅ URL do webhook N8N obtida e salva:', correctUrl.substring(0, 100));
            } catch (urlError) {
              console.error('[loadSettingsAndWebhooks] ❌ Erro ao obter URL do N8N:', urlError);
              // Continuar mesmo sem URL - o botão ficará desabilitado e mostrará mensagem apropriada
            }
          }
          
          setN8nWebhookUrl(webhookUrl);
          setSetupStepCreateData(setupData.step_create_data);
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

        // Carregar dados de Contatos da tabela dedicada - APENAS da instância selecionada
        if (selectedId && setupData) {
          const contactsResult = await getContactsByInstance(selectedId, {
            activeOnly: false, // Carregar todos para estatísticas completas
            // ✅ REMOVIDO limit: 1000 - carregar TODOS os contatos
          });
          
          if (contactsResult.data && contactsResult.data.length > 0) {
            // Verificar se os contatos pertencem à instância selecionada
            const validContacts = contactsResult.data.filter((c: any) => c.instance_id === selectedId);
            
            setContactsData({
              contacts: validContacts,
              total: setupData.step_contacts_total || contactsResult.count || validContacts.length,
              imported: setupData.step_contacts_imported || validContacts.length,
              status: setupData.step_contacts_status || 'pending',
            });
          } else if (setupData?.step_contacts_total || setupData?.step_contacts_status) {
            // Fallback: apenas metadados do setup (sem contatos ainda)
            setContactsData({
              contacts: [],
              total: setupData.step_contacts_total || 0,
              imported: setupData.step_contacts_imported || 0,
              status: setupData.step_contacts_status || 'pending',
            });
          } else {
            // Sem dados de contatos para esta instância
            setContactsData(null);
          }
        } else {
          setContactsData(null);
        }

        // Carregar dados de Mensagens
        if (setupData?.step_messages_data) {
          // Verificar se o status 'processing' é válido
          // Se está como 'processing' mas não há progresso (total e imported são 0),
          // provavelmente é um status órfão de uma importação interrompida
          let messagesStatus = setupData.step_messages_status || 'pending';
          const messagesTotal = setupData.step_messages_total || 0;
          const messagesImported = setupData.step_messages_imported || 0;
          
          // Se está como 'processing' mas não há progresso e não há mensagens,
          // resetar para 'pending' (status órfão de importação interrompida)
          // Também verifica se step_messages_data está vazio ou não tem dados válidos
          const hasNoData = messagesTotal === 0 && messagesImported === 0;
          const hasEmptyData = !setupData.step_messages_data || 
                              (typeof setupData.step_messages_data === 'object' && 
                               Object.keys(setupData.step_messages_data).length === 0);
          
          if (messagesStatus === 'processing' && hasNoData && setupData.id) {
            console.warn('[WhatsAppConfig] Status "processing" órfão detectado, resetando para "pending"', {
              messagesTotal,
              messagesImported,
              hasEmptyData,
            });
            messagesStatus = 'pending';
            
            // Atualizar no banco para evitar que apareça novamente
            try {
              await supabase
                .schema('mod_attendance')
                .from('n8n_setups')
                .update({
                  step_messages_status: 'pending',
                })
                .eq('id', setupData.id);
            } catch (updateError) {
              console.error('[WhatsAppConfig] Erro ao atualizar status órfão:', updateError);
            }
          }
          
          setMessagesData({
            total: messagesTotal,
            imported: messagesImported,
            status: messagesStatus,
          });
        } else {
          setMessagesData(null);
        }

        // Resetar dados se não houver setup
        if (!setupData) {
          setContactsData(null);
          setMessagesData(null);
          setSetupId(null);
          setN8nWebhookUrl(null);
          setSetupStepCreateData(null);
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

  // Função para salvar apenas configurações de escopo
  const handleSaveScope = async () => {
    if (!selectedId || selectedId === 'new') {
      toast.error('Selecione uma instância primeiro');
      return;
    }

    try {
      // Preparar dados de escopo (sem o id, que será usado no .eq())
      const scopeConfig: any = {
        is_global: config.is_global,
        effective_scope: config.effective_scope,
        updated_at: new Date().toISOString(), // Atualizar timestamp manualmente
      };

      // Se is_global é true, limpar os outros campos
      if (scopeConfig.is_global) {
        scopeConfig.hub_company_id = null; // Agora pode ser NULL
        scopeConfig.scope_set_id = null;
        scopeConfig.effective_scope = 'global';
      } else {
        // Quando não é global, incluir hub_company_id e scope_set_id conforme selecionado
        scopeConfig.hub_company_id = config.hub_company_id || null;
        scopeConfig.scope_set_id = config.scope_set_id || null;
      }

      console.log('💾 Salvando escopo:', { selectedId, scopeConfig });

      // Atualizar diretamente no banco
      const { data, error } = await supabase
        .schema('mod_attendance')
        .from(TABLES.ATTENDANCE_INSTANCES)
        .update(scopeConfig)
        .eq('id', selectedId)
        .select()
        .single();

      if (error) {
        console.error('❌ Erro ao salvar escopo:', error);
        throw error;
      }

      console.log('✅ Escopo salvo com sucesso:', data);

      // Atualizar estado local IMEDIATAMENTE com os dados retornados do banco
      // Isso evita que o useEffect sobrescreva com dados antigos
      setConfig(prev => ({
        ...prev,
        hub_company_id: data.hub_company_id || null,
        scope_set_id: data.scope_set_id || null,
        is_global: data.is_global ?? true,
        effective_scope: data.effective_scope || 'global',
      }));

      console.log('🔄 Estado atualizado IMEDIATAMENTE:', {
        hub_company_id: data.hub_company_id,
        scope_set_id: data.scope_set_id,
        is_global: data.is_global,
        effective_scope: data.effective_scope,
      });

      // Atualizar cache do React Query com os dados retornados
      queryClient.setQueryData(['whatsapp-instances'], (oldData: any) => {
        if (!oldData) return oldData;
        return oldData.map((item: any) => 
          item.id === selectedId 
            ? { ...item, ...data }
            : item
        );
      });

      // Invalidar e refetch em background (não aguardar)
      queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });

      toast.success('Configurações de escopo salvas com sucesso!');
    } catch (error: any) {
      console.error('❌ Erro ao salvar escopo:', error);
      const errorMessage = error?.message || error?.details || 'Erro ao salvar configurações de escopo';
      toast.error(errorMessage);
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
        webhook_url: config.webhook_url || await getWebhookUrl(), // Usar URL padrão se não fornecida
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
        .schema('mod_attendance')
        .from(TABLES.ATTENDANCE_N8N_SETUPS)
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
        .schema('mod_attendance')
        .from(TABLES.ATTENDANCE_N8N_SETUPS)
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
        .schema('mod_attendance')
        .from('n8n_setups')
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
        .schema('mod_attendance')
        .from(TABLES.ATTENDANCE_N8N_SETUPS)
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

  // Função para importar contatos
  const handleImportContacts = async () => {
    // Validação detalhada com logs
    console.log('[handleImportContacts] 🔍 Validando configuração:', {
      setupId: !!setupId,
      n8nWebhookUrl: !!n8nWebhookUrl,
      n8nWebhookUrlValue: n8nWebhookUrl?.substring(0, 100) || 'null',
      selectedId: !!selectedId,
      userId: !!userId,
      companyId: !!companyId,
    });

    if (!setupId) {
      console.error('[handleImportContacts] ❌ setupId ausente');
      toast.error('ID do setup não encontrado. Tente recarregar a página.');
      return;
    }

    // Variável local para armazenar a URL do webhook (pode ser atualizada durante validação)
    let finalWebhookUrl = n8nWebhookUrl;

    if (!finalWebhookUrl || finalWebhookUrl.trim() === '') {
      console.error('[handleImportContacts] ❌ n8nWebhookUrl ausente ou vazio');
      
      // Tentar buscar do banco novamente
      const { data: setupData, error: setupError } = await supabase
        .schema('mod_attendance')
        .from(TABLES.ATTENDANCE_N8N_SETUPS)
        .select('n8n_webhook_url')
        .eq('id', setupId)
        .maybeSingle();

      if (setupError) {
        console.error('[handleImportContacts] ❌ Erro ao buscar webhook URL:', setupError);
        toast.error('Erro ao buscar URL do webhook. Verifique as configurações.');
        return;
      }

      if (setupData?.n8n_webhook_url) {
        let webhookUrl = setupData.n8n_webhook_url;
        
        // ✅ CORREÇÃO: Verificar se a URL é do Supabase Functions e corrigir
        if (webhookUrl.includes('supabase.co/functions/v1/whatsapp-webhook')) {
          console.warn('[handleImportContacts] ⚠️ URL incorreta detectada (Supabase Functions), corrigindo...');
          webhookUrl = await getWebhookUrl();
          
          // Atualizar no banco
          await supabase
            .schema('mod_attendance')
            .from(TABLES.ATTENDANCE_N8N_SETUPS)
            .update({ n8n_webhook_url: webhookUrl })
            .eq('id', setupId);
          
          console.log('[handleImportContacts] ✅ URL corrigida:', webhookUrl.substring(0, 100));
        }
        
        console.log('[handleImportContacts] ✅ Webhook URL encontrada no banco:', webhookUrl.substring(0, 100));
        finalWebhookUrl = webhookUrl;
        setN8nWebhookUrl(finalWebhookUrl);
      } else {
        // Tentar obter URL do N8N (não gerar Supabase Functions)
        try {
          const n8nUrl = await getWebhookUrl();
          console.log('[handleImportContacts] ✅ URL do N8N obtida:', n8nUrl.substring(0, 100));
          finalWebhookUrl = n8nUrl;
          setN8nWebhookUrl(finalWebhookUrl);
          
          // Atualizar no banco para não precisar buscar novamente
          await supabase
            .schema('mod_attendance')
            .from(TABLES.ATTENDANCE_N8N_SETUPS)
            .update({ n8n_webhook_url: finalWebhookUrl })
            .eq('id', setupId);
        } catch (urlError) {
          console.error('[handleImportContacts] ❌ Erro ao obter URL do N8N:', urlError);
          toast.error('URL do webhook N8N não configurada. Configure VITE_N8N_WEBHOOK_URL no .env ou nas configurações do sistema.');
          return;
        }
      }
    }

    if (!selectedId) {
      console.error('[handleImportContacts] ❌ selectedId ausente');
      toast.error('Nenhuma instância selecionada.');
      return;
    }

    if (!userId) {
      console.error('[handleImportContacts] ❌ userId ausente');
      toast.error('Usuário não identificado. Faça login novamente.');
      return;
    }

    if (!companyId) {
      console.error('[handleImportContacts] ❌ companyId ausente');
      toast.error('Empresa não identificada. Verifique as configurações.');
      return;
    }

    // Validação final da URL
    if (!finalWebhookUrl || finalWebhookUrl.trim() === '') {
      console.error('[handleImportContacts] ❌ finalWebhookUrl ainda está vazia após tentativas');
      toast.error('URL do webhook N8N não configurada. Configure nas configurações do sistema.');
      return;
    }

    // Verificar se a instância está conectada
    const { data: setupCheck } = await supabase
      .schema('mod_attendance')
      .from(TABLES.ATTENDANCE_N8N_SETUPS)
      .select('step_connect_status')
      .eq('id', setupId)
      .maybeSingle();

    if (setupCheck?.step_connect_status !== 'completed') {
      toast.error('A instância precisa estar conectada antes de importar contatos.');
      return;
    }

    setIsImportingContacts(true);
    try {
      console.log('[handleImportContacts] 🚀 Iniciando importação de contatos:', {
        setupId,
        webhookUrl: finalWebhookUrl?.substring(0, 100),
        instanceId: selectedId,
        instanceName: setupStepCreateData?.instance_name || config.instance_name,
      });

      const result = await executeSetupStep(
        setupId,
        'import_contacts', // Usar 'import_contacts' que será mapeado para 'find_contacts' no serviço
        finalWebhookUrl, // Usar URL validada
        {
          instance_id: selectedId,
          instance_name: setupStepCreateData?.instance_name || config.instance_name,
          hub_company_id: companyId, // ✅ Usar hub_company_id
          data: {
            instance_name: setupStepCreateData?.instance_name || config.instance_name,
            hub_company_id: companyId, // ✅ Usar hub_company_id
            action_type: 'find_contacts',
            import_all: true,
          },
        },
        userId
      );

      if (result.success && result.data) {
        const totalContacts = result.data.total || 0;
        const imported = result.data.imported || 0;
        const updatedCount = result.data.updated || 0;
        const addedCount = result.data.added || 0;
        const deletedCount = result.data.deleted || 0;
        const reactivatedCount = result.data.reactivated || 0;
        
        // Recarregar contatos da tabela dedicada
        if (selectedId) {
          const contactsResult = await getContactsByInstance(selectedId, {
            activeOnly: true,
            // ✅ REMOVIDO limit: 1000 - carregar TODOS os contatos
          });
          
          if (contactsResult.data) {
            const isReimport = contactsData && contactsData.contacts && contactsData.contacts.length > 0;
            
            setContactsData({
              contacts: contactsResult.data,
              total: totalContacts,
              imported: imported,
              status: 'completed',
            });

            // Mensagem diferente para primeira importação vs reimportação
            let message = '';
            if (isReimport) {
              const parts = [];
              if (updatedCount > 0) parts.push(`${updatedCount} atualizados`);
              if (addedCount > 0) parts.push(`${addedCount} novos adicionados`);
              if (reactivatedCount > 0) parts.push(`${reactivatedCount} reativados`);
              if (deletedCount > 0) parts.push(`${deletedCount} marcados como inativos`);
              message = `Contatos atualizados! ${parts.join(', ')}. Total: ${imported} contatos ativos.`;
            } else {
              message = `${totalContacts} contatos foram encontrados e ${imported} foram importados.`;
            }
            
            toast.success(message);
          }
        }
        
        // Recarregar dados da tabela dedicada
        setTimeout(async () => {
          if (selectedId) {
            const contactsResult = await getContactsByInstance(selectedId, {
              activeOnly: true,
              // ✅ REMOVIDO limit: 1000 - carregar TODOS os contatos
            });
            
            const { data: setupData } = await supabase
              .schema('mod_attendance')
              .from(TABLES.ATTENDANCE_N8N_SETUPS)
              .select('step_contacts_total, step_contacts_imported, step_contacts_status')
              .eq('id', setupId)
              .maybeSingle();
            
            if (contactsResult.data) {
              setContactsData({
                contacts: contactsResult.data,
                total: setupData?.step_contacts_total || contactsResult.count || contactsResult.data.length,
                imported: setupData?.step_contacts_imported || contactsResult.count || contactsResult.data.length,
                status: setupData?.step_contacts_status || 'pending',
              });
            }
          }
        }, 1000);
      } else {
        toast.error(result.error || 'Erro ao importar contatos');
      }
    } catch (error: any) {
      console.error('[WhatsAppIntegrationConfig] ❌ Erro ao importar contatos:', {
        error: error.message,
        stack: error.stack,
        originalError: error.originalError,
        details: error.details,
      });
      
      // Mensagem de erro mais detalhada
      let errorMessage = error.message || 'Erro ao importar contatos';
      
      // Se for erro de rede, adicionar dicas
      if (error.message?.includes('Failed to fetch') || error.message?.includes('conectar')) {
        errorMessage += '\n\nVerifique:\n- Se a URL do webhook N8N está correta\n- Se o servidor N8N está acessível\n- Se há problemas de rede ou firewall';
      }
      
      toast.error(errorMessage, {
        duration: 8000, // Mostrar por mais tempo para erros importantes
      });
    } finally {
      setIsImportingContacts(false);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!userId) return;

    setIsDeleting(true);
    try {
      const result = await deleteContact(contactId, userId);
      
      if (result.success) {
        toast.success('Contato excluído com sucesso.');
        setDeleteDialogOpen(false);
        setContactToDelete(null);
        
        // Recarregar contatos
        if (selectedId) {
          const contactsResult = await getContactsByInstance(selectedId, {
            activeOnly: true,
            // ✅ REMOVIDO limit: 1000 - carregar TODOS os contatos
          });
          
          if (contactsResult.data) {
            const { data: setupData } = await supabase
              .schema('mod_attendance')
              .from(TABLES.ATTENDANCE_N8N_SETUPS)
              .select('step_contacts_total, step_contacts_imported, step_contacts_status')
              .eq('instance_id', selectedId)
              .maybeSingle();
            
            setContactsData({
              contacts: contactsResult.data,
              total: setupData?.step_contacts_total || contactsResult.count || contactsResult.data.length,
              imported: setupData?.step_contacts_imported || contactsResult.count || contactsResult.data.length,
              status: setupData?.step_contacts_status || 'pending',
            });
          }
        }
      } else {
        toast.error(result.error || 'Erro ao excluir contato');
      }
    } catch (error: any) {
      console.error('Erro ao excluir contato:', error);
      toast.error(error.message || 'Erro ao excluir contato');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!selectedId || !userId) return;

    setIsDeleting(true);
    try {
      const result = await deleteAllContactsFromInstance(selectedId, userId);
      
      if (result.success) {
        toast.success(`${result.deletedCount || 0} contatos foram excluídos com sucesso.`);
        setDeleteAllDialogOpen(false);
        
        // Limpar lista
        setContactsData({
          contacts: [],
          total: contactsData?.total || 0,
          imported: 0,
          status: contactsData?.status || 'pending',
        });
      } else {
        toast.error(result.error || 'Erro ao excluir contatos');
      }
    } catch (error: any) {
      console.error('Erro ao excluir todos os contatos:', error);
      toast.error(error.message || 'Erro ao excluir contatos');
    } finally {
      setIsDeleting(false);
    }
  };

  // Função para importar mensagens
  const handleImportMessages = async () => {
    console.log('🚀 [WhatsAppConfig] IMPORTAR MENSAGENS clicado!', {
      setupId,
      n8nWebhookUrl,
      selectedId,
      userId,
      companyId,
    });
    
    if (!setupId || !n8nWebhookUrl || !selectedId || !userId || !companyId) {
      toast.error('Configuração incompleta. Verifique se a instância está configurada.');
      return;
    }

    setIsImportingMessages(true);
    
    try {
      console.log('[WhatsAppConfig] Resetando status...');
      
      // Resetar status para permitir reimportação
      await supabase
        .schema('mod_attendance')
        .from(TABLES.ATTENDANCE_N8N_SETUPS)
        .update({
          step_messages_status: 'processing',
          step_messages_imported: 0,
          step_messages_total: 0,
          step_messages_error: null,
        })
        .eq('id', setupId);

      toast.info('Buscando mensagens paginadas...');

      // Obter TODAS as configurações do Supabase disponíveis usando helper
      const supabaseConfig = await getAllSupabaseCredentials();

      console.log('[WhatsAppConfig] 📦 Configurações Supabase preparadas:', {
        url: supabaseConfig.url,
        project_ref: supabaseConfig.project_ref,
        project_id: supabaseConfig.project_id,
        rest_url: supabaseConfig.rest_url,
        meta_url: supabaseConfig.meta_url,
        has_key: !!supabaseConfig.key,
        has_service_role: !!supabaseConfig.service_role_key,
        has_access_token: !!supabaseConfig.access_token,
        has_database_password: !!supabaseConfig.database_password,
      });

      // PAGINAÇÃO: Buscar todas as páginas
      let allMessages: any[] = [];
      let currentPage = 1;
      let totalPages = 1;
      let hasNextPage = true;

      console.log('[WhatsAppConfig] 🔄 Iniciando loop de paginação...');

      while (hasNextPage) {
        console.log('[WhatsAppConfig] 📄 Buscando página', currentPage);
        
        const result = await executeSetupStep(
          setupId,
          'import_messages',
          n8nWebhookUrl,
          {
            instance_id: selectedId,
            instance_name: setupStepCreateData?.instance_name || config.instance_name,
            company_id: companyId,
            data: {
              instance_name: setupStepCreateData?.instance_name || config.instance_name,
              company_id: companyId,
              import_media: true,
              page: currentPage,
              // Adicionar TODAS as configurações do Supabase para o n8n salvar diretamente
              supabase: supabaseConfig as any, // Cast para any para incluir todos os campos
            },
          },
          userId
        );

        if (!result.success) {
          throw new Error(result.error || `Falha ao buscar página ${currentPage}`);
        }

        // DEBUG: Ver resposta do N8N
        console.log('[WhatsAppConfig] Resposta N8N página', currentPage, ':', {
          success: result.success,
          has_data: !!result.data,
          data_is_array: Array.isArray(result.data),
          data_keys: result.data ? Object.keys(result.data) : [],
          messages_count: Array.isArray(result.data?.messages) ? result.data.messages.length : 0,
          first_item: result.data?.[0],
        });

        // Extrair mensagens - N8N pode retornar data como array direto OU data.messages
        let pageMessages: any[] = [];
        
        if (Array.isArray(result.data)) {
          // N8N retornou array direto: { success: true, data: [...] }
          console.log('[WhatsAppConfig] ✓ Formato: data é array direto com', result.data.length, 'mensagens');
          pageMessages = result.data;
        } else if (Array.isArray(result.data?.messages)) {
          // N8N retornou objeto: { success: true, data: { messages: [...], pagination: {...} } }
          console.log('[WhatsAppConfig] ✓ Formato: data.messages com', result.data.messages.length, 'mensagens');
          pageMessages = result.data.messages;
        } else {
          console.log('[WhatsAppConfig] ⚠️ Formato desconhecido:', result.data);
          pageMessages = [];
        }

        // Verificar paginação nos campos ev__page_* das mensagens (EVOLUTION)
        const firstMessage = pageMessages[0];
        if (firstMessage) {
          // Ler com prefixo ev_ (2 underscores: ev__page_)
          const pageCurrent = firstMessage.ev__page_current || currentPage;
          const pageTotal = firstMessage.ev__page_total || 1;
          const pageInfo = firstMessage.ev__page_info || '';
          
          console.log('[WhatsAppConfig] 📋 Info de paginação nas mensagens:', {
            ev__page_current: pageCurrent,
            ev__page_total: pageTotal,
            ev__page_info: pageInfo,
          });
          
          // Atualizar total de páginas
          if (pageTotal > totalPages) {
            totalPages = pageTotal;
            console.log('[WhatsAppConfig] ✓ Total de páginas atualizado:', totalPages);
          }
          
          // Determinar se tem próxima página
          hasNextPage = pageCurrent < pageTotal;
          console.log('[WhatsAppConfig] ✓ has_next_page calculado:', hasNextPage, `(${pageCurrent} < ${pageTotal})`);
        } else if (pageMessages.length > 0) {
          // Sem info de paginação - continuar
          hasNextPage = true;
          console.log('[WhatsAppConfig] ⚠️ SEM info ev__page_* - continuando');
        } else {
          hasNextPage = false;
          console.log('[WhatsAppConfig] ⚠️ Página vazia - fim');
        }

        // Acumular mensagens
        if (pageMessages.length > 0) {
          allMessages = allMessages.concat(pageMessages);
          console.log('[WhatsAppConfig] ✓ Acumuladas:', allMessages.length, 'mensagens');
          
          const pageCurrent = firstMessage?.ev__page_current || currentPage;
          toast.info(`Página ${pageCurrent} de ${totalPages} - ${allMessages.length} mensagens carregadas`);
        } else {
          console.log('[WhatsAppConfig] 🛑 Página vazia - fim do loop');
          break;
        }

        console.log('[WhatsAppConfig] ➡️ Continuando para página', currentPage + 1);
        currentPage++;
      }

      if (allMessages.length === 0) {
        setMessagesData({
          total: 0,
          imported: 0,
          status: 'completed',
        });
        toast.info('Nenhuma mensagem encontrada.');
        return;
      }

      // Atualizar status para salvar mensagens
      setMessagesData({
        total: allMessages.length,
        imported: 0,
        status: 'processing',
      });

      toast.success(`${allMessages.length} mensagens encontradas em ${totalPages} página(s)! Salvando no banco...`);

      // Normalizar todas as mensagens
      const normalizedMessages = normalizeMessagesFromN8n(allMessages);

      // Salvar em lotes com callback de progresso
      const saveResult = await saveMessagesInBatches(
        normalizedMessages,
        selectedId,
        setupId,
        (progressData) => {
          setMessagesData({
            total: progressData.total,
            imported: progressData.current,
            status: progressData.status,
          });
        }
      );

      if (saveResult.success) {
        toast.success(`Importação concluída! ${normalizedMessages.length} mensagens importadas.`);
        
        setMessagesData({
          total: normalizedMessages.length,
          imported: normalizedMessages.length,
          status: 'completed',
        });
      } else {
        throw new Error(saveResult.error || 'Erro ao salvar mensagens');
      }
    } catch (error: any) {
      console.error('Erro ao importar mensagens:', error);
      toast.error(error.message || 'Erro ao importar mensagens');
    } finally {
      setIsImportingMessages(false);
    }
  };

  const handleTestConnection = async (integrationId?: string) => {
    const targetId = integrationId || selectedId;
    
    console.log('[handleTestConnection] 🔍 AUDITORIA COMPLETA:', {
      integrationId,
      selectedId,
      targetId,
      integrationsCount: integrations?.length || 0,
      integrationsIds: integrations?.map(i => ({ id: i.id, name: i.instance_name })) || [],
      isLoading,
      hasTargetId: !!targetId,
    });

    if (!targetId) {
      console.error('[handleTestConnection] ❌ targetId não encontrado!', {
        integrationId,
        selectedId,
      });
      toast.error('Selecione uma instância primeiro');
      return;
    }

    // Buscar a integração pelo ID
    const integration = integrations?.find(i => i.id === targetId);
    
    console.log('[handleTestConnection] 🔎 Resultado da busca:', {
      targetId,
      found: !!integration,
      integration: integration ? {
        id: integration.id,
        name: integration.instance_name,
        hasApiKey: !!integration.api_key,
        hasApiUrl: !!integration.api_url,
      } : null,
      allIntegrations: integrations?.map(i => ({
        id: i.id,
        name: i.instance_name,
        matches: i.id === targetId,
      })) || [],
    });

    if (!integration) {
      console.error('[handleTestConnection] ❌ Instância não encontrada no array!', {
        targetId,
        availableIds: integrations?.map(i => i.id) || [],
        integrationsCount: integrations?.length || 0,
        isLoading,
        selectedId,
        integrationId,
      });
      
      // FALLBACK: Tentar buscar diretamente do banco se não encontrou no array
      console.log('[handleTestConnection] 🔄 FALLBACK: Tentando buscar instância diretamente do banco...');
      try {
        const { data: directIntegration, error: dbError } = await supabase
          .schema('mod_attendance')
          .from(TABLES.ATTENDANCE_INSTANCES)
          .select('*')
          .eq('id', targetId)
          .maybeSingle();
        
        if (directIntegration && !dbError) {
          console.log('[handleTestConnection] ✅ Instância encontrada no banco (fallback)!', {
            id: directIntegration.id,
            name: directIntegration.instance_name,
          });
          
          // Criar objeto de integração a partir dos dados do banco
          const fallbackIntegration = {
            id: directIntegration.id,
            instance_name: directIntegration.instance_name,
            api_key: directIntegration.instance_key || directIntegration.api_key || config.api_key,
            api_url: directIntegration.api_url || config.api_url,
            is_connected: directIntegration.is_connected || false,
          };
          
          // Usar a integração do banco
          const integrationToUse = fallbackIntegration;
          
          // Validar campos obrigatórios
          if (!integrationToUse.api_key && !config.api_key) {
            toast.error('Instance Key não configurada');
            return;
          }
          
          if (!integrationToUse.api_url && !config.api_url) {
            toast.error('URL da API não configurada');
            return;
          }

          // Verificar se há setup e webhook configurado
          console.log('[handleTestConnection] 🔍 Verificando configuração (fallback):', {
            setupId,
            n8nWebhookUrl,
            hasSetupId: !!setupId,
            hasWebhookUrl: !!n8nWebhookUrl,
            selectedId: targetId,
            instanceName: integrationToUse.instance_name || config.instance_name,
            companyId,
            userId,
          });

          if (!setupId || !n8nWebhookUrl) {
            console.error('[handleTestConnection] ❌ Setup e webhook são obrigatórios!', {
              setupId,
              n8nWebhookUrl,
            });
            toast.error('Erro: Setup não configurado. É necessário criar o setup primeiro. Tente novamente.');
            setConnectionStatus('error');
            setIsConnecting(null);
            return;
          }

          // Continuar com webhook usando dados do banco
          if (!userId || !companyId) {
            console.error('[handleTestConnection] ❌ userId ou companyId não encontrado!');
            toast.error('Erro: dados de usuário ou empresa não identificados');
            setConnectionStatus('error');
            setIsConnecting(null);
            return;
          }

          setConnectionStatus('testing');
          setIsConnecting(targetId);
          try {
            console.log('[handleTestConnection] 📤 Chamando executeSetupStep (fallback):', {
              setupId,
              action: 'connect',
              webhookUrl: n8nWebhookUrl?.substring(0, 50) + '...',
            });

            const result = await executeSetupStep(
              finalSetupId,
              'connect',
              finalN8nWebhookUrl,
              {
                instance_id: targetId,
                instance_name: integrationToUse.instance_name || config.instance_name,
                hub_company_id: companyId,
                data: {
                  instance_name: integrationToUse.instance_name || config.instance_name,
                  company_id: companyId,
                  action_type: 'instance_connect',
                },
              },
              userId
            );

            console.log('[handleTestConnection] 📥 Resposta do executeSetupStep (fallback):', {
              success: result.success,
              error: result.error,
              hasData: !!result.data,
            });

            if (result.success) {
              const { data: updatedSetup } = await supabase
                .schema('mod_attendance')
                .from(TABLES.ATTENDANCE_N8N_SETUPS)
                .select('step_connect_data, step_connect_status')
                .eq('id', finalSetupId)
                .maybeSingle();

              const connectionStatus = updatedSetup?.step_connect_data?.status || updatedSetup?.step_connect_status;
              
              if (connectionStatus === 'connected' || connectionStatus === 'open') {
                setConnectionStatus('connected');
                toast.success('Conexão testada com sucesso!');
                setConnectionLogs(prev => ({ ...prev, [targetId]: { error: '', timestamp: new Date() } }));
              } else {
                setConnectionStatus('error');
                toast.error(`Status da conexão: ${connectionStatus || 'desconectado'}`);
                setConnectionLogs(prev => ({ 
                  ...prev, 
                  [targetId]: { 
                    error: `Status: ${connectionStatus || 'desconectado'}`, 
                    timestamp: new Date() 
                  } 
                }));
              }
            } else {
              setConnectionStatus('error');
              toast.error(result.error || 'Erro ao testar conexão via webhook');
              setConnectionLogs(prev => ({ 
                ...prev, 
                [targetId]: { 
                  error: result.error || 'Erro ao executar teste', 
                  timestamp: new Date() 
                } 
              }));
            }
          } catch (error: any) {
            console.error('[handleTestConnection] ❌ Erro ao executar setup step (fallback):', error);
            setConnectionStatus('error');
            toast.error(error?.message || 'Erro ao testar conexão');
            setConnectionLogs(prev => ({ 
              ...prev, 
              [targetId]: { 
                error: error?.message || 'Erro ao executar teste', 
                timestamp: new Date() 
              } 
            }));
          } finally {
            setIsConnecting(null);
          }
          return;
        } else {
          console.error('[handleTestConnection] ❌ Instância não encontrada nem no banco!', {
            targetId,
            dbError,
          });
        }
      } catch (dbError) {
        console.error('[handleTestConnection] ❌ Erro ao buscar do banco:', dbError);
      }
      
      toast.error(`Instância não encontrada. ID: ${targetId}. Total no array: ${integrations?.length || 0}. Carregando: ${isLoading ? 'Sim' : 'Não'}`);
      return;
    }

    // Validar campos obrigatórios antes de testar
    if (!integration.api_key && !(integration as any).instance_key) {
      toast.error('Instance Key não configurada');
      return;
    }
    
    if (!integration.api_url) {
      toast.error('URL da API não configurada');
      return;
    }

    // Verificar se há setup e webhook configurado
    console.log('[handleTestConnection] 🔍 Verificando configuração:', {
      setupId,
      n8nWebhookUrl,
      hasSetupId: !!setupId,
      hasWebhookUrl: !!n8nWebhookUrl,
      selectedId: targetId,
      instanceName: integration.instance_name || config.instance_name,
      companyId,
      userId,
    });

    // Se não há setup, tentar criar ou buscar
    let finalSetupId = setupId;
    let finalN8nWebhookUrl = n8nWebhookUrl;

    if (!finalSetupId || !finalN8nWebhookUrl) {
      console.log('[handleTestConnection] 🔄 Setup não encontrado, tentando criar ou buscar...');
      
      // Buscar setup existente
      const { data: existingSetup, error: setupError } = await supabase
        .schema('mod_attendance')
        .from(TABLES.ATTENDANCE_N8N_SETUPS)
        .select('id, n8n_webhook_url')
        .eq('instance_id', targetId)
        .maybeSingle();

      if (existingSetup && !setupError) {
        console.log('[handleTestConnection] ✅ Setup encontrado no banco:', {
          setupId: existingSetup.id,
          hasWebhookUrl: !!existingSetup.n8n_webhook_url,
        });
        finalSetupId = existingSetup.id;
        
        // ✅ CORREÇÃO: Verificar se a URL é do Supabase Functions e corrigir
        let webhookUrl = existingSetup.n8n_webhook_url;
        if (webhookUrl && webhookUrl.includes('supabase.co/functions/v1/whatsapp-webhook')) {
          console.warn('[handleTestConnection] ⚠️ URL incorreta detectada (Supabase Functions), corrigindo...');
          webhookUrl = await getWebhookUrl();
          
          // Atualizar no banco
          await supabase
            .schema('mod_attendance')
            .from(TABLES.ATTENDANCE_N8N_SETUPS)
            .update({ n8n_webhook_url: webhookUrl })
            .eq('id', existingSetup.id);
          
          console.log('[handleTestConnection] ✅ URL corrigida:', webhookUrl.substring(0, 100));
        }
        
        finalN8nWebhookUrl = webhookUrl;
        setSetupId(finalSetupId);
        setN8nWebhookUrl(finalN8nWebhookUrl);
      } else if (!userId || !companyId) {
        console.error('[handleTestConnection] ❌ Não é possível criar setup: userId ou companyId ausente');
        toast.error('Erro: dados de usuário ou empresa não identificados. Não é possível criar setup.');
        return;
      } else {
        // Criar novo setup
        console.log('[handleTestConnection] 🆕 Criando novo setup...');
        try {
          // Obter URL do N8N (não gerar Supabase Functions)
          const n8nWebhookUrl = await getWebhookUrl();
          console.log('[handleTestConnection] ✅ Usando URL do N8N:', n8nWebhookUrl.substring(0, 100));
          const newSetupId = await createSetupProcess(
            targetId,
            companyId,
            n8nWebhookUrl, // ✅ Usar URL do N8N
            userId
          );
          
          console.log('[handleTestConnection] ✅ Setup criado:', {
            setupId: newSetupId,
            webhookUrl: n8nWebhookUrl,
          });
          
          finalSetupId = newSetupId;
          finalN8nWebhookUrl = n8nWebhookUrl;
          setSetupId(finalSetupId);
          setN8nWebhookUrl(finalN8nWebhookUrl);
        } catch (createError: any) {
          console.error('[handleTestConnection] ❌ Erro ao criar setup:', createError);
          toast.error(`Erro ao criar setup: ${createError?.message || 'Erro desconhecido'}`);
          return;
        }
      }
    }

    // Se ainda não há setup após tentar criar, ERRO - não usar fallback
    if (!finalSetupId || !finalN8nWebhookUrl) {
      console.error('[handleTestConnection] ❌ Setup e webhook são obrigatórios!', {
        finalSetupId,
        finalN8nWebhookUrl,
      });
      toast.error('Erro: Setup não configurado. É necessário criar o setup primeiro. Tente novamente.');
      setConnectionStatus('error');
      setIsConnecting(null);
      return;
    }

    // Usar webhook do N8N para testar conexão
    console.log('[handleTestConnection] 🚀 Enviando requisição para webhook N8N:', {
      setupId: finalSetupId,
      webhookUrl: finalN8nWebhookUrl,
      step: 'connect',
      instanceId: targetId,
      instanceName: integration.instance_name || config.instance_name,
      actionType: 'instance_connect',
      hub_company_id: companyId,
      userId,
    });

    if (!userId) {
      console.error('[handleTestConnection] ❌ userId não encontrado!');
      toast.error('Erro: usuário não identificado');
      setConnectionStatus('error');
      setIsConnecting(null);
      return;
    }

    if (!companyId) {
      console.error('[handleTestConnection] ❌ companyId não encontrado!');
      toast.error('Erro: empresa não identificada');
      setConnectionStatus('error');
      setIsConnecting(null);
      return;
    }

    setConnectionStatus('testing');
    setIsConnecting(targetId);
    try {
      console.log('[handleTestConnection] 📤 Chamando executeSetupStep com:', {
        setupId: finalSetupId,
        action: 'connect',
        webhookUrl: finalN8nWebhookUrl?.substring(0, 50) + '...',
        payloadData: {
          instance_id: targetId,
          instance_name: integration.instance_name || config.instance_name,
          hub_company_id: companyId,
        },
      });

      const result = await executeSetupStep(
        finalSetupId,
        'connect',
        finalN8nWebhookUrl,
        {
          instance_id: targetId,
          instance_name: integration.instance_name || config.instance_name,
          hub_company_id: companyId, // ✅ Usar hub_company_id conforme esperado pelo executeSetupStep
          data: {
            instance_name: integration.instance_name || config.instance_name,
            company_id: companyId,
            action_type: 'instance_connect', // Verificar status da conexão
          },
        },
        userId
      );

      console.log('[handleTestConnection] 📥 Resposta do executeSetupStep:', {
        success: result.success,
        error: result.error,
        hasData: !!result.data,
        dataKeys: result.data ? Object.keys(result.data) : [],
      });

      if (result.success) {
        // Buscar status atualizado do setup
        const { data: updatedSetup } = await supabase
          .schema('mod_attendance')
          .from(TABLES.ATTENDANCE_N8N_SETUPS)
          .select('step_connect_data, step_connect_status')
          .eq('id', finalSetupId)
          .maybeSingle();

        const connectionStatus = updatedSetup?.step_connect_data?.status || updatedSetup?.step_connect_status;
        
        if (connectionStatus === 'connected' || connectionStatus === 'open') {
          setConnectionStatus('connected');
          toast.success('Conexão testada com sucesso!');
          setConnectionLogs(prev => ({ ...prev, [targetId]: { error: '', timestamp: new Date() } }));
        } else {
          setConnectionStatus('error');
          toast.error(`Status da conexão: ${connectionStatus || 'desconectado'}`);
          setConnectionLogs(prev => ({ 
            ...prev, 
            [targetId]: { 
              error: `Status: ${connectionStatus || 'desconectado'}`, 
              timestamp: new Date() 
            } 
          }));
        }
      } else {
        setConnectionStatus('error');
        toast.error(result.error || 'Erro ao testar conexão via webhook');
        setConnectionLogs(prev => ({ 
          ...prev, 
          [targetId]: { 
            error: result.error || 'Erro ao executar teste', 
            timestamp: new Date() 
          } 
        }));
      }
    } catch (error: any) {
      setConnectionStatus('error');
      toast.error(error?.message || 'Erro ao testar conexão');
      setConnectionLogs(prev => ({ 
        ...prev, 
        [targetId]: { 
          error: error?.message || 'Erro ao executar teste', 
          timestamp: new Date() 
        } 
      }));
    } finally {
      setIsConnecting(null);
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
      {/* Header com Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total de Instâncias</p>
                <p className="text-2xl font-bold text-foreground">{integrations?.length || 0}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Phone className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Conectadas</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {integrations?.filter(i => i.is_connected).length || 0}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Desconectadas</p>
                <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                  {integrations?.filter(i => !i.is_connected).length || 0}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Instâncias */}
      <Card className="border-border/50 dark:border-border/30 bg-card dark:bg-card/50 shadow-sm overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent dark:from-primary/10 border-b border-border/40 p-4">
          <div className="flex items-center justify-between gap-3">
            {/* Seção de Título */}
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
                <Phone className="h-4.5 w-4.5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-lg font-semibold text-foreground">
                  Instâncias WhatsApp
                </CardTitle>
              </div>
            </div>
            
            {/* Seção de Botões de Ação */}
            <div className="flex gap-2 flex-shrink-0">
              <Button 
                onClick={() => handleModalOpenChange('import', true)}
                variant="outline"
                size="sm"
                className="gap-1.5 h-8"
              >
                <Copy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline text-xs">Importar</span>
              </Button>
              <Button 
                onClick={() => handleModalOpenChange('new', true)}
                size="sm"
                className="gap-1.5 h-8"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="text-xs">Nova</span>
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {integrations && integrations.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {integrations.map((integration) => (
                <div key={integration.id} className="group">
                  <Card className="border border-border/60 dark:border-border/40 rounded-xl overflow-hidden bg-gradient-to-br from-card to-card/50 dark:from-card/80 dark:to-card/40 hover:border-primary/40 dark:hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 h-full flex flex-col">
                    <CardContent className="p-5 flex flex-col flex-1">
                      {/* Header com Status Bar */}
                      <div className={`h-1.5 rounded-t-lg mb-4 ${
                        integration.is_connected 
                          ? 'bg-green-500' 
                          : connectionLogs[integration.id]
                            ? 'bg-red-500'
                            : 'bg-yellow-500'
                      }`} />
                      
                      {/* Top Section: Nome e Status */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          {/* Avatar/Ícone */}
                          <div className={`flex-shrink-0 w-14 h-14 rounded-xl flex items-center justify-center transition-colors shadow-sm ${
                            integration.is_connected 
                              ? 'bg-green-500/10 dark:bg-green-500/20 border-2 border-green-500/30' 
                              : connectionLogs[integration.id]
                                ? 'bg-red-500/10 dark:bg-red-500/20 border-2 border-red-500/30'
                                : 'bg-yellow-500/10 dark:bg-yellow-500/20 border-2 border-yellow-500/30'
                          }`}>
                            <Phone className={`h-7 w-7 ${
                              integration.is_connected 
                                ? 'text-green-600 dark:text-green-400' 
                                : connectionLogs[integration.id]
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-yellow-600 dark:text-yellow-400'
                            }`} />
                          </div>
                          
                          {/* Nome e Badges */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-bold text-lg text-foreground truncate">
                                {integration.instance_name}
                              </h3>
                              {integration.is_active === false && (
                                <Badge variant="outline" className="text-xs px-2 py-0.5 bg-muted/50">
                                  Inativo
                                </Badge>
                              )}
                            </div>
                            
                            {/* Status Badge Principal */}
                            <div className="mb-3">
                              <Badge 
                                variant={integration.is_connected ? "default" : connectionLogs[integration.id] ? "destructive" : "secondary"}
                                className={`text-xs font-semibold px-2.5 py-1 ${
                                  integration.is_connected 
                                    ? "bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 text-white border-0" 
                                    : connectionLogs[integration.id] 
                                      ? "bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white border-0" 
                                      : "bg-yellow-600 hover:bg-yellow-700 dark:bg-yellow-700 dark:hover:bg-yellow-600 text-white border-0"
                                }`}
                              >
                                {integration.is_connected ? (
                                  <>
                                    <CheckCircle className="h-3 w-3 mr-1.5" />
                                    Conectado
                                  </>
                                ) : connectionLogs[integration.id] ? (
                                  <>
                                    <AlertCircle className="h-3 w-3 mr-1.5" />
                                    Erro de Conexão
                                  </>
                                ) : (
                                  <>
                                    <AlertCircle className="h-3 w-3 mr-1.5" />
                                    Desconectado
                                  </>
                                )}
                              </Badge>
                              
                              {incompleteSetups[integration.id] && (
                                <Badge 
                                  variant="outline" 
                                  className="ml-2 text-xs px-2.5 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 border-yellow-300 dark:border-yellow-700"
                                >
                                  <AlertTriangle className="h-3 w-3 mr-1.5" />
                                  Setup Incompleto
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      {/* Informações Secundárias */}
                      <div className="space-y-2 mb-4 pb-4 border-b border-border/30">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Webhook className="h-4 w-4 flex-shrink-0" />
                          <span className="truncate font-mono text-xs">{integration.api_url}</span>
                        </div>
                        {integration.created_at && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4 flex-shrink-0" />
                            <span>Criado em {new Date(integration.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                          </div>
                        )}
                      </div>
                    
                    {/* Mensagem de Erro (se houver) */}
                    {connectionLogs[integration.id] && (
                      <div className="mb-4 p-3.5 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                          <p className="text-xs text-red-700 dark:text-red-300 leading-relaxed flex-1">
                            {connectionLogs[integration.id].error}
                          </p>
                        </div>
                      </div>
                    )}
                    
                      {/* Ações: Botões em Grid Responsivo */}
                      <div className="mt-auto pt-4 border-t border-border/30">
                        <div className="grid grid-cols-2 gap-2">
                          {/* Botão Principal de Ação */}
                          <Button
                            size="sm"
                            onClick={async () => {
                              // ✅ Determinar se há setup incompleto (mesma lógica do texto do botão)
                              const hasIncompleteSetup = incompleteSetups[integration.id] || (selectedId === integration.id && setupId);
                              const isEvolutionIncomplete = (integration as any).import_source === 'evolution' && 
                                                           ((integration as any).setup_completed === false || (integration as any).setup_completed === null);
                              
                              console.log('[WhatsAppConfig] 🔘 Botão clicado:', {
                                instanceId: integration.id,
                                instanceName: integration.instance_name,
                                hasIncompleteSetup,
                                isEvolutionIncomplete,
                                incompleteSetups: incompleteSetups[integration.id],
                                selectedId,
                                setupId,
                                import_source: (integration as any).import_source,
                                setup_completed: (integration as any).setup_completed
                              });
                              
                              // ✅ Se há setup incompleto detectado no estado, abrir dialog diretamente
                              if (hasIncompleteSetup) {
                                console.log('[WhatsAppConfig] ✅ Abrindo dialog de setup incompleto (do estado)');
                                setSetupDialogInstanceId(integration.id);
                                handleModalOpenChange('setup', true);
                                return;
                              }
                              
                              // ✅ Se é Evolution incompleta ou não está no estado, verificar diretamente na view
                              if (isEvolutionIncomplete || !hasIncompleteSetup) {
                                try {
                                  const { data: viewData, error: viewError } = await supabase
                                    .from('vw_whatsapp_incomplete_setups')
                                    .select('instance_id, setup_id, overall_status')
                                    .eq('instance_id', integration.id)
                                    .eq('hub_company_id', companyId)
                                    .maybeSingle();
                                  
                                  if (viewError) {
                                    console.error('[WhatsAppConfig] ❌ Erro ao buscar view:', viewError);
                                  }
                                  
                                  if (viewData) {
                                    console.log('[WhatsAppConfig] ✅ Setup encontrado na view:', viewData);
                                    // Atualizar o estado
                                    setIncompleteSetups(prev => ({
                                      ...prev,
                                      [integration.id]: {
                                        setupId: viewData.setup_id,
                                        overallStatus: viewData.overall_status || 'not_started'
                                      }
                                    }));
                                    setSetupDialogInstanceId(integration.id);
                                    handleModalOpenChange('setup', true);
                                    return;
                                  } else if (isEvolutionIncomplete) {
                                    // Se é Evolution incompleta mas não há setup na view, verificar diretamente no banco
                                    console.log('[WhatsAppConfig] 🔍 Evolution incompleta, verificando setup no banco...');
                                    try {
                                      const { data: setupCheck, error: setupError } = await supabase
                                        .schema('mod_attendance')
                                        .from(TABLES.ATTENDANCE_N8N_SETUPS)
                                        .select('id, overall_status')
                                        .eq('instance_id', integration.id)
                                        .eq('hub_company_id', companyId)
                                        .maybeSingle();
                                      
                                      if (setupError) {
                                        console.error('[WhatsAppConfig] ❌ Erro ao buscar setup no banco:', setupError);
                                      }
                                      
                                      if (setupCheck && setupCheck.overall_status !== 'completed') {
                                        console.log('[WhatsAppConfig] ✅ Setup encontrado no banco:', setupCheck);
                                        setIncompleteSetups(prev => ({
                                          ...prev,
                                          [integration.id]: {
                                            setupId: setupCheck.id,
                                            overallStatus: setupCheck.overall_status || 'not_started'
                                          }
                                        }));
                                        setSetupDialogInstanceId(integration.id);
                                        handleModalOpenChange('setup', true);
                                        return;
                                      } else {
                                        // ✅ Se é Evolution incompleta mas não há setup, ainda assim abrir o dialog
                                        // O dialog vai criar um novo setup ou continuar se houver algum
                                        console.log('[WhatsAppConfig] ✅ Evolution incompleta sem setup, abrindo dialog para criar/continuar');
                                        setSetupDialogInstanceId(integration.id);
                                        handleModalOpenChange('setup', true);
                                        return;
                                      }
                                    } catch (error) {
                                      console.error('[WhatsAppConfig] ❌ Erro ao verificar setup no banco:', error);
                                      // Mesmo com erro, se é Evolution incompleta, abrir o dialog
                                      console.log('[WhatsAppConfig] ✅ Evolution incompleta (erro na verificação), abrindo dialog');
                                      setSetupDialogInstanceId(integration.id);
                                      handleModalOpenChange('setup', true);
                                      return;
                                    }
                                  }
                                } catch (error) {
                                  console.error('[WhatsAppConfig] ❌ Erro ao verificar view:', error);
                                }
                              }
                              
                              // Se a instância está selecionada, apenas fechar detalhes
                              if (selectedId === integration.id) {
                                console.log('[WhatsAppConfig] 📂 Fechando detalhes');
                                setSelectedId('');
                              } else {
                                // Instância não está selecionada, abrir detalhes
                                console.log('[WhatsAppConfig] 📂 Abrindo detalhes da instância');
                                setSelectedId(integration.id);
                              }
                            }}
                            variant={selectedId === integration.id ? "default" : "outline"}
                            className="w-full"
                          >
                            <Settings className="h-4 w-4 mr-1.5" />
                            {(() => {
                              // ✅ Verificar se há setup incompleto no estado (da view)
                              const hasIncompleteSetup = incompleteSetups[integration.id] || (selectedId === integration.id && setupId);
                              
                              // ✅ Verificar também se é uma instância Evolution não completada
                              // Isso indica que há setup para continuar mesmo que não esteja no estado ainda
                              const isEvolutionIncomplete = (integration as any).import_source === 'evolution' && 
                                                           ((integration as any).setup_completed === false || (integration as any).setup_completed === null);
                              
                              // Debug: log para verificar o estado (apenas para a instância problemática)
                              if (integration.id === 'f5e44ae9-1db3-47c3-8659-414043e98b55') {
                                console.log('[WhatsAppConfig] 🔍 Debug botão texto:', {
                                  instanceId: integration.id,
                                  instanceName: integration.instance_name,
                                  hasIncompleteSetup,
                                  incompleteSetupsKey: incompleteSetups[integration.id],
                                  selectedId,
                                  setupId,
                                  isEvolutionIncomplete,
                                  import_source: (integration as any).import_source,
                                  setup_completed: (integration as any).setup_completed,
                                  incompleteSetupsKeys: Object.keys(incompleteSetups),
                                  incompleteSetupsCount: Object.keys(incompleteSetups).length
                                });
                              }
                              
                              // Se há setup incompleto detectado OU é Evolution não completada, mostrar "Continuar Setup"
                              if (hasIncompleteSetup || isEvolutionIncomplete) {
                                return 'Continuar Setup';
                              }
                              
                              // Se a instância está selecionada, mostrar "Fechar"
                              if (selectedId === integration.id) {
                                return 'Fechar';
                              }
                              
                              // Caso padrão: mostrar "Configurar"
                              return 'Configurar';
                            })()}
                          </Button>
                          
                          {/* Botão de Conexão/Teste */}
                          {integration.is_connected ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleDisconnect(integration.id)}
                              className="w-full"
                            >
                              <AlertCircle className="h-4 w-4 mr-1.5" />
                              Desconectar
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleConnect(integration.id)}
                              disabled={isConnecting === integration.id || testConnection.isPending}
                              className="w-full"
                            >
                              {isConnecting === integration.id ? (
                                <>
                                  <Activity className="h-4 w-4 mr-1.5 animate-spin" />
                                  Conectando...
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="h-4 w-4 mr-1.5" />
                                  Conectar
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                        
                        {/* Botões Secundários */}
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleTestConnection(integration.id)}
                            disabled={testConnection.isPending || isConnecting === integration.id}
                            className="w-full"
                          >
                            {testConnection.isPending ? (
                              <>
                                <Activity className="h-4 w-4 mr-1.5 animate-spin" />
                                Testando...
                              </>
                            ) : (
                              <>
                                <Activity className="h-4 w-4 mr-1.5" />
                                Testar
                              </>
                            )}
                          </Button>
                          
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setInstanceToDelete(integration.id);
                              setDeleteInstanceDialogOpen(true);
                            }}
                            disabled={deleteIntegration.isPending}
                            className="w-full"
                          >
                            {deleteIntegration.isPending && instanceToDelete === integration.id ? (
                              <>
                                <Activity className="h-4 w-4 mr-1.5 animate-spin" />
                                Excluindo...
                              </>
                            ) : (
                              <>
                                <Trash2 className="h-4 w-4 mr-1.5" />
                                Excluir
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-20 h-20 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center mx-auto mb-6">
                <Phone className="h-10 w-10 text-primary opacity-60" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Nenhuma instância configurada
              </h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                Comece criando uma nova instância WhatsApp ou importe uma instância existente da Evolution API
              </p>
              <div className="flex gap-3 justify-center">
                <Button 
                  onClick={() => handleModalOpenChange('import', true)}
                  variant="outline"
                  className="gap-2"
                >
                  <Copy className="h-4 w-4" />
                  Importar Existente
                </Button>
                <Button 
                  onClick={() => handleModalOpenChange('new', true)}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Criar Nova Instância
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Seção: Configuração da Instância - Só aparece quando uma instância é explicitamente selecionada */}
      {selectedId && selectedId !== 'new' && integrations?.some(i => i.id === selectedId) && (
        <Card className="border-border/50 dark:border-border/30 bg-card dark:bg-card/50 shadow-sm overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent dark:from-primary/10 border-b border-border/40 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
                  <Settings className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">
                    Configuração da Instância
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {config.instance_name || 'Instância sem nome'}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedId('')}
                className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <Tabs defaultValue="basic" className="w-full">
              <div className="border-b border-border/40 bg-muted/30 dark:bg-muted/10">
                <TabsList className="grid w-full grid-cols-7 h-auto bg-transparent p-2 gap-1">
                  <TabsTrigger 
                    value="basic" 
                    className="flex items-center justify-center gap-1.5 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                    title="Configurações Básicas"
                  >
                    <Settings className="h-4 w-4 flex-shrink-0" />
                    <span className="hidden sm:inline">Básica</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="access" 
                    className="flex items-center justify-center gap-1.5 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                    title="Controle de Acesso"
                  >
                    <Building2 className="h-4 w-4 flex-shrink-0" />
                    <span className="hidden sm:inline">Acesso</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="automation" 
                    className="flex items-center justify-center gap-1.5 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                    title="Automação"
                  >
                    <Activity className="h-4 w-4 flex-shrink-0" />
                    <span className="hidden sm:inline">Automação</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="settings" 
                    className="flex items-center justify-center gap-1.5 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                    title="Settings Evolution"
                  >
                    <Settings className="h-4 w-4 flex-shrink-0" />
                    <span className="hidden sm:inline">Settings</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="webhooks" 
                    className="flex items-center justify-center gap-1.5 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                    title="Webhooks"
                  >
                    <Webhook className="h-4 w-4 flex-shrink-0" />
                    <span className="hidden sm:inline">Webhooks</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="contacts" 
                    className="flex items-center justify-center gap-1.5 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                    title="Contatos"
                  >
                    <Users className="h-4 w-4 flex-shrink-0" />
                    <span className="hidden sm:inline">Contatos</span>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="messages" 
                    className="flex items-center justify-center gap-1.5 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm"
                    title="Mensagens"
                  >
                    <MessageSquare className="h-4 w-4 flex-shrink-0" />
                    <span className="hidden sm:inline">Mensagens</span>
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Tab: Configuração Básica */}
              <TabsContent value="basic" className="p-6 space-y-6 mt-0">
                {/* Seção: Informações de Conexão */}
                <div className="space-y-5">
                  <div className="flex items-center gap-2 pb-2 border-b border-border/30">
                    <div className="w-1 h-4 rounded-full bg-primary" />
                    <h3 className="text-sm font-semibold text-foreground">
                      Informações de Conexão
                    </h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="api_key" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        Instance Key
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="api_key"
                        type="password"
                        placeholder="Instance Key (hash) da Evolution API"
                        value={config.api_key}
                        onChange={(e) => updateConfig('api_key', e.target.value)}
                        className="h-9"
                      />
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Retornada automaticamente pela Evolution API ao criar a instância.
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="instance_name" className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        Nome da Instância
                        <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="instance_name"
                        placeholder="Nome da sua instância WhatsApp"
                        value={config.instance_name}
                        onChange={(e) => updateConfig('instance_name', e.target.value)}
                        className="h-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="api_url" className="text-sm font-medium text-foreground">
                      URL da Evolution API
                    </Label>
                    <Input
                      id="api_url"
                      placeholder="https://api.chatprospero.com.br"
                      value={config.api_url}
                      onChange={(e) => updateConfig('api_url', e.target.value)}
                      className="h-9"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="webhook_url" className="text-sm font-medium text-foreground flex items-center gap-2">
                      Webhook URL
                      <Badge variant="outline" className="text-xs px-1.5 py-0 h-5">Automático</Badge>
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="webhook_url"
                        value={config.webhook_url}
                        readOnly
                        className="bg-muted/50 dark:bg-muted/30 cursor-default h-9 font-mono text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={copyWebhookUrl}
                        className="h-9 px-3"
                      >
                        <Copy className="h-3.5 w-3.5 mr-1.5" />
                        Copiar
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                      <Info className="h-3 w-3" />
                      Gerada automaticamente baseada na configuração do Supabase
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

                {/* Botões de Ação */}
                <div className="flex flex-wrap gap-2.5 pt-4 border-t border-border/30">
                  <Button 
                    onClick={handleSave}
                    disabled={saveIntegration.isPending || !config.api_key || !config.instance_name}
                    className="gap-2"
                  >
                    {saveIntegration.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        Salvar Configurações
                      </>
                    )}
                  </Button>

                  <Button 
                    onClick={() => {
                      console.log('[Button Testar Conexão] 🖱️ Botão clicado:', {
                        selectedId,
                        hasSelectedId: !!selectedId,
                        integrationsCount: integrations?.length || 0,
                        configInstanceName: config.instance_name,
                        configApiKey: config.api_key ? '***' : '',
                      });
                      handleTestConnection(selectedId); // Passar selectedId explicitamente
                    }}
                    variant="outline"
                    disabled={testConnection.isPending || !config.api_key || !config.instance_name || !selectedId || isLoading}
                    className="gap-2"
                  >
                    {testConnection.isPending ? (
                      <>
                        <Activity className="h-4 w-4 animate-spin" />
                        Testando...
                      </>
                    ) : (
                      <>
                        <Activity className="h-4 w-4" />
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

                  {/* Sistema Unificado de Multi-Tenancy */}
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Building2 className="h-4 w-4" />
                        Escopo de Acesso (Multi-Tenancy)
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        Define quais empresas/unidades podem usar esta instância WhatsApp
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Toggle Global */}
                      <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                        <div className="space-y-0.5 flex-1">
                          <label className="text-sm font-medium cursor-pointer">
                            Instância Global
                          </label>
                          <p className="text-xs text-muted-foreground">
                            {config.is_global 
                              ? "Disponível para todas as empresas do sistema" 
                              : "Restrita à empresa ou Scope Set selecionado"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={config.is_global}
                            onChange={(e) => {
                              updateConfig('is_global', e.target.checked);
                              if (e.target.checked) {
                                updateConfig('hub_company_id', null);
                                updateConfig('scope_set_id', null);
                                updateConfig('effective_scope', 'global');
                              }
                            }}
                            className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Seleção de Empresa (quando não é global) */}
                      {!config.is_global && (
                        <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm font-medium">Empresa</Label>
                            <Badge variant="outline" className="text-xs">
                              {config.effective_scope === 'per_company' ? 'Por Empresa' : 'Scope Set'}
                            </Badge>
                          </div>
                          
                          <Select
                            value={config.hub_company_id || ''}
                            onValueChange={(value) => {
                              updateConfig('hub_company_id', value);
                              updateConfig('scope_set_id', null); // Limpar scope_set quando selecionar empresa
                              updateConfig('effective_scope', 'per_company');
                              updateConfig('is_global', false);
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione uma empresa" />
                            </SelectTrigger>
                            <SelectContent>
                              {companies && companies.length > 0 ? (
                                companies.map((company) => (
                                  <SelectItem key={company.id} value={company.id}>
                                    <div className="flex items-center gap-2">
                                      <span>{company.name}</span>
                                      {company.code && (
                                        <Badge variant="outline" className="text-xs">
                                          {company.code}
                                        </Badge>
                                      )}
                                    </div>
                                  </SelectItem>
                                ))
                              ) : (
                                <SelectItem value="" disabled>
                                  Nenhuma empresa disponível
                                </SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                          
                          <p className="text-xs text-muted-foreground">
                            Selecione uma empresa específica para restringir o acesso a esta instância.
                          </p>
                        </div>
                      )}

                      {/* Scope Set Selection (quando não é global e não tem empresa selecionada) */}
                      {!config.is_global && !config.hub_company_id && (
                        <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm font-medium">Scope Set</Label>
                            <Badge variant="outline" className="text-xs">
                              {config.effective_scope || 'Não definido'}
                            </Badge>
                          </div>
                          
                          <Select
                            value={config.scope_set_id || ''}
                            onValueChange={(value) => {
                              updateConfig('scope_set_id', value);
                              updateConfig('hub_company_id', null); // Limpar empresa quando selecionar scope_set
                              if (value) {
                                updateConfig('effective_scope', 'hybrid');
                              }
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione um Scope Set" />
                            </SelectTrigger>
                            <SelectContent>
                              {groups.filter(group => group.id && group.id.trim() !== '').map(group => (
                                <SelectItem key={group.id} value={group.id}>
                                  <div className="flex items-center gap-2">
                                    <span>{group.name}</span>
                                    {group.code && (
                                      <Badge variant="outline" className="text-xs">
                                        {group.code}
                                      </Badge>
                                    )}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          
                          {groups.length === 0 && (
                            <Alert>
                              <Info className="h-4 w-4" />
                              <AlertDescription className="text-xs">
                                Nenhum Scope Set encontrado. Crie Scope Sets em Configurações → Multi-Tenancy.
                              </AlertDescription>
                            </Alert>
                          )}

                          <p className="text-xs text-muted-foreground">
                            Um Scope Set define um conjunto específico de empresas, unidades ou grupos que terão acesso a esta instância.
                          </p>
                        </div>
                      )}

                      {/* Info Box */}
                      <Alert className={config.is_global ? "border-green-200 bg-green-50 dark:bg-green-950/20" : "border-blue-200 bg-blue-50 dark:bg-blue-950/20"}>
                        <Info className={`h-4 w-4 ${config.is_global ? "text-green-600" : "text-blue-600"}`} />
                        <AlertDescription className="text-xs">
                          {config.is_global ? (
                            <>
                              <strong className="text-green-700 dark:text-green-400">Modo Global:</strong> Todos os usuários de todas as empresas podem visualizar e usar esta instância WhatsApp.
                            </>
                          ) : (
                            <>
                              <strong className="text-blue-700 dark:text-blue-400">Modo Restrito:</strong> {
                                config.hub_company_id 
                                  ? `Apenas usuários da empresa "${companies.find(c => c.id === config.hub_company_id)?.name || 'selecionada'}" terão acesso.`
                                  : config.scope_set_id
                                    ? `Apenas usuários das empresas/unidades do Scope Set "${groups.find(g => g.id === config.scope_set_id)?.name || 'não selecionado'}" terão acesso.`
                                    : 'Selecione uma empresa ou Scope Set para restringir o acesso.'
                              }
                            </>
                          )}
                        </AlertDescription>
                      </Alert>

                      {/* Botão Salvar */}
                      <div className="flex justify-end pt-2">
                        <Button
                          onClick={handleSaveScope}
                          disabled={saveIntegration.isPending || selectedId === 'new' || !selectedId}
                          className="min-w-[120px]"
                        >
                          {saveIntegration.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Salvando...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Salvar Escopo
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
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

              {/* Tab: Settings (Evolution) - Configurações da instância selecionada */}
              <TabsContent value="settings" className="p-6 space-y-4 mt-0">
                      <Card>
                        <CardContent className="pt-6 space-y-4">
                          {isLoadingSettings ? (
                            <div className="text-center py-4 flex items-center justify-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Carregando configurações da instância selecionada...</span>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2 pb-3 border-b border-border/30 mb-4">
                                <div className="w-1 h-4 rounded-full bg-primary" />
                                <h3 className="text-sm font-semibold">Configurações da Evolution API</h3>
                                <Badge variant="outline" className="text-xs">
                                  Instância: {config.instance_name || selectedId}
                                </Badge>
                              </div>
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

              {/* Tab: Webhooks - Configurações da instância selecionada */}
              <TabsContent value="webhooks" className="p-6 space-y-4 mt-0">
                <div className="flex items-center gap-2 pb-3 border-b border-border/30 mb-4">
                  <div className="w-1 h-4 rounded-full bg-primary" />
                  <h3 className="text-sm font-semibold">Configuração de Webhooks</h3>
                  <Badge variant="outline" className="text-xs">
                    Instância: {config.instance_name || selectedId}
                  </Badge>
                </div>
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

              {/* Tab: Contatos */}
              <TabsContent value="contacts" className="space-y-4">
                <Card>
                  <CardContent className="pt-6 space-y-4">
                    {isLoadingSettings ? (
                      <div className="text-center py-4">Carregando contatos...</div>
                    ) : contactsData ? (
                      <>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between pb-2 border-b border-border/30">
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 rounded-full bg-primary" />
                              <h3 className="text-sm font-semibold">Estatísticas de Contatos</h3>
                              <Badge variant="outline" className="text-xs">
                                Instância: {config.instance_name || selectedId}
                              </Badge>
                            </div>
                            <Badge variant={contactsData.status === 'completed' ? 'default' : contactsData.status === 'processing' ? 'secondary' : 'outline'}>
                              {contactsData.status === 'completed' ? 'Concluído' : contactsData.status === 'processing' ? 'Processando' : 'Pendente'}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <Card>
                              <CardContent className="pt-4">
                                <div className="text-2xl font-bold">{contactsData.total || 0}</div>
                                <div className="text-sm text-muted-foreground">Total Encontrado</div>
                              </CardContent>
                            </Card>
                            <Card>
                              <CardContent className="pt-4">
                                <div className="text-2xl font-bold">{contactsData.imported || 0}</div>
                                <div className="text-sm text-muted-foreground">Importado</div>
                              </CardContent>
                            </Card>
                          </div>

                          {contactsData.contacts && contactsData.contacts.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <Label className="text-sm font-medium">
                                  Contatos Encontrados ({contactsData.contacts.length})
                                  <span className="ml-2 text-xs text-muted-foreground font-normal">
                                    ({contactsData.contacts.filter((c: any) => !c.ev_is_group).length} individuais, {contactsData.contacts.filter((c: any) => c.ev_is_group).length} grupos)
                                  </span>
                                </Label>
                                <div className="flex items-center gap-2">
                                  {contactsData.contacts.length > 0 && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setDeleteAllDialogOpen(true)}
                                      className="text-destructive hover:text-destructive"
                                    >
                                      <Trash2 className="h-3 w-3 mr-1" />
                                      Excluir Todos
                                    </Button>
                                  )}
                                  <Button
                                    onClick={handleImportContacts}
                                    disabled={isImportingContacts || !setupId || !n8nWebhookUrl || contactsData?.status === 'processing'}
                                    size="sm"
                                    variant="outline"
                                  >
                                    {isImportingContacts || contactsData?.status === 'processing' ? (
                                      <>
                                        <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                                        Atualizando...
                                      </>
                                    ) : (
                                      <>
                                        <RefreshCw className="h-3 w-3 mr-2" />
                                        Importar Novamente
                                      </>
                                    )}
                                  </Button>
                                </div>
                              </div>
                              
                              {/* Filtros, busca e ordenação de contatos */}
                              {(() => {
                                // Aplicar filtros e busca
                                const filteredContacts = contactsData.contacts.filter((contact: any) => {
                                  // Filtro de busca
                                  const matchesSearch = searchTerm === '' || 
                                    (contact.ev_push_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                                    (contact.ev_remote_jid || '').toLowerCase().includes(searchTerm.toLowerCase());
                                  
                                  // Filtro de tipo
                                  const matchesType = 
                                    filterType === 'all' || 
                                    (filterType === 'individual' && !contact.ev_is_group) ||
                                    (filterType === 'group' && contact.ev_is_group);
                                  
                                  // Filtro de status
                                  const matchesStatus = 
                                    filterStatus === 'all' || 
                                    (filterStatus === 'active' && contact.is_active) ||
                                    (filterStatus === 'inactive' && !contact.is_active);
                                  
                                  return matchesSearch && matchesType && matchesStatus;
                                });
                                
                                // Separar e ordenar contatos filtrados
                                const individualContacts = filteredContacts
                                  .filter((c: any) => !c.ev_is_group)
                                  .sort((a: any, b: any) => {
                                    const nameA = (a.ev_push_name || 'Sem nome').toLowerCase();
                                    const nameB = (b.ev_push_name || 'Sem nome').toLowerCase();
                                    return nameA.localeCompare(nameB, 'pt-BR');
                                  });
                                
                                const groupContacts = filteredContacts
                                  .filter((c: any) => c.ev_is_group)
                                  .sort((a: any, b: any) => {
                                    const nameA = (a.ev_push_name || 'Sem nome').toLowerCase();
                                    const nameB = (b.ev_push_name || 'Sem nome').toLowerCase();
                                    return nameA.localeCompare(nameB, 'pt-BR');
                                  });

                                const renderContact = (contact: any, index: number) => (
                                  <div
                                    key={index}
                                    className="flex items-center space-x-3 p-2 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                                    onClick={async () => {
                                      setSelectedContact(contact);
                                      setContactDetailsOpen(true);
                                      setIsLoadingHistory(true);
                                      try {
                                        const historyResult = await getContactHistory(contact.id, 10);
                                        if (historyResult.data) {
                                          setContactHistory(historyResult.data);
                                        }
                                      } catch (error) {
                                        console.error('Erro ao carregar histórico:', error);
                                      } finally {
                                        setIsLoadingHistory(false);
                                      }
                                    }}
                                  >
                                    {contact.ev_profile_pic_url ? (
                                      <img
                                        src={contact.ev_profile_pic_url}
                                        alt={contact.ev_push_name || 'Sem nome'}
                                        className="h-8 w-8 rounded-full object-cover"
                                        onError={(e) => {
                                          (e.target as HTMLImageElement).style.display = 'none';
                                        }}
                                      />
                                    ) : (
                                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                                        <Users className="h-4 w-4 text-muted-foreground" />
                                      </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium truncate">
                                        {contact.ev_push_name || 'Sem nome'}
                                      </p>
                                      <p className="text-xs text-muted-foreground truncate">
                                        {contact.ev_remote_jid?.replace('@s.whatsapp.net', '') || 'N/A'}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {contact.ev_is_group && (
                                        <Badge variant="outline" className="text-xs">
                                          Grupo
                                        </Badge>
                                      )}
                                      {!contact.is_active && (
                                        <Badge variant="outline" className="text-xs text-gray-600">
                                          Inativo
                                        </Badge>
                                      )}
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                          e.stopPropagation(); // Prevenir que o click abra o modal de detalhes
                                          setContactToDelete(contact.id);
                                          setDeleteDialogOpen(true);
                                        }}
                                        className="text-destructive hover:text-destructive hover:bg-destructive/10 h-7 w-7 p-0"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                                );

                                return (
                                  <>
                                    {/* Barra de Busca e Filtros */}
                                    <div className="flex flex-col sm:flex-row gap-3 mb-4">
                                      <div className="relative flex-1">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input
                                          placeholder="Buscar por nome ou número..."
                                          value={searchTerm}
                                          onChange={(e) => setSearchTerm(e.target.value)}
                                          className="pl-9 pr-9"
                                        />
                                        {searchTerm && (
                                          <button
                                            onClick={() => setSearchTerm('')}
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                          >
                                            <X className="h-4 w-4" />
                                          </button>
                                        )}
                                      </div>
                                      
                                      <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
                                        <SelectTrigger className="w-[180px]">
                                          <Filter className="h-4 w-4 mr-2" />
                                          <SelectValue placeholder="Tipo" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="all">Todos os tipos</SelectItem>
                                          <SelectItem value="individual">💬 Individuais</SelectItem>
                                          <SelectItem value="group">👥 Grupos</SelectItem>
                                        </SelectContent>
                                      </Select>
                                      
                                      <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                                        <SelectTrigger className="w-[150px]">
                                          <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="all">Todos</SelectItem>
                                          <SelectItem value="active">✓ Ativos</SelectItem>
                                          <SelectItem value="inactive">✗ Inativos</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>

                                    {/* Contador de resultados */}
                                    {filteredContacts.length > 0 && (
                                      <div className="flex items-center gap-4 text-xs text-muted-foreground px-1 mb-4">
                                        <span className="flex items-center gap-1">
                                          <Users className="h-3 w-3" />
                                          {individualContacts.length} individuais
                                        </span>
                                        <span className="flex items-center gap-1">
                                          <Users className="h-3 w-3" />
                                          {groupContacts.length} grupos
                                        </span>
                                        {filteredContacts.length < contactsData.contacts.length && (
                                          <span className="text-xs">
                                            ({filteredContacts.length} de {contactsData.contacts.length} total)
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    {/* Mensagem de sem resultados */}
                                    {filteredContacts.length === 0 && (
                                      <Alert>
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertDescription>
                                          {searchTerm || filterType !== 'all' || filterStatus !== 'all' 
                                            ? 'Nenhum contato encontrado com os filtros aplicados.'
                                            : 'Nenhum contato encontrado.'}
                                        </AlertDescription>
                                      </Alert>
                                    )}

                                    {/* Contatos Individuais */}
                                    {individualContacts.length > 0 && (
                                      <div className="space-y-2 border rounded-md p-3">
                                        <div className="flex items-center gap-2">
                                          <div className="h-px flex-1 bg-border" />
                                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2">
                                            💬 Contatos Individuais ({individualContacts.length})
                                          </h4>
                                          <div className="h-px flex-1 bg-border" />
                                        </div>
                                        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                                          {individualContacts.map((contact, index) => renderContact(contact, index))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Grupos */}
                                    {groupContacts.length > 0 && (
                                      <div className="space-y-2 border rounded-md p-3 mt-4">
                                        <div className="flex items-center gap-2">
                                          <div className="h-px flex-1 bg-border" />
                                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2">
                                            👥 Grupos ({groupContacts.length})
                                          </h4>
                                          <div className="h-px flex-1 bg-border" />
                                        </div>
                                        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
                                          {groupContacts.map((contact, index) => renderContact(contact, index))}
                                        </div>
                                      </div>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                          )}

                          {(!contactsData.contacts || contactsData.contacts.length === 0) && (
                            <div className="space-y-3">
                              <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>
                                  {!setupId || !n8nWebhookUrl ? (
                                    <div className="space-y-2">
                                      <p>Nenhum contato importado ainda.</p>
                                      {!setupId && (
                                        <p className="text-xs text-muted-foreground">
                                          ⚠️ Setup não encontrado. Complete a configuração básica primeiro.
                                        </p>
                                      )}
                                      {!n8nWebhookUrl && (
                                        <p className="text-xs text-muted-foreground">
                                          ⚠️ Webhook URL não configurado. Configure o webhook na aba "Webhooks".
                                        </p>
                                      )}
                                    </div>
                                  ) : (
                                    'Nenhum contato importado ainda. Clique no botão abaixo para importar agora.'
                                  )}
                                </AlertDescription>
                              </Alert>
                              <Button
                                onClick={handleImportContacts}
                                disabled={isImportingContacts || !setupId || !n8nWebhookUrl || !selectedId || contactsData?.status === 'processing'}
                                className="w-full"
                                size="lg"
                              >
                                {isImportingContacts || contactsData?.status === 'processing' ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Importando Contatos...
                                  </>
                                ) : (
                                  <>
                                    <Users className="h-4 w-4 mr-2" />
                                    Importar Contatos
                                  </>
                                )}
                              </Button>
                              {(!setupId || !n8nWebhookUrl || !selectedId) && (
                                <p className="text-xs text-muted-foreground text-center">
                                  Complete a configuração básica e configure o webhook para habilitar a importação.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <Alert>
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            {!setupId || !n8nWebhookUrl ? (
                              <div className="space-y-2">
                                <p>Nenhum dado de contatos disponível.</p>
                                {!setupId && (
                                  <p className="text-xs text-muted-foreground">
                                    ⚠️ Setup não encontrado. Complete a configuração básica primeiro.
                                  </p>
                                )}
                                {!n8nWebhookUrl && (
                                  <p className="text-xs text-muted-foreground">
                                    ⚠️ Webhook URL não configurado. Configure o webhook na aba "Webhooks".
                                  </p>
                                )}
                              </div>
                            ) : (
                              'Nenhum dado de contatos disponível. Clique no botão abaixo para importar agora.'
                            )}
                          </AlertDescription>
                        </Alert>
                        <Button
                          onClick={handleImportContacts}
                          disabled={isImportingContacts || !setupId || !n8nWebhookUrl || !selectedId}
                          className="w-full"
                          size="lg"
                        >
                          {isImportingContacts ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Importando Contatos...
                            </>
                          ) : (
                            <>
                              <Users className="h-4 w-4 mr-2" />
                              Importar Contatos
                            </>
                          )}
                        </Button>
                        {(!setupId || !n8nWebhookUrl || !selectedId) && (
                          <p className="text-xs text-muted-foreground text-center">
                            Complete a configuração básica e configure o webhook para habilitar a importação.
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Tab: Mensagens - Dados da instância selecionada */}
              <TabsContent value="messages" className="p-6 space-y-4 mt-0">
                <Card>
                  <CardContent className="pt-6 space-y-4">
                    {isLoadingSettings ? (
                      <div className="text-center py-4 flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Carregando mensagens da instância selecionada...</span>
                      </div>
                    ) : messagesData ? (
                      <>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between pb-2 border-b border-border/30">
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 rounded-full bg-primary" />
                              <h3 className="text-sm font-semibold">Estatísticas de Mensagens</h3>
                              <Badge variant="outline" className="text-xs">
                                Instância: {config.instance_name || selectedId}
                              </Badge>
                            </div>
                            <Badge variant={messagesData.status === 'completed' ? 'default' : messagesData.status === 'processing' ? 'secondary' : 'outline'}>
                              {messagesData.status === 'completed' ? 'Concluído' : messagesData.status === 'processing' ? 'Processando' : 'Pendente'}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <Card>
                              <CardContent className="pt-4">
                                <div className="text-2xl font-bold">{messagesData.total || 0}</div>
                                <div className="text-sm text-muted-foreground">Total de Mensagens</div>
                              </CardContent>
                            </Card>
                            <Card>
                              <CardContent className="pt-4">
                                <div className="text-2xl font-bold">{messagesData.imported || 0}</div>
                                <div className="text-sm text-muted-foreground">Importadas</div>
                              </CardContent>
                            </Card>
                          </div>

                          {messagesData.total > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <Label className="text-sm font-medium">Progresso da Importação</Label>
                                <span className="text-sm text-muted-foreground">
                                  {messagesData.imported > 0 && messagesData.total > 0
                                    ? Math.round((messagesData.imported / messagesData.total) * 100)
                                    : 0}%
                                </span>
                              </div>
                              <div className="w-full bg-muted rounded-full h-2">
                                <div
                                  className="bg-primary h-2 rounded-full transition-all"
                                  style={{
                                    width: `${messagesData.imported > 0 && messagesData.total > 0
                                      ? Math.round((messagesData.imported / messagesData.total) * 100)
                                      : 0}%`,
                                  }}
                                />
                              </div>
                            </div>
                          )}

                          {messagesData.status === 'processing' && (
                            <Alert>
                              <Activity className="h-4 w-4 animate-spin" />
                              <AlertDescription>
                                A importação de mensagens está em andamento. Este processo pode levar várias horas dependendo do histórico.
                              </AlertDescription>
                            </Alert>
                          )}

                          {messagesData.status === 'completed' && messagesData.total > 0 && (
                            <div className="flex gap-2">
                              <Button
                                onClick={handleImportMessages}
                                disabled={isImportingMessages || !setupId || !n8nWebhookUrl}
                                variant="outline"
                                className="flex-1"
                                size="lg"
                              >
                                {isImportingMessages ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Reimportando...
                                  </>
                                ) : (
                                  <>
                                    🔄 Reimportar Mensagens
                                  </>
                                )}
                              </Button>
                            </div>
                          )}

                          {messagesData.total === 0 && messagesData.status !== 'processing' && (
                            <div className="space-y-3">
                              <Alert>
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>
                                  Nenhuma mensagem importada ainda. Clique no botão abaixo para importar agora.
                                </AlertDescription>
                              </Alert>
                              <Button
                                onClick={handleImportMessages}
                                disabled={isImportingMessages || !setupId || !n8nWebhookUrl || !contactsData || contactsData.status !== 'completed'}
                                className="w-full"
                                size="lg"
                              >
                                {isImportingMessages || messagesData.status === 'processing' ? (
                                  <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Importando Mensagens...
                                  </>
                                ) : (
                                  <>
                                    <MessageSquare className="h-4 w-4 mr-2" />
                                    Importar Mensagens
                                  </>
                                )}
                              </Button>
                              {/* Feedback sobre requisitos não atendidos */}
                              {(!setupId || !n8nWebhookUrl || !contactsData || contactsData.status !== 'completed') && (
                                <div className="text-xs text-muted-foreground text-center space-y-1">
                                  {!setupId && (
                                    <p>⚠️ Configuração da instância não encontrada. Complete o setup primeiro.</p>
                                  )}
                                  {!n8nWebhookUrl && (
                                    <p>⚠️ Webhook N8N não configurado. Configure o webhook primeiro.</p>
                                  )}
                                  {(!contactsData || contactsData.status !== 'completed') && (
                                    <p>⚠️ Importe os contatos primeiro antes de importar mensagens.</p>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <Alert>
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            Nenhum dado de mensagens disponível. Clique no botão abaixo para importar agora.
                          </AlertDescription>
                        </Alert>
                        <Button
                          onClick={handleImportMessages}
                          disabled={isImportingMessages || !setupId || !n8nWebhookUrl || !contactsData || contactsData.status !== 'completed'}
                          className="w-full"
                          size="lg"
                        >
                          {isImportingMessages ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Importando Mensagens...
                            </>
                          ) : (
                            <>
                              <MessageSquare className="h-4 w-4 mr-2" />
                              Importar Mensagens
                            </>
                          )}
                        </Button>
                        {/* Feedback sobre requisitos não atendidos */}
                        {(!setupId || !n8nWebhookUrl || !contactsData || contactsData.status !== 'completed') && (
                          <div className="text-xs text-muted-foreground text-center space-y-1">
                            {!setupId && (
                              <p>⚠️ Configuração da instância não encontrada. Complete o setup primeiro.</p>
                            )}
                            {!n8nWebhookUrl && (
                              <p>⚠️ Webhook N8N não configurado. Configure o webhook primeiro.</p>
                            )}
                            {(!contactsData || contactsData.status !== 'completed') && (
                              <p>⚠️ Importe os contatos primeiro antes de importar mensagens.</p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Modal para Nova Integração - Wizard Completo */}
      <Dialog open={isNewIntegrationModalOpen} onOpenChange={(open) => handleModalOpenChange('new', open)} modal={true}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-card dark:bg-card border-border/50 dark:border-border/30">
          <DialogHeader>
            <DialogTitle className="text-foreground dark:text-foreground">➕ Criar Nova Instância WhatsApp</DialogTitle>
            <DialogDescription className="text-muted-foreground dark:text-muted-foreground/80">
              Use o wizard guiado para criar e configurar sua instância WhatsApp em 6 etapas
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4">
            <EvolutionN8nSetup 
              forceNew={true}
              instanceId={null}
              onSetupCreated={(setupId) => {
                // Atualizar lista de instâncias após criar novo setup
                console.log('Novo setup criado:', setupId);
                // Não fechar o dialog aqui - deixar usuário continuar o processo
                // ✅ Recarregar setups incompletos do banco (usando a view)
                if (companyId) {
                  supabase
                    .from('vw_whatsapp_incomplete_setups')
                    .select('instance_id, setup_id, overall_status')
                    .eq('hub_company_id', companyId)
                    .then(({ data: incompleteSetupsData, error }) => {
                      if (error) {
                        console.error('Erro ao recarregar setups incompletos:', error);
                        return;
                      }
                      const incompleteMap: Record<string, { setupId: string; overallStatus: string }> = {};
                      incompleteSetupsData?.forEach((item: any) => {
                        if (item.instance_id) {
                          incompleteMap[item.instance_id] = {
                            setupId: item.setup_id,
                            overallStatus: item.overall_status || 'not_started'
                          };
                        }
                      });
                      setIncompleteSetups(incompleteMap);
                    });
                }
              }}
              onSetupComplete={() => {
                // Quando setup for concluído, fechar dialog e recarregar página para atualizar lista
                console.log('Setup concluído!');
                setIsNewIntegrationModalOpen(false);
                // Recarregar página para atualizar lista de integrações
                window.location.reload();
              }}
            />
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsNewIntegrationModalOpen(false)}
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal para Continuar Setup Incompleto */}
      <Dialog open={isSetupDialogOpen} onOpenChange={(open) => handleModalOpenChange('setup', open)} modal={true}>
        <DialogContent className="max-w-5xl max-h-[95vh] overflow-hidden bg-gradient-to-br from-card via-card to-muted/20 dark:from-card dark:via-card dark:to-muted/10 border-2 border-primary/20 dark:border-primary/10 shadow-2xl p-0">
          {/* Header com gradiente e informações */}
          <div className="relative bg-gradient-to-r from-primary/10 via-accent/5 to-transparent dark:from-primary/20 dark:via-accent/10 border-b border-border/40 px-6 py-5">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-1">
                <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 dark:from-primary/30 dark:to-accent/30 flex items-center justify-center border border-primary/20 dark:border-primary/30">
                  <AlertTriangle className="h-6 w-6 text-primary dark:text-primary" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <DialogTitle className="text-xl font-bold text-foreground dark:text-foreground mb-2 flex items-center gap-2">
                  Continuar Configuração
                  <Badge variant="secondary" className="text-xs font-medium px-2 py-0.5">
                    Em Progresso
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground dark:text-muted-foreground/90 leading-relaxed">
                  Esta instância possui uma configuração não concluída. Continue de onde parou para finalizar o setup completo.
                </DialogDescription>
              </div>
            </div>
          </div>

          {/* Conteúdo com scroll */}
          <div className="overflow-y-auto max-h-[calc(95vh-180px)] px-6 py-5">
            <div className="space-y-5">
              {/* Card informativo com design melhorado */}
              <Alert className="bg-gradient-to-r from-primary/5 via-accent/5 to-transparent dark:from-primary/10 dark:via-accent/10 border-l-4 border-l-primary/50 dark:border-l-primary/40 rounded-lg shadow-sm">
                <Info className="h-5 w-5 text-primary dark:text-primary flex-shrink-0" />
                <AlertDescription className="text-sm leading-relaxed">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-foreground dark:text-foreground">
                      📋 Guia Rápido
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground dark:text-muted-foreground/90 ml-2">
                      <li>Complete as etapas <strong className="text-foreground">obrigatórias</strong> (Criar e Conectar) para habilitar as demais funcionalidades</li>
                      <li>As etapas <strong className="text-foreground">opcionais</strong> (Settings e Webhooks) podem ser configuradas posteriormente</li>
                      <li>Use o botão <strong className="text-foreground">"Concluir Configuração Básica"</strong> quando Criar e Conectar estiverem completos</li>
                    </ul>
                  </div>
                </AlertDescription>
              </Alert>

              {/* Componente de Setup com container melhorado */}
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 dark:from-primary/10 dark:to-accent/10 rounded-xl blur-xl -z-10" />
                <div className="bg-background/80 dark:bg-background/60 backdrop-blur-sm rounded-xl border border-border/60 dark:border-border/40 shadow-lg p-4">
                  <EvolutionN8nSetup 
                    forceNew={false}
                    instanceId={setupDialogInstanceId}
                    onSetupCreated={(setupId) => {
                      console.log('[WhatsAppConfig] ✅ Setup criado/continuado:', setupId);
                      // Não fechar o dialog aqui - deixar usuário continuar o processo
                      // ✅ Recarregar setups incompletos do banco (usando a view)
                      if (companyId) {
                        supabase
                          .from('vw_whatsapp_incomplete_setups')
                          .select('instance_id, setup_id, overall_status')
                          .eq('hub_company_id', companyId)
                          .then(({ data: incompleteSetupsData, error }) => {
                            if (error) {
                              console.error('[WhatsAppConfig] ❌ Erro ao recarregar setups incompletos:', error);
                              return;
                            }
                            const incompleteMap: Record<string, { setupId: string; overallStatus: string }> = {};
                            incompleteSetupsData?.forEach((item: any) => {
                              if (item.instance_id) {
                                incompleteMap[item.instance_id] = {
                                  setupId: item.setup_id,
                                  overallStatus: item.overall_status || 'not_started'
                                };
                              }
                            });
                            setIncompleteSetups(incompleteMap);
                            console.log('[WhatsAppConfig] ✅ Setups incompletos recarregados:', incompleteMap);
                          });
                      }
                    }}
                    onSetupComplete={() => {
                      // Quando setup for concluído, fechar modal e atualizar lista
                      setIsSetupDialogOpen(false);
                      setSetupDialogInstanceId(null);
                      // Recarregar página para atualizar estado
                      setTimeout(() => {
                        window.location.reload();
                      }, 1000);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer fixo */}
          <div className="border-t border-border/40 bg-muted/20 dark:bg-muted/10 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>Configure sua instância WhatsApp em etapas sequenciais</span>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              className="gap-2"
              onClick={() => {
                setIsSetupDialogOpen(false);
                setSetupDialogInstanceId(null);
              }}
            >
              <X className="h-3.5 w-3.5" />
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmação para deletar instância */}
      <Dialog open={deleteInstanceDialogOpen} onOpenChange={setDeleteInstanceDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Instância</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir esta instância WhatsApp? Esta ação não pode ser desfeita e todos os dados relacionados serão removidos.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteInstanceDialogOpen(false);
                setInstanceToDelete(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (instanceToDelete) {
                  try {
                    await deleteIntegration.mutateAsync(instanceToDelete);
                    setDeleteInstanceDialogOpen(false);
                    setInstanceToDelete(null);
                    toast.success('Instância excluída com sucesso!');
                  } catch (error: any) {
                    console.error('Erro ao excluir instância:', error);
                    toast.error(error.message || 'Erro ao excluir instância');
                  }
                }
              }}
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
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal para Importar Instância Existente */}
      <Dialog open={isImportInstanceModalOpen} onOpenChange={(open) => handleModalOpenChange('import', open)} modal={true}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Copy className="h-5 w-5" />
              Cadastrar Instância Existente
            </DialogTitle>
            <DialogDescription>
              Cadastre uma instância que já existe na Evolution API. Você pode buscar automaticamente ou cadastrar manualmente.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {/* Tabs para escolher modo: Auto ou Manual */}
            <Tabs value={importMode} onValueChange={(value) => setImportMode(value as 'auto' | 'manual')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="auto">Buscar Automaticamente</TabsTrigger>
                <TabsTrigger value="manual">Cadastrar Manualmente</TabsTrigger>
              </TabsList>

              {/* Modo Automático */}
              <TabsContent value="auto" className="space-y-4">
            <div className="flex gap-2">
              <Button
                onClick={async () => {
                  setIsLoadingInstances(true);
                  try {
                    // Usar companyId já disponível no componente
                    const currentCompanyId = companyId;
                    
                    // Buscar configuração da Evolution API
                    let evolutionServerUrl = import.meta.env.VITE_EVOLUTION_API_URL || 'https://evo.chatprospero.com.br';
                    let evolutionApiKey = import.meta.env.VITE_EVOLUTION_API_KEY || '';

                    // Tentar buscar do banco
                    const { data: evolutionConfig } = await supabase
                      .schema('mod_attendance')
                      .from('integration_configs')
                      .select('config_data')
                      .eq('integration_type', 'evolution')
                      .eq('company_id', currentCompanyId)
                      .eq('is_active', true)
                      .maybeSingle();

                    if (evolutionConfig?.config_data) {
                      evolutionServerUrl = evolutionConfig.config_data.server_url || evolutionConfig.config_data.api_url || evolutionServerUrl;
                      evolutionApiKey = evolutionConfig.config_data.api_key_global || evolutionConfig.config_data.api_key || evolutionApiKey;
                    }

                    if (!evolutionApiKey) {
                      throw new Error('API Key da Evolution API não configurada. Configure nas integrações primeiro.');
                    }

                    // Buscar instâncias da Evolution API
                    const response = await fetch(`${evolutionServerUrl}/instance/fetchInstances`, {
                      method: 'GET',
                      headers: {
                        'Content-Type': 'application/json',
                        'apikey': evolutionApiKey,
                      },
                    });

                    if (!response.ok) {
                      throw new Error(`Erro ao buscar instâncias: ${response.status} ${response.statusText}`);
                    }

                    const instances = await response.json();
                    const instancesArray = Array.isArray(instances) ? instances : [instances];
                    
                    // Filtrar instâncias que já estão cadastradas
                    const existingInstanceNames = integrations?.map(i => i.instance_name) || [];
                    const availableInstancesFiltered = instancesArray.filter((inst: any) => {
                      const instanceName = inst.instanceName || inst.name || inst.instance_name;
                      return !existingInstanceNames.includes(instanceName);
                    });

                    setAvailableInstances(availableInstancesFiltered);
                    
                    if (availableInstancesFiltered.length === 0) {
                      toast.info('Todas as instâncias da Evolution API já estão cadastradas no sistema.');
                    } else {
                      toast.success(`${availableInstancesFiltered.length} instância(s) disponível(is) para importar.`);
                    }
                  } catch (error: unknown) {
                    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
                    console.error('Erro ao buscar instâncias:', error);
                    toast.error(`Erro ao buscar instâncias: ${errorMessage}`);
                  } finally {
                    setIsLoadingInstances(false);
                  }
                }}
                disabled={isLoadingInstances}
                className="w-full"
              >
                {isLoadingInstances ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Buscando Instâncias...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Buscar Instâncias da Evolution API
                  </>
                )}
              </Button>
            </div>

            {availableInstances.length > 0 && (
              <div className="space-y-2">
                <Label>Selecione a instância para importar:</Label>
                <ScrollArea className="h-[300px] border rounded-lg p-4">
                  <div className="space-y-2">
                    {availableInstances.map((instance: any) => {
                      const instanceName = instance.instanceName || instance.name || instance.instance_name;
                      const instanceId = instance.instanceId || instance.id;
                      const status = instance.status || 'unknown';
                      
                      return (
                        <div
                          key={instanceId || instanceName}
                          onClick={() => setSelectedInstanceToImport(instanceName)}
                          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                            selectedInstanceToImport === instanceName
                              ? 'border-primary bg-primary/10'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="font-semibold">{instanceName}</div>
                              <div className="text-sm text-muted-foreground">
                                ID: {instanceId || 'N/A'} | Status: {status}
                              </div>
                            </div>
                            {selectedInstanceToImport === instanceName && (
                              <CheckCircle className="h-5 w-5 text-primary" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              </div>
            )}

            {availableInstances.length === 0 && !isLoadingInstances && (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Nenhuma instância disponível. Clique em "Buscar Instâncias" para carregar as instâncias da Evolution API.
                </AlertDescription>
              </Alert>
            )}
              </TabsContent>

              {/* Modo Manual */}
              <TabsContent value="manual" className="space-y-4">
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Preencha os dados da instância que já existe na Evolution API. Você pode encontrar essas informações no painel da Evolution API.
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="manual_instance_name">
                      Nome da Instância <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="manual_instance_name"
                      placeholder="Ex: minha-instancia"
                      value={manualInstanceData.instance_name}
                      onChange={(e) => setManualInstanceData({ ...manualInstanceData, instance_name: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Nome exato da instância na Evolution API
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="manual_instance_key">
                      Instance Key (Hash) <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="manual_instance_key"
                      placeholder="Ex: 9C2DCFE9-4D0F-43FD-83B2-C72706793630"
                      value={manualInstanceData.instance_key}
                      onChange={(e) => setManualInstanceData({ ...manualInstanceData, instance_key: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Hash/Key da instância na Evolution API
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="manual_instance_id">
                      Instance ID (UUID)
                    </Label>
                    <Input
                      id="manual_instance_id"
                      placeholder="Ex: 655ca8b7-c9d3-4ebd-ae5c-e45bffb4fa3e"
                      value={manualInstanceData.instance_id}
                      onChange={(e) => setManualInstanceData({ ...manualInstanceData, instance_id: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      ID único da instância (opcional, mas recomendado)
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="manual_status">Status da Conexão</Label>
                    <Select
                      value={manualInstanceData.status}
                      onValueChange={(value) => setManualInstanceData({ ...manualInstanceData, status: value as 'connected' | 'disconnected' })}
                    >
                      <SelectTrigger id="manual_status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="connected">Conectado</SelectItem>
                        <SelectItem value="disconnected">Desconectado</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Status atual da conexão WhatsApp
                    </p>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsImportInstanceModalOpen(false);
                setAvailableInstances([]);
                setSelectedInstanceToImport(null);
                setManualInstanceData({
                  instance_name: '',
                  instance_key: '',
                  instance_id: '',
                  status: 'disconnected',
                });
                setImportMode('auto');
              }}
            >
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                setIsImporting(true);
                try {
                  // Usar companyId já disponível no componente
                  const currentCompanyId = companyId;
                  
                  if (!currentCompanyId) {
                    throw new Error('Empresa não identificada.');
                  }

                  let instanceName: string;
                  let hash: string;
                  let status: 'connected' | 'disconnected';

                  if (importMode === 'manual') {
                    // Validação dos campos obrigatórios
                    if (!manualInstanceData.instance_name.trim()) {
                      toast.error('Nome da instância é obrigatório.');
                      setIsImporting(false);
                      return;
                    }
                    if (!manualInstanceData.instance_key.trim()) {
                      toast.error('Instance Key (Hash) é obrigatório.');
                      setIsImporting(false);
                      return;
                    }

                    instanceName = manualInstanceData.instance_name.trim();
                    hash = manualInstanceData.instance_key.trim();
                    status = manualInstanceData.status;
                  } else {
                    // Modo automático
                    if (!selectedInstanceToImport) {
                      toast.error('Selecione uma instância para importar.');
                      setIsImporting(false);
                      return;
                    }

                    const instanceToImport = availableInstances.find(
                      (inst: any) => (inst.instanceName || inst.name || inst.instance_name) === selectedInstanceToImport
                    );

                    if (!instanceToImport) {
                      throw new Error('Instância não encontrada.');
                    }

                    instanceName = instanceToImport.instanceName || instanceToImport.name || instanceToImport.instance_name;
                    // Tentar obter hash de vários campos possíveis
                    hash = instanceToImport.hash || 
                           instanceToImport.instance_key || 
                           instanceToImport.key || 
                           instanceToImport.instanceId || // Fallback: usar instanceId se hash não estiver disponível
                           '';
                    
                    console.log('[ImportInstance] 🔍 Dados da instância da Evolution API:', {
                      instanceName,
                      hasHash: !!hash,
                      hashLength: hash?.length || 0,
                      availableFields: Object.keys(instanceToImport),
                      instanceToImport: {
                        ...instanceToImport,
                        hash: instanceToImport.hash ? `${instanceToImport.hash.substring(0, 10)}...` : undefined,
                        instance_key: instanceToImport.instance_key ? `${instanceToImport.instance_key.substring(0, 10)}...` : undefined,
                      },
                    });
                    
                    if (!hash || !hash.trim()) {
                      throw new Error(`A instância "${instanceName}" não possui Instance Key (Hash) disponível na Evolution API. Use o modo "Cadastrar Manualmente" e informe o hash manualmente.`);
                    }
                    
                    const apiStatus = instanceToImport.status || 'close';
                    status = apiStatus === 'open' || apiStatus === 'connected' ? 'connected' : 'disconnected';
                  }

                  console.log('[ImportInstance] 🔍 Validando dados antes de criar:', {
                    instanceName,
                    hash: hash ? `${hash.substring(0, 10)}...` : 'vazio',
                    status,
                    currentCompanyId,
                  });

                  // Verificar se já existe instância com esse nome
                  const { data: existingInstance, error: checkError } = await supabase
                    .schema('mod_attendance')
                    .from('instances')
                    .select('id, instance_name')
                    .eq('instance_name', instanceName)
                    .maybeSingle();

                  if (checkError) {
                    console.error('[ImportInstance] ❌ Erro ao verificar instância existente:', checkError);
                    throw new Error(`Erro ao verificar instância existente: ${checkError.message}`);
                  }

                  if (existingInstance) {
                    console.warn('[ImportInstance] ⚠️ Instância já existe:', existingInstance);
                    throw new Error(`Já existe uma instância cadastrada com o nome "${instanceName}".`);
                  }

                  // Buscar userId do usuário autenticado
                  const { data: { user }, error: userError } = await supabase.auth.getUser();
                  if (userError) {
                    console.error('[ImportInstance] ❌ Erro ao buscar usuário:', userError);
                    throw new Error(`Erro ao buscar usuário: ${userError.message}`);
                  }
                  if (!user?.id) {
                    throw new Error('Usuário não autenticado. Faça login novamente.');
                  }

                  console.log('[ImportInstance] ✅ Dados validados. Criando instância no banco...', {
                    instanceName,
                    hasHash: !!hash,
                    status,
                    companyId: currentCompanyId,
                    userId: user.id,
                  });

                  // Validar campos obrigatórios
                  if (!instanceName || !instanceName.trim()) {
                    throw new Error('Nome da instância é obrigatório.');
                  }
                  if (!hash || !hash.trim()) {
                    throw new Error('Instance Key (Hash) é obrigatório.');
                  }
                  if (!currentCompanyId) {
                    throw new Error('Empresa não identificada.');
                  }

                  // Criar registro da instância no banco
                  const insertData = {
                    instance_name: instanceName.trim(),
                    instance_key: hash.trim(),
                    status: status,
                    is_active: true,
                    hub_company_id: currentCompanyId,
                    is_global: false,
                    effective_scope: 'per_company',
                    created_by: user.id, // ✅ Campo obrigatório
                    import_source: 'manual', // ✅ Instância importada manualmente
                    setup_completed: true, // ✅ Instância importada manualmente já está configurada
                  };

                  console.log('[ImportInstance] 📤 Inserindo no banco:', {
                    ...insertData,
                    instance_key: `${insertData.instance_key.substring(0, 10)}...`,
                  });

                  const { data: newInstance, error: instanceError } = await supabase
                    .schema('mod_attendance')
                    .from('instances')
                    .insert(insertData)
                    .select('id, instance_name, instance_key, status, hub_company_id')
                    .single();

                  if (instanceError) {
                    console.error('[ImportInstance] ❌ Erro ao criar instância:', {
                      error: instanceError,
                      message: instanceError.message,
                      code: instanceError.code,
                      details: instanceError.details,
                      hint: instanceError.hint,
                      insertData: {
                        ...insertData,
                        instance_key: `${insertData.instance_key.substring(0, 10)}...`,
                      },
                    });
                    throw new Error(`Erro ao criar instância: ${instanceError.message}${instanceError.hint ? ` (${instanceError.hint})` : ''}`);
                  }

                  if (!newInstance) {
                    console.error('[ImportInstance] ❌ Instância criada mas não retornada pelo banco');
                    throw new Error('Instância criada mas não foi possível recuperar os dados.');
                  }

                  console.log('[ImportInstance] ✅ Instância criada com sucesso!', {
                    id: newInstance.id,
                    instance_name: newInstance.instance_name,
                    status: newInstance.status,
                  });

                  toast.success(`Instância "${instanceName}" cadastrada com sucesso!`);
                  
                  // Limpar estados
                  setIsImportInstanceModalOpen(false);
                  setAvailableInstances([]);
                  setSelectedInstanceToImport(null);
                  setManualInstanceData({
                    instance_name: '',
                    instance_key: '',
                    instance_id: '',
                    status: 'disconnected',
                  });
                  setImportMode('auto');
                  
                  // Aguardar um pouco antes de recarregar para garantir que o toast seja exibido
                  setTimeout(() => {
                    window.location.reload();
                  }, 500);
                } catch (error: unknown) {
                  const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
                  console.error('Erro ao cadastrar instância:', error);
                  toast.error(`Erro ao cadastrar instância: ${errorMessage}`);
                } finally {
                  setIsImporting(false);
                }
              }}
              disabled={
                (importMode === 'auto' && !selectedInstanceToImport) ||
                (importMode === 'manual' && (!manualInstanceData.instance_name.trim() || !manualInstanceData.instance_key.trim())) ||
                isImporting
              }
            >
              {isImporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Importando...
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  Importar Instância
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmação para deletar contato */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir Contato</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir este contato? Ele será marcado como inativo, mas poderá ser reativado se aparecer novamente em uma nova importação.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setContactToDelete(null);
              }}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => contactToDelete && handleDeleteContact(contactToDelete)}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmação para deletar todos */}
      <Dialog open={deleteAllDialogOpen} onOpenChange={setDeleteAllDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Excluir Todos os Contatos
            </DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir todos os {contactsData?.contacts?.length || 0} contatos desta instância? Eles serão marcados como inativos, mas poderão ser reativados se aparecerem novamente em uma nova importação.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteAllDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAll}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Excluindo...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Excluir Todos
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de detalhes do contato */}
      <Dialog open={contactDetailsOpen} onOpenChange={setContactDetailsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              Detalhes do Contato
            </DialogTitle>
          </DialogHeader>
          
          {selectedContact && (
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-6">
                {/* Informações Básicas */}
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    {selectedContact.ev_profile_pic_url ? (
                      <img
                        src={selectedContact.ev_profile_pic_url}
                        alt={selectedContact.ev_push_name || 'Sem nome'}
                        className="h-20 w-20 rounded-full object-cover border-2 border-border"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center border-2 border-border">
                        <Users className="h-10 w-10 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-semibold">
                          {selectedContact.ev_push_name || 'Sem nome'}
                        </h3>
                        {selectedContact.ev_is_group && (
                          <Badge variant="secondary">
                            <Users className="h-3 w-3 mr-1" />
                            Grupo
                          </Badge>
                        )}
                        {!selectedContact.is_active && (
                          <Badge variant="outline">
                            Inativo
                          </Badge>
                        )}
                        {selectedContact.ev_is_saved && (
                          <Badge variant="default">
                            Salvo nos Contatos
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          <span>{selectedContact.ev_remote_jid?.replace('@s.whatsapp.net', '') || 'N/A'}</span>
                        </div>
                        {selectedContact.ev_type && (
                          <div className="flex items-center gap-1">
                            <Tag className="h-3 w-3" />
                            <span>{selectedContact.ev_type}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Informações da Evolution API */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    Informações da Evolution API
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">ID (Evolution):</span>
                      <p className="font-mono text-xs mt-1 break-all">{selectedContact.ev_id}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Remote JID:</span>
                      <p className="font-mono text-xs mt-1 break-all">{selectedContact.ev_remote_jid || 'N/A'}</p>
                    </div>
                    {selectedContact.ev_instance_id && (
                      <div>
                        <span className="text-muted-foreground">Instance ID:</span>
                        <p className="font-mono text-xs mt-1 break-all">{selectedContact.ev_instance_id}</p>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground">Tipo:</span>
                      <p className="mt-1">{selectedContact.ev_type || 'N/A'}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Informações do Sistema */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Informações do Sistema
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Fonte de Importação:</span>
                      <p className="mt-1">
                        {selectedContact.import_source === 'evolution_api' && 'Evolution API'}
                        {selectedContact.import_source === 'manual' && 'Manual'}
                        {selectedContact.import_source === 'crm_sync' && 'Sincronização CRM'}
                        {selectedContact.import_source === 'migration' && 'Migração'}
                        {!selectedContact.import_source && 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Status:</span>
                      <p className="mt-1">
                        <Badge variant={selectedContact.is_active ? "default" : "outline"}>
                          {selectedContact.is_active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </p>
                    </div>
                    {selectedContact.created_at && (
                      <div>
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Criado em:
                        </span>
                        <p className="mt-1 text-xs">
                          {new Date(selectedContact.created_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    )}
                    {selectedContact.last_seen_at && (
                      <div>
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Última vez visto:
                        </span>
                        <p className="mt-1 text-xs">
                          {new Date(selectedContact.last_seen_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    )}
                    {selectedContact.deleted_at && (
                      <div>
                        <span className="text-muted-foreground">Marcado como inativo em:</span>
                        <p className="mt-1 text-xs text-destructive">
                          {new Date(selectedContact.deleted_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    )}
                  </div>
                  
                  {selectedContact.tags && selectedContact.tags.length > 0 && (
                    <div>
                      <span className="text-muted-foreground text-sm">Tags:</span>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {selectedContact.tags.map((tag: string, idx: number) => (
                          <Badge key={idx} variant="outline">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {selectedContact.notes && (
                    <div>
                      <span className="text-muted-foreground text-sm">Notas:</span>
                      <p className="mt-1 text-sm bg-muted/50 p-2 rounded">{selectedContact.notes}</p>
                    </div>
                  )}
                </div>

                {/* Histórico de Mudanças */}
                {contactHistory.length > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Histórico de Mudanças
                      </h4>
                      <div className="space-y-2">
                        {contactHistory.map((entry: any, idx: number) => (
                          <div key={idx} className="border rounded p-3 space-y-1">
                            <div className="flex items-center justify-between">
                              <Badge variant={
                                entry.change_type === 'created' ? 'default' :
                                entry.change_type === 'updated' ? 'secondary' :
                                entry.change_type === 'deleted' ? 'destructive' :
                                'outline'
                              }>
                                {entry.change_type === 'created' && 'Criado'}
                                {entry.change_type === 'updated' && 'Atualizado'}
                                {entry.change_type === 'deleted' && 'Inativado'}
                                {entry.change_type === 'reactivated' && 'Reativado'}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {new Date(entry.changed_at).toLocaleString('pt-BR')}
                              </span>
                            </div>
                            {entry.changed_fields && entry.changed_fields.length > 0 && (
                              <p className="text-xs text-muted-foreground">
                                Campos alterados: {entry.changed_fields.join(', ')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {isLoadingHistory && (
                  <div className="text-center py-4">
                    <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                    <p className="text-xs text-muted-foreground mt-2">Carregando histórico...</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setContactDetailsOpen(false)}>
              Fechar
            </Button>
            {selectedContact && !selectedContact.is_active && (
              <Button
                variant="destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  setContactDetailsOpen(false);
                  setContactToDelete(selectedContact.id);
                  setDeleteDialogOpen(true);
                }}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Excluir Permanentemente
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
