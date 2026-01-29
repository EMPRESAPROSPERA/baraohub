import React, { useEffect, useState } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { EvolutionN8nSetup } from '@/modules/plataforma/atendimento/_base/components/evolution-setup/EvolutionN8nSetup';
import { Button } from "@/core/ui/library/button";
import { Input } from "@/core/ui/library/input";
import { Label } from "@/core/ui/library/label";
import { Badge } from "@/core/ui/library/badge";
import { Alert, AlertDescription } from "@/core/ui/library/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/core/ui/library/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/core/ui/library/tabs";
import { Activity, AlertCircle, AlertTriangle, Building2, Calendar, CheckCircle, Clock, Copy, FileText, Info, Loader2, MessageSquare, Phone, Plus, RefreshCw, Search, Settings, Tag, Trash2, Users, Webhook, X } from 'lucide-react';
import { useWhatsAppIntegration } from '@/integrations/evolution';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/core/ui/library/dialog";
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { createSetupProcess, executeSetupStep } from '@/modules/plataforma/atendimento/_base/services/n8nSetupService';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
// import { getContactsByInstance, deleteContact, deleteAllContactsFromInstance, getContactHistory } from '@/modules/plataforma/atendimento/_base/services/contactsService'; // Módulo isolado
import { getN8nWebhookUrl } from '@/core/helpers/getN8nWebhookUrl';
import { Separator } from "@/core/ui/library/separator";
import { ScrollArea } from "@/core/ui/library/scroll-area";
import { getLovableConfig } from '@/modules/plataforma/sistema/_base/configs/lovable-loader';
import { getAllSupabaseCredentials } from '@/core/systems/database/helpers/getSupabaseCredentials';
import { InstanceCard } from './subcomponents/InstanceCard';
import { InstanceDetails } from './subcomponents/InstanceDetails';
import { Contact, ContactData, EvolutionSettings, MessageData, WebhookConfig, WhatsAppIntegration } from '../../types/whatsapp.types';

// Tab Components
import { BasicSettingsTab } from './subcomponents/tabs/BasicSettingsTab';
import { AccessControlTab } from './subcomponents/tabs/AccessControlTab';
import { AutomationTab } from './subcomponents/tabs/AutomationTab';
import { EvolutionSettingsTab } from './subcomponents/tabs/EvolutionSettingsTab';
import { WebhookSettingsTab } from './subcomponents/tabs/WebhookSettingsTab';
import { ContactsTab } from './subcomponents/tabs/ContactsTab';
import { MessagesTab } from './subcomponents/tabs/MessagesTab';

// Helper functions for contacts
async function getContactsByInstance(instanceId: string, options?: { activeOnly?: boolean; limit?: number; offset?: number }) {
  const limit = options?.limit || 100;
  const from = options?.offset || 0;
  
  let query = supabase
    .schema('mod_attendance')
    .from(TABLES.ATTENDANCE_CONTACTS_INTERNAL)
    .select('*', { count: 'exact' })
    .eq('instance_id', instanceId)
    .order('ev_updated_at', { ascending: false })
    .range(from, from + limit - 1);
  
  if (options?.activeOnly) {
    query = query.eq('is_active', true);
  }
  
  return await query;
}

async function deleteContact(contactId: string, _userId?: string) {
  const result = await supabase
    .schema('mod_attendance')
    .from(TABLES.ATTENDANCE_CONTACTS_INTERNAL)
    .delete()
    .eq('id', contactId);
  
  return {
    success: !result.error,
    error: result.error?.message,
    data: result.data
  };
}

async function deleteAllContactsFromInstance(instanceId: string, _userId?: string) {
  const result = await supabase
    .schema('mod_attendance')
    .from(TABLES.ATTENDANCE_CONTACTS_INTERNAL)
    .delete()
    .eq('instance_id', instanceId);
  
  return {
    success: !result.error,
    error: result.error?.message,
    deletedCount: result.count
  };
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

/**
 * Normaliza mensagens vindas do n8n (Evolution API) para o formato do banco de dados Nexus.
 */
export function normalizeMessagesFromN8n(messages: unknown[]): unknown[] {
  if (!Array.isArray(messages)) return [];

  return messages.map(msg => {
    const m = msg as any;
    let content = '';
    const msgData = m.message || {};
    
    if (msgData.conversation) {
      content = msgData.conversation;
    } else if (msgData.extendedTextMessage?.text) {
      content = msgData.extendedTextMessage.text;
    } else if (msgData.imageMessage?.caption) {
      content = msgData.imageMessage.caption;
    } else if (msgData.videoMessage?.caption) {
      content = msgData.videoMessage.caption;
    } else if (m.content) {
      content = m.content;
    }

    const fromMe = m.key?.fromMe || false;

    return {
      whatsapp_message_id: m.key?.id || m.id,
      remote_jid: m.key?.remoteJid || m.remoteJid,
      content: content,
      sender_type: fromMe ? 'agent' : 'client',
      timestamp: m.messageTimestamp 
        ? new Date(m.messageTimestamp * 1000).toISOString() 
        : new Date().toISOString(),
      status: 'received',
      metadata: {
        evolution_msg: m
      }
    };
  });
}

/**
 * Salva mensagens em lotes no banco de dados.
 */
export async function saveMessagesInBatches(
  messages: unknown[], 
  instanceId: string, 
  setupId: string, 
  onProgress?: (progress: { current: number; total: number }) => void
) {
  const BATCH_SIZE = 50;
  const total = messages.length;
  
  for (let i = 0; i < total; i += BATCH_SIZE) {
    const batch = messages.slice(i, i + BATCH_SIZE).map(msg => ({
      ...(msg as any),
      instance_id: instanceId,
      setup_id: setupId
    }));

    const { error } = await supabase
      .schema('mod_attendance')
      .from('whatsapp_messages_internal')
      .upsert(batch, { onConflict: 'whatsapp_message_id' });

    if (error) {
      console.error('Erro ao salvar lote de mensagens:', error);
      throw error;
    }

    if (onProgress) {
      onProgress({ current: Math.min(i + BATCH_SIZE, total), total });
    }
  }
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
  const [availableInstances, setAvailableInstances] = useState<unknown[]>([]);
  const [isLoadingInstances, setIsLoadingInstances] = useState(false);
  const [selectedInstanceToImport, setSelectedInstanceToImport] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importMode, setImportMode] = useState<'auto' | 'manual'>('auto');
  const [manualInstanceData, setManualInstanceData] = useState({
    instance_name: '',
    instance_key: '',
    instance_id: '',
    instance_id: '',
    status: 'disconnected' as 'connected' | 'disconnected',
  });

  // Contact filtering state
  const [contactFilterType, setContactFilterType] = useState<'all' | 'individual' | 'group'>('all');
  const [contactFilterStatus, setContactFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [contactSearchTerm, setContactSearchTerm] = useState('');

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
  
  const [groups, setGroups] = useState<unknown[]>([]); // Scope Sets disponíveis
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
  const [contactsData, setContactsData] = useState<unknown>(null);
  const [messagesData, setMessagesData] = useState<unknown>(null);
  const [setupId, setSetupId] = useState<string | null>(null);
  const [n8nWebhookUrl, setN8nWebhookUrl] = useState<string | null>(null);
  const [setupStepCreateData, setSetupStepCreateData] = useState<unknown>(null);
  const [isImportingContacts, setIsImportingContacts] = useState(false);
  const [isImportingMessages, setIsImportingMessages] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [contactDetailsOpen, setContactDetailsOpen] = useState(false);
  const [deleteInstanceDialogOpen, setDeleteInstanceDialogOpen] = useState(false);
  const [instanceToDelete, setInstanceToDelete] = useState<string | null>(null);
  const [selectedContact, setSelectedContact] = useState<unknown | null>(null);
  const [contactHistory, setContactHistory] = useState<unknown[]>([]);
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
          setups?.forEach((setup: unknown) => {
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
        incompleteSetupsData?.forEach((item: unknown) => {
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
        hub_company_id: (integration as unknown).hub_company_id,
        scope_set_id: (integration as unknown).scope_set_id,
        is_global: (integration as unknown).is_global,
        effective_scope: (integration as unknown).effective_scope,
      });
      
      setConfig(prev => ({
        ...prev,
        instance_name: integration.instance_name || prev.instance_name,
        api_key: (integration as unknown).instance_key || prev.api_key,
        api_url: integration.api_url || prev.api_url || 'https://api.chatprospero.com.br',
        webhook_url: prev.webhook_url || '',
        auto_reply: integration.auto_reply ?? prev.auto_reply,
        auto_reply_message: integration.auto_reply_message || prev.auto_reply_message,
        business_hours_enabled: integration.business_hours_enabled ?? prev.business_hours_enabled,
        business_hours_start: integration.business_hours_start || prev.business_hours_start,
        business_hours_end: integration.business_hours_end || prev.business_hours_end,
        // Sistema Novo de Multi-Tenancy - sempre atualizar do banco
        hub_company_id: (integration as unknown).hub_company_id ?? null,
        scope_set_id: (integration as unknown).scope_set_id ?? null,
        is_global: (integration as unknown).is_global !== undefined ? (integration as unknown).is_global : true,
        effective_scope: (integration as unknown).effective_scope || 'global',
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
            const validContacts = contactsResult.data.filter((c: unknown) => c.instance_id === selectedId);
            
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
  const updateConfig = (field: string, value: unknown) => {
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
      const scopeConfig: unknown = {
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
      queryClient.setQueryData(['whatsapp-instances'], (oldData: unknown) => {
        if (!oldData) return oldData;
        return oldData.map((item: unknown) => 
          item.id === selectedId 
            ? { ...item, ...data }
            : item
        );
      });

      // Invalidar e refetch em background (não aguardar)
      queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });

      toast.success('Configurações de escopo salvas com sucesso!');
    } catch (error: unknown) {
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
      delete (configToSave as unknown).api_key;
      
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
    } catch (error: unknown) {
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
    } catch (error: unknown) {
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
          instance_name: (setupStepCreateData as unknown)?.instance_name || config.instance_name,
          hub_company_id: companyId,
          data: {
            instance_name: (setupStepCreateData as unknown)?.instance_name || config.instance_name,
            hub_company_id: companyId,
            action_type: 'find_contacts',
            import_all: true,
          },
        },
        userId
      );

      const resultData = result.data as unknown;

      if (result.success && resultData) {
        const totalContacts = resultData.total || 0;
        const imported = resultData.imported || 0;
        const updatedCount = resultData.updated || 0;
        const addedCount = resultData.added || 0;
        const deletedCount = resultData.deleted || 0;
        const reactivatedCount = resultData.reactivated || 0;
        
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
    } catch (error: unknown) {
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

  const refetchContacts = async () => {
    if (!selectedId) return;
    try {
      const contactsResult = await getContactsByInstance(selectedId, { activeOnly: true });
      if (contactsResult.data) {
        const { data: setupData } = await supabase
          .schema('mod_attendance')
          .from(TABLES.ATTENDANCE_N8N_SETUPS)
          .select('step_contacts_total, step_contacts_imported, step_contacts_status')
          .eq('instance_id', selectedId)
          .maybeSingle();

        setContactsData({
          contacts: contactsResult.data as Contact[],
          total: setupData?.step_contacts_total || contactsResult.count || contactsResult.data.length,
          imported: setupData?.step_contacts_imported || contactsResult.count || contactsResult.data.length,
          status: setupData?.step_contacts_status || 'pending',
        });
      }
    } catch (e) {
      console.error('Error refetching contacts', e);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!userId) return;

    setIsDeleting(true);
    try {
      const result = await deleteContact(contactId, userId);
      if (result.success) {
        toast.success('Contato excluído com sucesso');
        await refetchContacts();
      } else {
        toast.error('Erro ao excluir contato: ' + result.error);
      }
    } catch {
      toast.error('Erro ao excluir contato');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteAllContacts = async () => {
    if (!selectedId || !userId) return;
    
    if (!confirm('Tem certeza que deseja excluir TODOS os contatos desta instância? Esta ação não pode ser desfeita.')) {
      return;
    }

    setIsDeleting(true);
    try {
      const result = await deleteAllContactsFromInstance(selectedId, userId);
      if (result.success) {
        toast.success(`${result.deletedCount || 0} contatos excluídos com sucesso`);
        await refetchContacts();
      } else {
        toast.error('Erro ao excluir contatos: ' + result.error);
      }
    } catch {
      toast.error('Erro ao excluir contatos');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleViewContactDetails = (contact: Contact) => {
    console.log('View contact:', contact);
    toast.info(`Detalhes do contato: ${contact.ev_push_name || 'Desconhecido'}`);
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
      let currentPage = 1;
      let totalPages = 1;
      let hasNextPage = true;
      let totalAccumulated = 0;

      console.log('[WhatsAppConfig] 🔄 Iniciando loop de paginação e salvamento por página...');

      while (hasNextPage) {
        console.log('[WhatsAppConfig] 📄 Buscando página', currentPage);
        
        const result = await executeSetupStep(
          setupId,
          'import_messages',
          n8nWebhookUrl,
          {
            instance_id: selectedId,
            instance_name: (setupStepCreateData as unknown)?.instance_name || config.instance_name,
            hub_company_id: companyId,
            data: {
              instance_id: selectedId,
              instance_name: config.instance_name,
              hub_company_id: companyId,
              import_media: true,
              page: currentPage,
              supabase: supabaseConfig as unknown,
            },
          },
          userId
        );

        if (!result.success) {
          throw new Error(result.error || `Falha ao buscar página ${currentPage}`);
        }

        let pageMessages: unknown[] = [];
        if (Array.isArray(result.data)) {
          pageMessages = result.data;
        } else if (result.data && typeof result.data === 'object' && Array.isArray((result.data as unknown).messages)) {
          pageMessages = (result.data as unknown).messages;
        }

        if (pageMessages.length > 0) {
          const firstMessage = pageMessages[0];
          totalPages = firstMessage?.ev__page_total || totalPages;
          hasNextPage = (firstMessage?.ev__page_current || currentPage) < totalPages;

          toast.info(`Processando página ${currentPage} de ${totalPages}...`);

          // Salvar esta página IMEDIATAMENTE antes de buscar a próxima
          const normalized = normalizeMessagesFromN8n(pageMessages);
          totalAccumulated += normalized.length;
          
          await saveMessagesInBatches(
            normalized,
            selectedId,
            setupId,
            (progressData) => {
              setMessagesData({
                total: totalPages * normalized.length, // Estimativa
                imported: totalAccumulated - normalized.length + progressData.current,
                status: 'processing',
              });
            }
          );
        } else {
          hasNextPage = false;
        }

        currentPage++;
      }

      toast.success(`Importação concluída! ${totalAccumulated} mensagens processadas.`);
      setMessagesData({
        total: totalAccumulated,
        imported: totalAccumulated,
        status: 'completed',
      });
    } catch (error: unknown) {
      console.error('Erro ao importar mensagens:', error);
      toast.error(error?.message || 'Erro ao importar mensagens');
    } finally {
      setIsImportingMessages(false);
    }
  };

  const handleTestConnection = async (integrationId?: string) => {
    const targetId = integrationId || selectedId;
    let finalSetupId = setupId;
    let finalN8nWebhookUrl = n8nWebhookUrl;
    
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
                  hub_company_id: companyId,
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

              const setupData = updatedSetup as unknown;
              const connectionStatus = setupData?.step_connect_data?.status || setupData?.step_connect_status;
              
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
          } catch (error: unknown) {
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
    if (!integration.api_key && !(integration as unknown).instance_key) {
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
          const freshWebhookUrl = await getWebhookUrl();
          console.log('[handleTestConnection] ✅ Usando URL do N8N:', freshWebhookUrl.substring(0, 100));
          const newSetupId = await createSetupProcess(
            targetId,
            companyId,
            freshWebhookUrl, // ✅ Usar URL do N8N
            userId
          );
          
          console.log('[handleTestConnection] ✅ Setup criado:', {
            setupId: newSetupId,
            webhookUrl: freshWebhookUrl,
          });
          
          finalSetupId = newSetupId;
          finalN8nWebhookUrl = freshWebhookUrl;
          setSetupId(finalSetupId);
          setN8nWebhookUrl(finalN8nWebhookUrl);
        } catch (createError: unknown) {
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
            hub_company_id: companyId,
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

        const setupData = updatedSetup as unknown;
        const connectionStatus = setupData?.step_connect_data?.status || setupData?.step_connect_status;
        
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
    } catch (error: unknown) {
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
    } catch {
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

  const handleDisconnect = async (_integrationId: string) => {
    try {
      // Aqui você implementaria a lógica para desconectar
      // Por enquanto, apenas mostra uma mensagem
      toast.info('Funcionalidade de desconexão será implementada em breve');
    } catch {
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
                <InstanceCard 
                  key={integration.id}
                  integration={integration as WhatsAppIntegration}
                  connectionLogs={connectionLogs}
                  incompleteSetups={incompleteSetups}
                  selectedId={selectedId}
                  setupId={setupId}
                  isConnecting={isConnecting}
                  isTesting={testConnection.isPending}
                  isDeleting={deleteIntegration.isPending}
                  companyId={companyId}
                  onConfigure={async (id) => {
                    // Logic moved from original button
                    if (selectedId === id) {
                      setSelectedId('');
                    } else {
                      setSelectedId(id);
                    }
                  }}
                  onContinueSetup={(id) => {
                    setSetupDialogInstanceId(id);
                    handleModalOpenChange('setup', true);
                  }}
                  onConnect={handleConnect}
                  onDisconnect={handleDisconnect}
                  onTest={handleTestConnection}
                  onDelete={(id) => {
                    setInstanceToDelete(id);
                    setDeleteInstanceDialogOpen(true);
                  }}
                />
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

              <TabsContent value="basic" className="p-6 space-y-6 mt-0">
                <BasicSettingsTab 
                  config={config} 
                  onUpdateConfig={updateConfig} 
                  onSave={handleSave} 
                  onTest={() => handleTestConnection(selectedId)} 
                  onDelete={() => {
                    if (confirm('Tem certeza que deseja excluir esta integração?')) {
                      deleteIntegration.mutate(selectedId);
                      setSelectedId('');
                    }
                  }}
                  isSaving={saveIntegration.isPending}
                  isTesting={testConnection.isPending}
                  isDeleting={deleteIntegration.isPending}
                  connectionStatus={connectionStatus}
                  lastError={connectionLogs[selectedId]}
                />
              </TabsContent>

              {/* Tab: Controle de Acesso */}
              <TabsContent value="access" className="space-y-6">
                <AccessControlTab 
                  config={config} 
                  onUpdateConfig={updateConfig} 
                  onSave={handleSaveScope} 
                  isSaving={saveIntegration.isPending}
                  companies={companies}
                  groups={groups}
                />
              </TabsContent>

              {/* Tab: Automações */}
              <TabsContent value="automation" className="space-y-6">
                <AutomationTab 
                  config={config} 
                  onUpdateConfig={updateConfig} 
                />
              </TabsContent>

              {/* Tab: Settings (Evolution) - Configurações da instância selecionada */}
              <TabsContent value="settings" className="p-6 space-y-4 mt-0">
                <EvolutionSettingsTab 
                  settings={evolutionSettings} 
                  onUpdate={(key, value) => {
                    setEvolutionSettings(prev => ({ ...prev, [key]: value }));
                  }}
                  onSave={handleSaveSettings} 
                  isSaving={isSavingSettings}
                  isLoading={isLoadingSettings}
                  instanceName={config.instance_name || selectedId}
                />
              </TabsContent>

              {/* Tab: Webhooks - Configurações da instância selecionada */}
              <TabsContent value="webhooks" className="p-6 space-y-4 mt-0">
                <WebhookSettingsTab 
                  config={webhookConfig}
                  onUpdate={(key, value) => {
                    setWebhookConfig(prev => ({ ...prev, [key]: value }));
                  }}
                  onSave={handleSaveWebhooks} 
                  isSaving={isSavingSettings}
                  isLoading={isLoadingSettings}
                  instanceName={config.instance_name || selectedId}
                  availableEvents={AVAILABLE_EVENTS}
                  recommendedEvents={RECOMMENDED_EVENTS}
                />
              </TabsContent>

              {/* Tab: Contatos */}
              <TabsContent value="contacts" className="space-y-4">
                <ContactsTab 
                  contactsData={contactsData}
                  isLoading={isLoadingSettings}
                  instanceName={config.instance_name || selectedId}
                  onImport={handleImportContacts}
                  isImporting={isImportingContacts}
                  setupId={setupId}
                  n8nWebhookUrl={n8nWebhookUrl}
                  onDelete={handleDeleteContact}
                  onDeleteAll={handleDeleteAllContacts}
                  filterType={contactFilterType}
                  setFilterType={setContactFilterType}
                  filterStatus={contactFilterStatus}
                  setFilterStatus={setContactFilterStatus}
                  searchTerm={contactSearchTerm}
                  setSearchTerm={setContactSearchTerm}
                  contactsData={contactsData}
                  onViewDetails={handleViewContactDetails}
                />
              </TabsContent>

              {/* Tab: Mensagens - Dados da instância selecionada */}
              {/* Tab: Mensagens - Dados da instância selecionada */}
              <TabsContent value="messages" className="p-6 space-y-4 mt-0">
                <MessagesTab 
                  messagesData={messagesData}
                  instanceName={config.instance_name || selectedId}
                  onImport={handleImportMessages}
                  isImporting={isImportingMessages}
                  setupId={setupId}
                  n8nWebhookUrl={n8nWebhookUrl}
                  contactsData={contactsData}
                />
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
                      incompleteSetupsData?.forEach((item: unknown) => {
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
                            incompleteSetupsData?.forEach((item: unknown) => {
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
                      try {
                        handleDeleteAllContacts(selectedId);
                        toast.success('Todos os contatos foram removidos localmente.');
                      } catch (error: unknown) {
                        toast.error(error?.message || 'Erro ao excluir contatos');
                      }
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
                  } catch (error: unknown) {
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
                    const availableInstancesFiltered = instancesArray.filter((inst: unknown) => {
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
                    {availableInstances.map((instance: unknown) => {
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
                      (inst: unknown) => (inst.instanceName || inst.name || inst.instance_name) === selectedInstanceToImport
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
                        {contactHistory.map((entry: unknown, idx: number) => (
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
