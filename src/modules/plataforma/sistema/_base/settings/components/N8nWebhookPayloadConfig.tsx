/**
 * Configuração Visual de Payloads N8N
 * 
 * Interface visual completa para configurar a estrutura do envelope enviado ao N8N.
 * Permite definir campos, mapeamentos, variáveis e estrutura completa de forma visual.
 * 
 * Acesso restrito a Super Admin apenas.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useIsSuperAdmin } from '@/core/modules/users/hooks/useUserPermissions';
import { useToast } from '@/core/ui/hooks/useToast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Label } from '@/core/ui/library/label';
import { Textarea } from '@/core/ui/library/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/core/ui/library/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Badge } from '@/core/ui/library/badge';
import { ScrollArea } from '@/core/ui/library/scroll-area';
import { Separator } from '@/core/ui/library/separator';
import { Switch } from '@/core/ui/library/switch';
import { 
  AlertCircle, 
  CheckCircle2, 
  ChevronDown, 
  ChevronRight, 
  Code, 
  Copy, 
  Database, 
  Edit, 
  Eye,
  Info,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Tag,
  Trash2,
  Variable,
  X
} from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/core/ui/library/alert-dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/core/ui/library/collapsible';

/**
 * Tipos de valor de campo
 */
type FieldValueType = 'fixed' | 'variable' | 'database' | 'nested';

interface FieldConfig {
  key: string;
  valueType: FieldValueType;
  fixedValue?: unknown;
  variableName?: string;
  databaseTable?: string;
  databaseColumn?: string;
  nestedFields?: FieldConfig[];
  enabled: boolean;
  description?: string;
}

interface EnvelopeSection {
  name: string;
  key: string;
  fields: FieldConfig[];
  enabled: boolean;
  description?: string;
}

interface EnvelopeTemplate {
  action_type: string;
  schema_version: string;
  sections: EnvelopeSection[];
  description?: string;
  is_active: boolean;
  is_base_template: boolean; // Template base que não pode ser deletado
}

interface SavedConfig {
  id?: string;
  action_type: string;
  envelope_template: EnvelopeTemplate;
  description?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface N8nVariable {
  id?: string;
  variable_name: string;
  display_name: string;
  description?: string;
  variable_type: 'fixed' | 'computed' | 'database' | 'function';
  value_config: Record<string, unknown>;
  category?: string;
  tags?: string[];
  is_active: boolean;
  is_system: boolean;
  is_global: boolean;
  hub_company_id?: string;
  created_at?: string;
  updated_at?: string;
}

// Tipos de ações disponíveis
const actionTypes = [
  { value: 'create_instance', label: 'Criar Instância', icon: '🚀' },
  { value: 'instance_connect', label: 'Conectar Instância', icon: '📱' },
  { value: 'find_contacts', label: 'Importar Contatos', icon: '👥' },
  { value: 'import_messages', label: 'Importar Mensagens', icon: '💬' },
  { value: 'import_conversation', label: 'Importar Conversa', icon: '💭' },
  { value: 'settings', label: 'Configurar Settings', icon: '⚙️' },
  { value: 'webhooks', label: 'Configurar Webhooks', icon: '🔗' },
  { value: 'send_message', label: 'Enviar Mensagem', icon: '📤' },
  { value: 'delete_instance', label: 'Deletar Instância', icon: '🗑️' },
  { value: 'connection_state', label: 'Estado da Conexão', icon: '🔌' },
];

// Variáveis disponíveis
const availableVariables = [
  { value: 'instance_id', label: 'ID da Instância', description: 'ID interno da instância' },
  { value: 'instance_name', label: 'Nome da Instância', description: 'Nome da instância Evolution' },
  { value: 'hub_company_id', label: 'ID da Empresa', description: 'ID da empresa (multi-tenant)' },
  { value: 'user_id', label: 'ID do Usuário', description: 'ID do usuário que executou a ação' },
  { value: 'setup_id', label: 'ID do Setup', description: 'ID do processo de setup' },
  { value: 'timestamp', label: 'Timestamp', description: 'Data/hora atual em ISO' },
  { value: 'server_url', label: 'URL do Servidor Evolution', description: 'URL base da Evolution API' },
  { value: 'api_key_global', label: 'API Key Global', description: 'Chave de API da Evolution' },
];

// Estrutura padrão base do envelope
const getBaseEnvelopeStructure = (): EnvelopeTemplate => ({
  action_type: '',
  schema_version: '1.0',
  sections: [
    {
      name: 'Request',
      key: 'request',
      enabled: true,
      description: 'Informações da requisição',
      fields: [
        { key: 'req_action', valueType: 'variable', variableName: 'action_type', enabled: true },
        { key: 'req_source', valueType: 'fixed', fixedValue: 'frontend', enabled: true },
        { key: 'req_execution_mode', valueType: 'fixed', fixedValue: 'production', enabled: true },
      ],
    },
    {
      name: 'Context',
      key: 'context',
      enabled: true,
      description: 'Contexto do sistema',
      fields: [
        { key: 'sys_instance_id', valueType: 'variable', variableName: 'instance_id', enabled: true },
        { key: 'sys_hub_company_id', valueType: 'variable', variableName: 'hub_company_id', enabled: true },
        { key: 'sys_company_id', valueType: 'variable', variableName: 'hub_company_id', enabled: true },
        { key: 'sys_assigned_to', valueType: 'variable', variableName: 'user_id', enabled: true },
        { key: 'sys_setup_id', valueType: 'variable', variableName: 'setup_id', enabled: false },
      ],
    },
    {
      name: 'Integrations - Evolution',
      key: 'integrations.evolution',
      enabled: true,
      description: 'Configurações da Evolution API',
      fields: [
        { key: 'ev_server_url', valueType: 'variable', variableName: 'server_url', enabled: true },
        { key: 'ev_api_key_global', valueType: 'variable', variableName: 'api_key_global', enabled: true },
        { key: 'ev_instance_name', valueType: 'variable', variableName: 'instance_name', enabled: true },
        { key: 'ev_instance_id', valueType: 'database', databaseTable: `mod_attendance.${TABLES.ATTENDANCE_INSTANCES}`, databaseColumn: 'instance_id', enabled: false },
      ],
    },
    {
      name: 'Integrations - Supabase',
      key: 'integrations.supabase',
      enabled: true,
      description: 'Configurações do Supabase',
      fields: [
        { key: 'sb_project_id', valueType: 'database', databaseTable: TABLES.HUB_COMPANIES, databaseColumn: 'id', enabled: true },
        { key: 'sb_project_ref', valueType: 'database', databaseTable: TABLES.HUB_COMPANIES, databaseColumn: 'id', enabled: true },
        { key: 'sb_url', valueType: 'fixed', fixedValue: '{{supabase_url}}', enabled: true },
        { key: 'sb_anon_key', valueType: 'fixed', fixedValue: '{{supabase_anon_key}}', enabled: true },
        { key: 'sb_service_role_key', valueType: 'fixed', fixedValue: '{{supabase_service_role_key}}', enabled: false },
      ],
    },
    {
      name: 'Target - WhatsApp',
      key: 'target.whatsapp',
      enabled: false,
      description: 'Informações do destinatário WhatsApp',
      fields: [
        { key: 'wp_remote_jid', valueType: 'variable', variableName: 'remote_jid', enabled: true },
        { key: 'wp_number', valueType: 'variable', variableName: 'number', enabled: true },
      ],
    },
    {
      name: 'Options',
      key: 'options',
      enabled: true,
      description: 'Opções da requisição',
      fields: [
        { key: 'opt_limit', valueType: 'fixed', fixedValue: 50, enabled: true },
      ],
    },
    {
      name: 'Payload',
      key: 'payload',
      enabled: true,
      description: 'Dados específicos da ação',
      fields: [],
    },
    {
      name: 'Legacy Data',
      key: 'legacy.data',
      enabled: true,
      description: 'Dados no formato antigo (compatibilidade)',
      fields: [
        { key: 'action_type', valueType: 'variable', variableName: 'action_type', enabled: true },
        { key: 'instance_id', valueType: 'variable', variableName: 'instance_id', enabled: true },
        { key: 'hub_company_id', valueType: 'variable', variableName: 'hub_company_id', enabled: true },
        { key: 'ev_instance_name', valueType: 'variable', variableName: 'instance_name', enabled: true },
      ],
    },
  ],
  is_base_template: true,
  is_active: true,
});

export const N8nWebhookPayloadConfig: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isSuperAdmin = useIsSuperAdmin();
  const [selectedAction, setSelectedAction] = useState<string>('create_instance');
  const [envelopeTemplate, setEnvelopeTemplate] = useState<EnvelopeTemplate>(getBaseEnvelopeStructure());
  const [description, setDescription] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['request', 'context']));
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [configToDelete, setConfigToDelete] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<{ sectionKey: string; fieldIndex: number } | null>(null);
  
  // Estados para variáveis
  const [editingVariable, setEditingVariable] = useState<N8nVariable | null>(null);
  const [variableForm, setVariableForm] = useState<Partial<N8nVariable>>({
    variable_name: '',
    display_name: '',
    description: '',
    variable_type: 'fixed',
    value_config: {},
    category: 'custom',
    tags: [],
    is_active: true,
    is_global: false,
  });

  // Carregar configurações salvas
  const { data: savedConfigs, isLoading: isLoadingConfigs } = useQuery({
    queryKey: ['n8n-envelope-configs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.N8N_WEBHOOK_PAYLOAD_CONFIGS)
        .select('*')
        .order('action_type', { ascending: true });

      if (error) {
        if (error.code === 'PGRST116' || error.code === '42P01' || error.code === 'PGRST301') {
          return [];
        }
        throw error;
      }

      return (data || []).map((config: unknown) => {
        try {
          return {
            ...config,
            envelope_template: typeof config.envelope_template === 'string' 
              ? JSON.parse(config.envelope_template) 
              : config.envelope_template,
          };
        } catch {
          return config;
        }
      }) as SavedConfig[];
    },
    enabled: isSuperAdmin,
  });

  // Carregar variáveis customizadas
  const { data: customVariables, isLoading: isLoadingVariables, refetch: refetchVariables } = useQuery({
    queryKey: ['n8n-variables'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(TABLES.N8N_VARIABLES)
        .select('*')
        .eq('is_active', true)
        .order('display_name', { ascending: true });

      if (error) {
        if (error.code === 'PGRST116' || error.code === '42P01' || error.code === 'PGRST301') {
          return [];
        }
        throw error;
      }

      return (data || []) as N8nVariable[];
    },
    enabled: isSuperAdmin,
  });

  // Combinar variáveis padrão com customizadas
  const allAvailableVariables = useMemo(() => {
    const systemVars = availableVariables.map(v => ({
      ...v,
      isSystem: true,
      isCustom: false,
    }));

    const customVars = (customVariables || []).map(v => ({
      value: v.variable_name,
      label: v.display_name,
      description: v.description || '',
      isSystem: v.is_system,
      isCustom: true,
      variable: v,
    }));

    return [...systemVars, ...customVars];
  }, [customVariables]);

  // Carregar template quando selecionar ação ou config salva
  useEffect(() => {
    if (!savedConfigs) return;

    const saved = savedConfigs.find(c => c.action_type === selectedAction && c.is_active);
    
    if (saved && saved.envelope_template) {
      setEnvelopeTemplate(saved.envelope_template);
      setDescription(saved.description || '');
      setIsActive(saved.is_active);
    } else {
      // Usar template base
      const base = getBaseEnvelopeStructure();
      base.action_type = selectedAction;
      setEnvelopeTemplate(base);
      setDescription('');
      setIsActive(true);
    }
  }, [selectedAction, savedConfigs]);

  // Salvar configuração
  const saveMutation = useMutation({
    mutationFn: async (config: SavedConfig) => {
      // Construir payload base
      const payload: unknown = {
        action_type: config.action_type,
        payload_template: {}, // Campo obrigatório (NOT NULL) - mantido para compatibilidade
        description: config.description || null,
        is_active: config.is_active,
        updated_at: new Date().toISOString(),
      };

      // Tentar incluir envelope_template apenas se a coluna existir
      // Se a migração não foi aplicada, isso será ignorado silenciosamente
      if (config.envelope_template) {
        payload.envelope_template = config.envelope_template;
      }

      if (config.id) {
        const { data, error } = await supabase
          .from(TABLES.N8N_WEBHOOK_PAYLOAD_CONFIGS)
          .update(payload)
          .eq('id', config.id)
          .select()
          .single();
        
        // Se o erro for sobre coluna não encontrada, tentar sem envelope_template
        if (error && error.message?.includes('envelope_template')) {
          delete payload.envelope_template;
          const { data: retryData, error: retryError } = await supabase
            .from(TABLES.N8N_WEBHOOK_PAYLOAD_CONFIGS)
            .update(payload)
            .eq('id', config.id)
            .select()
            .single();
          if (retryError) throw retryError;
          return retryData;
        }
        
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from(TABLES.N8N_WEBHOOK_PAYLOAD_CONFIGS)
          .insert(payload)
          .select()
          .single();
        
        // Se o erro for sobre coluna não encontrada, tentar sem envelope_template
        if (error && error.message?.includes('envelope_template')) {
          delete payload.envelope_template;
          const { data: retryData, error: retryError } = await supabase
            .from(TABLES.N8N_WEBHOOK_PAYLOAD_CONFIGS)
            .insert(payload)
            .select()
            .single();
          if (retryError) throw retryError;
          return retryData;
        }
        
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['n8n-envelope-configs'] });
      toast({
        title: 'Sucesso',
        description: 'Configuração salva com sucesso!',
      });
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao salvar configuração',
        variant: 'destructive',
      });
    },
  });

  const handleSave = () => {
    const existing = savedConfigs?.find(c => c.action_type === selectedAction);
    saveMutation.mutate({
      id: existing?.id,
      action_type: selectedAction,
      envelope_template: { ...envelopeTemplate, action_type: selectedAction },
      description,
      is_active: isActive,
    });
  };

  // Toggle seção expandida
  const toggleSection = (sectionKey: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionKey)) {
      newExpanded.delete(sectionKey);
    } else {
      newExpanded.add(sectionKey);
    }
    setExpandedSections(newExpanded);
  };

  // Adicionar campo
  const addField = (sectionKey: string) => {
    const newTemplate = { ...envelopeTemplate };
    const section = newTemplate.sections.find(s => s.key === sectionKey);
    if (section) {
      section.fields.push({
        key: '',
        valueType: 'fixed',
        enabled: true,
      });
      setEnvelopeTemplate(newTemplate);
      setEditingField({ sectionKey, fieldIndex: section.fields.length - 1 });
    }
  };

  // Remover campo
  const removeField = (sectionKey: string, fieldIndex: number) => {
    const newTemplate = { ...envelopeTemplate };
    const section = newTemplate.sections.find(s => s.key === sectionKey);
    if (section) {
      section.fields.splice(fieldIndex, 1);
      setEnvelopeTemplate(newTemplate);
    }
  };

  // Atualizar campo
  const updateField = (sectionKey: string, fieldIndex: number, updates: Partial<FieldConfig>) => {
    const newTemplate = { ...envelopeTemplate };
    const section = newTemplate.sections.find(s => s.key === sectionKey);
    if (section && section.fields[fieldIndex]) {
      section.fields[fieldIndex] = { ...section.fields[fieldIndex], ...updates };
      setEnvelopeTemplate(newTemplate);
    }
  };

  // Toggle seção habilitada
  const toggleSectionEnabled = (sectionKey: string) => {
    const newTemplate = { ...envelopeTemplate };
    const section = newTemplate.sections.find(s => s.key === sectionKey);
    if (section) {
      section.enabled = !section.enabled;
      setEnvelopeTemplate(newTemplate);
    }
  };

  // Gerar preview do envelope
  const generatePreview = useMemo(() => {
    const preview: unknown = {
      action_type: selectedAction,
      schema_version: envelopeTemplate.schema_version,
    };

    envelopeTemplate.sections.forEach(section => {
      if (!section.enabled) return;

      const sectionValue: unknown = {};
      section.fields.forEach(field => {
        if (!field.enabled || !field.key) return;

        let value: unknown;
        switch (field.valueType) {
          case 'fixed':
            value = field.fixedValue;
            break;
          case 'variable':
            value = `{{${field.variableName || field.key}}}`;
            break;
          case 'database':
            value = `{{${field.databaseTable}.${field.databaseColumn}}}`;
            break;
          default:
            value = null;
        }
        sectionValue[field.key] = value;
      });

      // Navegar pela estrutura aninhada
      const keys = section.key.split('.');
      let current = preview;
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = sectionValue;
    });

    return preview;
  }, [envelopeTemplate, selectedAction]);

  // Copiar preview
  const copyPreview = () => {
    navigator.clipboard.writeText(JSON.stringify(generatePreview, null, 2));
    toast({
      title: 'Copiado!',
      description: 'Preview copiado para a área de transferência.',
    });
  };

  // Deletar configuração
  const handleDelete = async () => {
    if (!configToDelete) return;
    try {
      const { error } = await supabase
        .from(TABLES.N8N_WEBHOOK_PAYLOAD_CONFIGS)
        .delete()
        .eq('id', configToDelete);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['n8n-envelope-configs'] });
      toast({
        title: 'Sucesso',
        description: 'Configuração excluída com sucesso!',
      });
      setDeleteDialogOpen(false);
      setConfigToDelete(null);
    } catch (error: unknown) {
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao excluir configuração',
        variant: 'destructive',
      });
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-destructive" />
              Acesso Restrito
            </CardTitle>
            <CardDescription>
              Apenas Super Administradores podem acessar esta página.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const selectedActionInfo = actionTypes.find(a => a.value === selectedAction);
  const savedConfig = savedConfigs?.find(c => c.action_type === selectedAction);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Configuração de Payloads N8N</h1>
        <p className="text-muted-foreground mt-2">
          Configure visualmente a estrutura completa do envelope enviado ao N8N para cada tipo de ação.
        </p>
      </div>

      <Tabs defaultValue="editor" className="space-y-4">
        <TabsList>
          <TabsTrigger value="editor">Editor Visual</TabsTrigger>
          <TabsTrigger value="variables">
            <Variable className="h-4 w-4 mr-2" />
            Variáveis
          </TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="configs">Configurações Salvas</TabsTrigger>
        </TabsList>

        {/* Editor Visual */}
        <TabsContent value="editor" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurar Envelope</CardTitle>
              <CardDescription>
                Selecione o tipo de ação e configure a estrutura do envelope enviado ao N8N.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Seletor de Ação */}
              <div className="space-y-2">
                <Label>Tipo de Ação</Label>
                <Select value={selectedAction} onValueChange={setSelectedAction}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {actionTypes.map(action => (
                      <SelectItem key={action.value} value={action.value}>
                        <div className="flex items-center gap-2">
                          <span>{action.icon}</span>
                          <span>{action.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedActionInfo && (
                  <p className="text-sm text-muted-foreground">
                    {selectedActionInfo.label}
                  </p>
                )}
              </div>

              {/* Descrição */}
              <div className="space-y-2">
                <Label>Descrição (opcional)</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o propósito desta configuração..."
                />
              </div>

              {/* Status Ativo */}
              <div className="flex items-center justify-between">
                <div>
                  <Label>Configuração Ativa</Label>
                  <p className="text-sm text-muted-foreground">
                    Apenas configurações ativas serão usadas pelo sistema
                  </p>
                </div>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </div>

              <Separator />

              {/* Seções do Envelope */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-semibold">Estrutura do Envelope</Label>
                  {savedConfig && (
                    <Badge variant="outline">
                      Configuração salva
                    </Badge>
                  )}
                </div>

                {envelopeTemplate.sections.map((section) => (
                  <Collapsible
                    key={section.key}
                    open={expandedSections.has(section.key)}
                    onOpenChange={() => toggleSection(section.key)}
                  >
                    <Card>
                      <CollapsibleTrigger className="w-full">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <div className="flex items-center gap-3 flex-1">
                            {expandedSections.has(section.key) ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                            <div className="flex-1">
                              <CardTitle className="text-base">{section.name}</CardTitle>
                              {section.description && (
                                <CardDescription className="text-xs mt-1">
                                  {section.description}
                                </CardDescription>
                              )}
                            </div>
                            <Switch
                              checked={section.enabled}
                              onCheckedChange={() => toggleSectionEnabled(section.key)}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                        </CardHeader>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <CardContent className="pt-0">
                          <div className="space-y-3">
                            {section.fields.map((field, fieldIndex) => (
                              <div
                                key={fieldIndex}
                                className="flex items-start gap-3 p-3 border rounded-lg bg-muted/30"
                              >
                                <Switch
                                  checked={field.enabled}
                                  onCheckedChange={(checked) =>
                                    updateField(section.key, fieldIndex, { enabled: checked })
                                  }
                                  className="mt-1"
                                />
                                <div className="flex-1 grid grid-cols-12 gap-2">
                                  <div className="col-span-3">
                                    <Input
                                      placeholder="Nome do campo"
                                      value={field.key}
                                      onChange={(e) =>
                                        updateField(section.key, fieldIndex, { key: e.target.value })
                                      }
                                      className="h-8 text-sm"
                                    />
                                  </div>
                                  <div className="col-span-3">
                                    <Select
                                      value={field.valueType}
                                      onValueChange={(value: FieldValueType) =>
                                        updateField(section.key, fieldIndex, { valueType: value })
                                      }
                                    >
                                      <SelectTrigger className="h-8 text-sm">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="fixed">Valor Fixo</SelectItem>
                                        <SelectItem value="variable">Variável</SelectItem>
                                        <SelectItem value="database">Banco de Dados</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="col-span-5">
                                    {field.valueType === 'fixed' && (
                                      <Input
                                        placeholder="Valor fixo"
                                        value={String(field.fixedValue || '')}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          const numVal = Number(val);
                                          updateField(section.key, fieldIndex, {
                                            fixedValue: isNaN(numVal) ? val : numVal,
                                          });
                                        }}
                                        className="h-8 text-sm"
                                      />
                                    )}
                                    {field.valueType === 'variable' && (
                                      <Select
                                        value={field.variableName || ''}
                                        onValueChange={(value) =>
                                          updateField(section.key, fieldIndex, { variableName: value })
                                        }
                                      >
                                        <SelectTrigger className="h-8 text-sm">
                                          <SelectValue placeholder="Selecione variável" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                                            Variáveis do Sistema
                                          </div>
                                          {allAvailableVariables.filter(v => v.isSystem).map(v => (
                                            <SelectItem key={v.value} value={v.value}>
                                              {v.label}
                                            </SelectItem>
                                          ))}
                                          {allAvailableVariables.filter(v => v.isCustom).length > 0 && (
                                            <>
                                              <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">
                                                Variáveis Customizadas
                                              </div>
                                              {allAvailableVariables.filter(v => v.isCustom).map(v => (
                                                <SelectItem key={v.value} value={v.value}>
                                                  {v.label}
                                                </SelectItem>
                                              ))}
                                            </>
                                          )}
                                        </SelectContent>
                                      </Select>
                                    )}
                                    {field.valueType === 'database' && (
                                      <div className="flex gap-1">
                                        <Input
                                          placeholder="tabela"
                                          value={field.databaseTable || ''}
                                          onChange={(e) =>
                                            updateField(section.key, fieldIndex, { databaseTable: e.target.value })
                                          }
                                          className="h-8 text-sm flex-1"
                                        />
                                        <Input
                                          placeholder="coluna"
                                          value={field.databaseColumn || ''}
                                          onChange={(e) =>
                                            updateField(section.key, fieldIndex, { databaseColumn: e.target.value })
                                          }
                                          className="h-8 text-sm flex-1"
                                        />
                                      </div>
                                    )}
                                  </div>
                                  <div className="col-span-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeField(section.key, fieldIndex)}
                                      className="h-8 w-8 p-0"
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => addField(section.key)}
                              className="w-full"
                            >
                              <Plus className="h-4 w-4 mr-2" />
                              Adicionar Campo
                            </Button>
                          </div>
                        </CardContent>
                      </CollapsibleContent>
                    </Card>
                  </Collapsible>
                ))}
              </div>

              {/* Botões de Ação */}
              <div className="flex items-center gap-2 pt-4">
                <Button
                  onClick={handleSave}
                  disabled={saveMutation.isPending}
                  className="flex-1"
                >
                  {saveMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Salvar Configuração
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Variáveis */}
        <TabsContent value="variables" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Variable className="h-5 w-5" />
                    Gerenciar Variáveis
                  </CardTitle>
                  <CardDescription>
                    Crie e gerencie variáveis customizadas para usar nos templates de payload N8N
                  </CardDescription>
                </div>
                <Button
                  onClick={() => {
                    setEditingVariable(null);
                    setVariableForm({
                      variable_name: '',
                      display_name: '',
                      description: '',
                      variable_type: 'fixed',
                      value_config: {},
                      category: 'custom',
                      tags: [],
                      is_active: true,
                      is_global: false,
                    });
                  }}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Variável
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Formulário de Edição */}
              {editingVariable !== undefined && (
                <Card className="border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-lg">
                      {editingVariable ? 'Editar Variável' : 'Nova Variável'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Nome da Variável (snake_case) *</Label>
                        <Input
                          value={variableForm.variable_name || ''}
                          onChange={(e) => setVariableForm({ ...variableForm, variable_name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })}
                          placeholder="minha_variavel"
                          disabled={editingVariable?.is_system}
                        />
                        <p className="text-xs text-muted-foreground">
                          Usado como {'{{'}{variableForm.variable_name || 'nome'}{'}'} nos templates
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label>Nome de Exibição *</Label>
                        <Input
                          value={variableForm.display_name || ''}
                          onChange={(e) => setVariableForm({ ...variableForm, display_name: e.target.value })}
                          placeholder="Minha Variável"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Descrição</Label>
                      <Textarea
                        value={variableForm.description || ''}
                        onChange={(e) => setVariableForm({ ...variableForm, description: e.target.value })}
                        placeholder="Descreva o propósito desta variável..."
                        rows={2}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Tipo de Variável *</Label>
                        <Select
                          value={variableForm.variable_type || 'fixed'}
                          onValueChange={(value: 'fixed' | 'computed' | 'database' | 'function') =>
                            setVariableForm({ ...variableForm, variable_type: value, value_config: {} })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="fixed">Valor Fixo</SelectItem>
                            <SelectItem value="computed">Calculado</SelectItem>
                            <SelectItem value="database">Banco de Dados</SelectItem>
                            <SelectItem value="function">Função</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Categoria</Label>
                        <Input
                          value={variableForm.category || 'custom'}
                          onChange={(e) => setVariableForm({ ...variableForm, category: e.target.value })}
                          placeholder="custom"
                        />
                      </div>
                    </div>

                    {/* Configuração do Valor baseado no tipo */}
                    {variableForm.variable_type === 'fixed' && (
                      <div className="space-y-2">
                        <Label>Valor Fixo</Label>
                        <Input
                          value={variableForm.value_config?.value || ''}
                          onChange={(e) =>
                            setVariableForm({
                              ...variableForm,
                              value_config: { value: e.target.value },
                            })
                          }
                          placeholder="Valor fixo da variável"
                        />
                      </div>
                    )}

                    {variableForm.variable_type === 'database' && (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Tabela</Label>
                          <Input
                            value={variableForm.value_config?.table || ''}
                            onChange={(e) =>
                              setVariableForm({
                                ...variableForm,
                                value_config: { ...variableForm.value_config, table: e.target.value },
                              })
                            }
                            placeholder="nome_da_tabela"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Coluna</Label>
                          <Input
                            value={variableForm.value_config?.column || ''}
                            onChange={(e) =>
                              setVariableForm({
                                ...variableForm,
                                value_config: { ...variableForm.value_config, column: e.target.value },
                              })
                            }
                            placeholder="nome_da_coluna"
                          />
                        </div>
                      </div>
                    )}

                    {variableForm.variable_type === 'computed' && (
                      <div className="space-y-2">
                        <Label>Fonte</Label>
                        <Select
                          value={variableForm.value_config?.source || ''}
                          onValueChange={(value) =>
                            setVariableForm({
                              ...variableForm,
                              value_config: { source: value },
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a fonte" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="internal">Dados Internos</SelectItem>
                            <SelectItem value="evolution_config">Configuração Evolution</SelectItem>
                            <SelectItem value="supabase_config">Configuração Supabase</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {variableForm.variable_type === 'function' && (
                      <div className="space-y-2">
                        <Label>Função</Label>
                        <Select
                          value={variableForm.value_config?.function || ''}
                          onValueChange={(value) =>
                            setVariableForm({
                              ...variableForm,
                              value_config: { function: value },
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione a função" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="nowIso">Timestamp ISO Atual</SelectItem>
                            <SelectItem value="randomId">ID Aleatório</SelectItem>
                            <SelectItem value="uuid">UUID</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={variableForm.is_active ?? true}
                            onCheckedChange={(checked) =>
                              setVariableForm({ ...variableForm, is_active: checked })
                            }
                          />
                          <Label>Ativa</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={variableForm.is_global ?? false}
                            onCheckedChange={(checked) =>
                              setVariableForm({ ...variableForm, is_global: checked })
                            }
                          />
                          <Label>Global (todas empresas)</Label>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setEditingVariable(null);
                            setVariableForm({
                              variable_name: '',
                              display_name: '',
                              description: '',
                              variable_type: 'fixed',
                              value_config: {},
                              category: 'custom',
                              tags: [],
                              is_active: true,
                              is_global: false,
                            });
                          }}
                        >
                          Cancelar
                        </Button>
                        <Button
                          onClick={async () => {
                            if (!variableForm.variable_name || !variableForm.display_name) {
                              toast({
                                title: 'Erro',
                                description: 'Preencha nome da variável e nome de exibição',
                                variant: 'destructive',
                              });
                              return;
                            }

                            try {
                              const payload: unknown = {
                                variable_name: variableForm.variable_name,
                                display_name: variableForm.display_name,
                                description: variableForm.description || null,
                                variable_type: variableForm.variable_type,
                                value_config: variableForm.value_config,
                                category: variableForm.category || 'custom',
                                tags: variableForm.tags || [],
                                is_active: variableForm.is_active ?? true,
                                is_global: variableForm.is_global ?? false,
                              };

                              if (editingVariable?.id) {
                                const { error } = await supabase
                                  .from('core_n8n_variables')
                                  .update(payload)
                                  .eq('id', editingVariable.id);
                                if (error) throw error;
                              } else {
                                const { error } = await supabase
                                  .from('core_n8n_variables')
                                  .insert(payload);
                                if (error) throw error;
                              }

                              queryClient.invalidateQueries({ queryKey: ['n8n-variables'] });
                              toast({
                                title: 'Sucesso',
                                description: 'Variável salva com sucesso!',
                              });
                              setEditingVariable(null);
                              setVariableForm({
                                variable_name: '',
                                display_name: '',
                                description: '',
                                variable_type: 'fixed',
                                value_config: {},
                                category: 'custom',
                                tags: [],
                                is_active: true,
                                is_global: false,
                              });
                            } catch (error: unknown) {
                              toast({
                                title: 'Erro',
                                description: error.message || 'Erro ao salvar variável',
                                variant: 'destructive',
                              });
                            }
                          }}
                        >
                          <Save className="h-4 w-4 mr-2" />
                          Salvar
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Lista de Variáveis */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-semibold">Variáveis Disponíveis</Label>
                  <Button variant="outline" size="sm" onClick={() => refetchVariables()}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Atualizar
                  </Button>
                </div>

                {isLoadingVariables ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Variáveis do Sistema */}
                    <div>
                      <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                        <Tag className="h-4 w-4" />
                        Variáveis do Sistema
                      </h4>
                      <div className="space-y-2">
                        {availableVariables.map((v) => (
                          <Card key={v.value} className="p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline">{v.value}</Badge>
                                  <span className="font-medium">{v.label}</span>
                                </div>
                                {v.description && (
                                  <p className="text-sm text-muted-foreground mt-1">{v.description}</p>
                                )}
                              </div>
                              <Badge variant="secondary">Sistema</Badge>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>

                    {/* Variáveis Customizadas */}
                    {customVariables && customVariables.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-2 mt-4">
                          <Variable className="h-4 w-4" />
                          Variáveis Customizadas
                        </h4>
                        <div className="space-y-2">
                          {customVariables.map((v) => (
                            <Card key={v.id} className="p-3">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline">{v.variable_name}</Badge>
                                    <span className="font-medium">{v.display_name}</span>
                                    {v.is_global && <Badge variant="secondary">Global</Badge>}
                                  </div>
                                  {v.description && (
                                    <p className="text-sm text-muted-foreground mt-1">{v.description}</p>
                                  )}
                                  <div className="flex items-center gap-2 mt-2">
                                    <Badge variant="outline" className="text-xs">
                                      {v.variable_type}
                                    </Badge>
                                    {v.category && (
                                      <Badge variant="outline" className="text-xs">
                                        {v.category}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {!v.is_active && <Badge variant="secondary">Inativa</Badge>}
                                  {!v.is_system && (
                                    <div className="flex gap-1">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          setEditingVariable(v);
                                          setVariableForm({
                                            variable_name: v.variable_name,
                                            display_name: v.display_name,
                                            description: v.description,
                                            variable_type: v.variable_type,
                                            value_config: v.value_config,
                                            category: v.category,
                                            tags: v.tags,
                                            is_active: v.is_active,
                                            is_global: v.is_global,
                                          });
                                        }}
                                      >
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={async () => {
                                          if (confirm('Tem certeza que deseja excluir esta variável?')) {
                                            try {
                                              const { error } = await supabase
                                                .from('core_n8n_variables')
                                                .delete()
                                                .eq('id', v.id);
                                              if (error) throw error;
                                              queryClient.invalidateQueries({ queryKey: ['n8n-variables'] });
                                              toast({
                                                title: 'Sucesso',
                                                description: 'Variável excluída com sucesso!',
                                              });
                                            } catch (error: unknown) {
                                              toast({
                                                title: 'Erro',
                                                description: error.message || 'Erro ao excluir variável',
                                                variant: 'destructive',
                                              });
                                            }
                                          }
                                        }}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Card>
                          ))}
                        </div>
                      </div>
                    )}

                    {(!customVariables || customVariables.length === 0) && (
                      <Alert>
                        <Info className="h-4 w-4" />
                        <AlertDescription>
                          Nenhuma variável customizada criada ainda. Clique em "Nova Variável" para criar uma.
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preview */}
        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Preview do Envelope
                  </CardTitle>
                  <CardDescription>
                    Visualização em tempo real do envelope que será enviado ao N8N
                  </CardDescription>
                </div>
                <Button variant="outline" onClick={copyPreview}>
                  <Copy className="mr-2 h-4 w-4" />
                  Copiar
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] rounded-md border p-4">
                <pre className="text-sm font-mono">
                  {JSON.stringify(generatePreview, null, 2)}
                </pre>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Configurações Salvas */}
        <TabsContent value="configs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações Salvas</CardTitle>
              <CardDescription>
                Gerencie as configurações de envelope salvas para cada tipo de ação.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingConfigs ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : savedConfigs && savedConfigs.length > 0 ? (
                <div className="space-y-2">
                  {savedConfigs.map((config) => (
                    <Card key={config.id} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">{config.action_type}</Badge>
                            {config.is_active ? (
                              <Badge variant="default">Ativo</Badge>
                            ) : (
                              <Badge variant="secondary">Inativo</Badge>
                            )}
                          </div>
                          {config.description && (
                            <p className="text-sm text-muted-foreground">{config.description}</p>
                          )}
                          <div className="text-xs text-muted-foreground">
                            Atualizado: {config.updated_at ? new Date(config.updated_at).toLocaleString('pt-BR') : 'N/A'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedAction(config.action_type);
                              setEnvelopeTemplate(config.envelope_template);
                              setDescription(config.description || '');
                              setIsActive(config.is_active);
                            }}
                          >
                            Editar
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              setConfigToDelete(config.id!);
                              setDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    Nenhuma configuração salva ainda. Crie uma nova configuração na aba "Editor Visual".
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de Confirmação de Exclusão */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta configuração? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
