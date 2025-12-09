/**
 * Configuração de Payloads de Webhook N8N
 * 
 * Interface para configurar dinamicamente os payloads enviados ao N8N,
 * com suporte a variáveis dinâmicas do banco de dados e preview em tempo real.
 * 
 * Acesso restrito a Super Admin apenas.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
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
import { 
  Loader2, 
  Save, 
  RefreshCw, 
  Database, 
  Code, 
  Eye, 
  Plus, 
  Trash2, 
  Copy,
  CheckCircle2,
  AlertCircle,
  Info,
  Lock
} from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/core/ui/library/alert-dialog';

interface WebhookPayloadConfig {
  id?: string;
  action_type: string; // 'create', 'connect', 'import_contacts', etc.
  payload_template: Record<string, any>; // Template do payload
  description?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface DatabaseField {
  table: string;
  column: string;
  type: string;
  description?: string;
}

export const N8nWebhookPayloadConfig: React.FC = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isSuperAdmin = useIsSuperAdmin();
  const [selectedAction, setSelectedAction] = useState<string>('create');
  const [payloadJson, setPayloadJson] = useState<string>('{}');
  const [description, setDescription] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [previewPayload, setPreviewPayload] = useState<Record<string, any> | null>(null);
  const [availableFields, setAvailableFields] = useState<DatabaseField[]>([]);
  const [isLoadingFields, setIsLoadingFields] = useState(false);
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [configToDelete, setConfigToDelete] = useState<string | null>(null);

  // Verificar se é super admin
  useEffect(() => {
    if (!isSuperAdmin) {
      toast({
        title: 'Acesso Negado',
        description: 'Apenas Super Administradores podem acessar esta página.',
        variant: 'destructive',
      });
    }
  }, [isSuperAdmin, toast]);

  // Tipos de ações disponíveis (mapeados para os action_types usados no N8N)
  const actionTypes = [
    { value: 'create_instance', label: 'Criar Instância', description: 'Payload para criar nova instância na Evolution API' },
    { value: 'instance_connect', label: 'Conectar Instância (QR Code)', description: 'Payload para gerar QR Code e conectar instância via WhatsApp' },
    { value: 'find_contacts', label: 'Importar Contatos', description: 'Payload para buscar e importar contatos do WhatsApp' },
    { value: 'import_messages', label: 'Importar Mensagens', description: 'Payload para importar mensagens do WhatsApp' },
    { value: 'settings', label: 'Configurar Settings', description: 'Payload para configurar settings da instância' },
    { value: 'webhooks', label: 'Configurar Webhooks', description: 'Payload para configurar webhooks da instância' },
  ];

  // Templates padrão para cada tipo de ação
  const defaultTemplates: Record<string, any> = {
    'instance_connect': {
      action_type: 'instance_connect',
      ev_instance_name: '{{instance_name}}',
      instance_id: '{{instance_id}}',
      hub_company_id: '{{hub_company_id}}',
      server_url: '{{server_url}}',
      api_key_global: '{{api_key_global}}',
    },
    'create_instance': {
      action_type: 'create_instance',
      ev_instance_name: '{{instance_name}}',
      hub_company_id: '{{hub_company_id}}',
      server_url: '{{server_url}}',
      api_key_global: '{{api_key_global}}',
    },
    'find_contacts': {
      action_type: 'find_contacts',
      instance_id: '{{instance_id}}',
      ev_instance_name: '{{instance_name}}',
      hub_company_id: '{{hub_company_id}}',
      server_url: '{{server_url}}',
      api_key_global: '{{api_key_global}}',
    },
    'import_messages': {
      action_type: 'import_messages',
      instance_id: '{{instance_id}}',
      ev_instance_name: '{{instance_name}}',
      hub_company_id: '{{hub_company_id}}',
      server_url: '{{server_url}}',
      api_key_global: '{{api_key_global}}',
    },
  };

  // Carregar configurações salvas
  const { data: savedConfigs, isLoading: isLoadingConfigs } = useQuery({
    queryKey: ['n8n-webhook-payload-configs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_n8n_webhook_payload_configs')
        .select('*')
        .order('action_type', { ascending: true });

      if (error) {
        // Se a tabela não existir ou acesso negado, retornar array vazio
        if (error.code === 'PGRST116' || error.code === '42P01' || error.code === 'PGRST301' || error.status === 404) {
          console.warn('[N8nPayloadConfig] Tabela não encontrada ou acesso negado:', error);
          return [];
        }
        console.error('[N8nPayloadConfig] Erro ao carregar configurações:', error);
        throw error;
      }

      return data as WebhookPayloadConfig[];
    },
    enabled: isSuperAdmin,
  });

  // Carregar campos disponíveis do banco
  const loadAvailableFields = async (tableName?: string) => {
    setIsLoadingFields(true);
    try {
      // Tentar buscar via RPC primeiro
      let tables: any[] | null = null;
      let error: any = null;

      try {
        const rpcResult = await supabase.rpc('get_table_columns', { 
          table_name: tableName || null 
        });
        
        if (rpcResult.error) {
          throw rpcResult.error;
        }
        
        tables = rpcResult.data;
      } catch (rpcError: any) {
        // RPC não existe ou falhou, usar fallback
        console.log('[N8nPayloadConfig] RPC não disponível, usando fallback');
        
        // Buscar campos conhecidos diretamente
        const knownTables = [
          'mod_comercial_atendimento_whatsapp_instances',
          'mod_comercial_atendimento_whatsapp_n8n_setup',
          'core_hub_companies',
          'core_profiles',
          'mod_comercial_atendimento_whatsapp_contacts',
          'mod_comercial_atendimento_chat_conversations',
        ];

        const fieldsToLoad = tableName 
          ? [tableName]
          : knownTables;

        // Usar lista de campos conhecidos como fallback
        const knownFields: DatabaseField[] = [];
        
        fieldsToLoad.forEach(table => {
          // Adicionar campos conhecidos para cada tabela
          if (table === 'mod_comercial_atendimento_whatsapp_instances') {
            knownFields.push(
              { table, column: 'id', type: 'uuid' },
              { table, column: 'instance_name', type: 'text' },
              { table, column: 'instance_key', type: 'text' },
              { table, column: 'status', type: 'text' },
              { table, column: 'phone_number', type: 'text' },
              { table, column: 'hub_company_id', type: 'uuid' },
              { table, column: 'created_at', type: 'timestamptz' },
            );
          } else if (table === 'mod_comercial_atendimento_whatsapp_n8n_setup') {
            knownFields.push(
              { table, column: 'id', type: 'uuid' },
              { table, column: 'instance_id', type: 'uuid' },
              { table, column: 'step_create_data', type: 'jsonb' },
              { table, column: 'step_connect_data', type: 'jsonb' },
              { table, column: 'hub_company_id', type: 'uuid' },
            );
          } else if (table === 'core_hub_companies') {
            knownFields.push(
              { table, column: 'id', type: 'uuid' },
              { table, column: 'legal_name', type: 'text' },
              { table, column: 'trade_name', type: 'text' },
              { table, column: 'cnpj', type: 'text' },
            );
          } else if (table === 'core_profiles') {
            knownFields.push(
              { table, column: 'user_id', type: 'uuid' },
              { table, column: 'email', type: 'text' },
              { table, column: 'role', type: 'text' },
            );
          }
        });

        setAvailableFields(knownFields);
        return;
      }

      // Se chegou aqui, o RPC funcionou
      if (tables && Array.isArray(tables)) {
        // Processar resultados do RPC
        const fields: DatabaseField[] = [];
        tables.forEach((row: any) => {
          fields.push({
            table: row.table_name || tableName || 'unknown',
            column: row.column_name,
            type: row.data_type,
          });
        });
        setAvailableFields(fields);
      } else {
        // Se não há dados, usar fallback
        console.warn('[N8nPayloadConfig] RPC retornou dados vazios, usando fallback');
        const knownFields: DatabaseField[] = [
          { table: 'mod_comercial_atendimento_whatsapp_instances', column: 'id', type: 'uuid' },
          { table: 'mod_comercial_atendimento_whatsapp_instances', column: 'instance_name', type: 'text' },
          { table: 'mod_comercial_atendimento_whatsapp_instances', column: 'instance_key', type: 'text' },
          { table: 'mod_comercial_atendimento_whatsapp_instances', column: 'status', type: 'text' },
          { table: 'mod_comercial_atendimento_whatsapp_n8n_setup', column: 'id', type: 'uuid' },
          { table: 'mod_comercial_atendimento_whatsapp_n8n_setup', column: 'step_create_data', type: 'jsonb' },
          { table: 'core_hub_companies', column: 'id', type: 'uuid' },
          { table: 'core_hub_companies', column: 'legal_name', type: 'text' },
          { table: 'core_profiles', column: 'user_id', type: 'uuid' },
          { table: 'core_profiles', column: 'role', type: 'text' },
        ];
        setAvailableFields(knownFields);
      }
    } catch (error) {
      console.error('[N8nPayloadConfig] Erro ao carregar campos:', error);
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar campos do banco. Usando lista padrão.',
        variant: 'destructive',
      });
    } finally {
      setIsLoadingFields(false);
    }
  };

  // Carregar campos ao montar e quando selecionar tabela
  useEffect(() => {
    if (isSuperAdmin) {
      const tableToLoad = selectedTable === '__all__' ? undefined : (selectedTable || undefined);
      loadAvailableFields(tableToLoad);
    }
  }, [isSuperAdmin, selectedTable]);

  // Carregar configuração quando selecionar ação
  useEffect(() => {
    if (savedConfigs && selectedAction) {
      const config = savedConfigs.find(c => c.action_type === selectedAction);
      if (config) {
        setPayloadJson(JSON.stringify(config.payload_template, null, 2));
        setDescription(config.description || '');
        setIsActive(config.is_active);
      } else {
        // Usar template padrão se disponível, senão objeto vazio
        const defaultTemplate = defaultTemplates[selectedAction];
        if (defaultTemplate) {
          setPayloadJson(JSON.stringify(defaultTemplate, null, 2));
          setDescription(`Template padrão para ${actionTypes.find(a => a.value === selectedAction)?.label || selectedAction}`);
        } else {
          setPayloadJson('{}');
          setDescription('');
        }
        setIsActive(true);
      }
    }
  }, [selectedAction, savedConfigs]);

  // Gerar preview do payload em tempo real
  const generatePreview = useMemo(() => {
    try {
      const template = JSON.parse(payloadJson || '{}');
      
      // Substituir variáveis por valores de exemplo
      const preview: Record<string, any> = JSON.parse(JSON.stringify(template));
      
      const replaceVariables = (obj: any): any => {
        if (typeof obj === 'string') {
          // Substituir variáveis no formato {{table.column}} ou {{variable}}
          return obj.replace(/\{\{([^}]+)\}\}/g, (match, variable) => {
            const [table, column] = variable.split('.');
            
            if (table && column) {
              // Campo do banco: {{table.column}}
              return `[${table}.${column}]`;
            } else {
              // Variável especial
              const specialVars: Record<string, string> = {
                'instance_id': 'f5e44ae9-1db3-47c3-8659-414043e98b55',
                'instance_name': 'exemplo-instancia',
                'company_id': 'ca5a72d0-55af-4367-bb99-255b2c43c580',
                'hub_company_id': 'ca5a72d0-55af-4367-bb99-255b2c43c580',
                'user_id': '550e8400-e29b-41d4-a716-446655440000',
                'setup_id': '8a3f9d2e-1234-5678-9abc-def012345678',
                'timestamp': new Date().toISOString(),
              };
              
              return specialVars[variable] || `[${variable}]`;
            }
          });
        } else if (Array.isArray(obj)) {
          return obj.map(replaceVariables);
        } else if (obj && typeof obj === 'object') {
          const result: any = {};
          for (const [key, value] of Object.entries(obj)) {
            result[key] = replaceVariables(value);
          }
          return result;
        }
        return obj;
      };

      return replaceVariables(preview);
    } catch (error) {
      return null;
    }
  }, [payloadJson]);

  // Atualizar preview quando payload mudar
  useEffect(() => {
    setPreviewPayload(generatePreview);
  }, [generatePreview]);

  // Salvar configuração
  const saveMutation = useMutation({
    mutationFn: async (config: WebhookPayloadConfig) => {
      const payload = {
        action_type: config.action_type,
        payload_template: config.payload_template,
        description: config.description || null,
        is_active: config.is_active,
        updated_at: new Date().toISOString(),
      };

      if (config.id) {
        // Atualizar
        const { data, error } = await supabase
          .from('core_n8n_webhook_payload_configs')
          .update(payload)
          .eq('id', config.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        // Criar
        const { data, error } = await supabase
          .from('core_n8n_webhook_payload_configs')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['n8n-webhook-payload-configs'] });
      toast({
        title: 'Sucesso',
        description: 'Configuração salva com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao salvar configuração',
        variant: 'destructive',
      });
    },
  });

  const handleSave = () => {
    try {
      const template = JSON.parse(payloadJson);
      const existingConfig = savedConfigs?.find(c => c.action_type === selectedAction);

      saveMutation.mutate({
        id: existingConfig?.id,
        action_type: selectedAction,
        payload_template: template,
        description,
        is_active: isActive,
      });
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: `JSON inválido: ${error.message}`,
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async () => {
    if (!configToDelete) return;

    try {
      const { error } = await supabase
        .from('core_n8n_webhook_payload_configs')
        .delete()
        .eq('id', configToDelete);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['n8n-webhook-payload-configs'] });
      toast({
        title: 'Sucesso',
        description: 'Configuração excluída com sucesso!',
      });
      setDeleteDialogOpen(false);
      setConfigToDelete(null);
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao excluir configuração',
        variant: 'destructive',
      });
    }
  };

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('payload-json') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const before = text.substring(0, start);
    const after = text.substring(end);

    const newText = before + `{{${variable}}}` + after;
    setPayloadJson(newText);

    // Restaurar foco e posição do cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + variable.length + 4, start + variable.length + 4);
    }, 0);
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

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Configuração de Payloads N8N</h1>
        <p className="text-muted-foreground mt-2">
          Configure dinamicamente os payloads enviados aos webhooks do N8N com suporte a variáveis do banco de dados.
        </p>
      </div>

      <Tabs defaultValue="editor" className="space-y-4">
        <TabsList>
          <TabsTrigger value="editor">Editor</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
          <TabsTrigger value="fields">Campos Disponíveis</TabsTrigger>
          <TabsTrigger value="configs">Configurações Salvas</TabsTrigger>
        </TabsList>

        {/* Editor */}
        <TabsContent value="editor" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurar Payload</CardTitle>
              <CardDescription>
                Configure o payload para o tipo de ação selecionado. Use variáveis no formato {'{{table.column}}'} ou {'{{variable}}'}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="action-type">Tipo de Ação</Label>
                <Select value={selectedAction} onValueChange={setSelectedAction}>
                  <SelectTrigger id="action-type">
                    <SelectValue placeholder="Selecione o tipo de ação" />
                  </SelectTrigger>
                  <SelectContent>
                    {actionTypes.map((action) => (
                      <SelectItem key={action.value} value={action.value}>
                        <div>
                          <div className="font-medium">{action.label}</div>
                          <div className="text-xs text-muted-foreground">{action.description}</div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição (opcional)</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o propósito desta configuração..."
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="payload-json">Template do Payload (JSON)</Label>
                  <Badge variant={isActive ? 'default' : 'secondary'}>
                    {isActive ? 'Ativo' : 'Inativo'}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <Textarea
                    id="payload-json"
                    value={payloadJson}
                    onChange={(e) => setPayloadJson(e.target.value)}
                    className="font-mono text-sm min-h-[300px]"
                    placeholder='{\n  "action_type": "instance_connect",\n  "ev_instance_name": "{{instance_name}}",\n  "instance_id": "{{instance_id}}",\n  "hub_company_id": "{{hub_company_id}}",\n  "server_url": "{{server_url}}",\n  "api_key_global": "{{api_key_global}}"\n}'
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      Use variáveis no formato {'{{table.column}}'} para campos do banco ou {'{{variable}}'} para variáveis especiais.
                    </p>
                    {selectedAction && defaultTemplates[selectedAction] && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setPayloadJson(JSON.stringify(defaultTemplates[selectedAction], null, 2));
                          toast({
                            title: 'Template padrão carregado',
                            description: 'Template padrão foi preenchido. Você pode editá-lo conforme necessário.',
                          });
                        }}
                        className="text-xs h-7"
                      >
                        Carregar Template Padrão
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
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
                <Button
                  variant="outline"
                  onClick={() => setIsActive(!isActive)}
                >
                  {isActive ? 'Desativar' : 'Ativar'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preview */}
        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Preview do Payload
              </CardTitle>
              <CardDescription>
                Visualização em tempo real do payload com variáveis substituídas por valores de exemplo.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {previewPayload ? (
                <div className="space-y-4">
                  <ScrollArea className="h-[400px] rounded-md border p-4">
                    <pre className="text-sm font-mono">
                      {JSON.stringify(previewPayload, null, 2)}
                    </pre>
                  </ScrollArea>
                  <Button
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(previewPayload, null, 2));
                      toast({
                        title: 'Copiado!',
                        description: 'Payload copiado para a área de transferência.',
                      });
                    }}
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    Copiar Preview
                  </Button>
                </div>
              ) : (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    JSON inválido. Corrija os erros no editor para ver o preview.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Campos Disponíveis */}
        <TabsContent value="fields" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Campos Disponíveis no Banco de Dados
              </CardTitle>
              <CardDescription>
                Clique em um campo para inserir no template. Use o formato {'{{table.column}}'}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="filter-table">Filtrar por Tabela</Label>
                <Select value={selectedTable || undefined} onValueChange={(value) => setSelectedTable(value || null)}>
                  <SelectTrigger id="filter-table" className="w-[300px]">
                    <SelectValue placeholder="Todas as tabelas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Todas as tabelas</SelectItem>
                    <SelectItem value="mod_comercial_atendimento_whatsapp_instances">Instâncias WhatsApp</SelectItem>
                    <SelectItem value="mod_comercial_atendimento_whatsapp_n8n_setup">Setup N8N</SelectItem>
                    <SelectItem value="core_hub_companies">Empresas</SelectItem>
                    <SelectItem value="core_profiles">Perfis</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const tableToLoad = selectedTable === '__all__' ? undefined : (selectedTable || undefined);
                    loadAvailableFields(tableToLoad);
                  }}
                  disabled={isLoadingFields}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingFields ? 'animate-spin' : ''}`} />
                  Atualizar
                </Button>
              </div>

              {isLoadingFields ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <ScrollArea className="h-[500px] rounded-md border p-4">
                  <div className="space-y-4">
                    {Object.entries(
                      availableFields.reduce((acc, field) => {
                        if (!acc[field.table]) acc[field.table] = [];
                        acc[field.table].push(field);
                        return acc;
                      }, {} as Record<string, DatabaseField[]>)
                    ).map(([table, fields]) => (
                      <div key={table} className="space-y-2">
                        <h4 className="font-semibold text-sm flex items-center gap-2">
                          <Database className="h-4 w-4" />
                          {table}
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {fields.map((field) => (
                            <Button
                              key={`${field.table}.${field.column}`}
                              variant="outline"
                              size="sm"
                              className="justify-start text-left h-auto py-2"
                              onClick={() => insertVariable(`${field.table}.${field.column}`)}
                            >
                              <code className="text-xs">{field.column}</code>
                              <Badge variant="secondary" className="ml-2 text-xs">
                                {field.type}
                              </Badge>
                            </Button>
                          ))}
                        </div>
                        <Separator className="my-2" />
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}

              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Variáveis Especiais:</strong> Você também pode usar variáveis como {'{{instance_id}}'}, {'{{company_id}}'}, {'{{user_id}}'}, {'{{timestamp}}'}, etc.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Configurações Salvas */}
        <TabsContent value="configs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações Salvas</CardTitle>
              <CardDescription>
                Gerencie as configurações de payload salvas para cada tipo de ação.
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
                              setPayloadJson(JSON.stringify(config.payload_template, null, 2));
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
                    Nenhuma configuração salva ainda. Crie uma nova configuração na aba "Editor".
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

