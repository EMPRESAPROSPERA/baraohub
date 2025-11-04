/**
 * Step 1: Criar Instância Evolution via N8N
 */

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Plus, Loader2, CheckCircle, AlertCircle, Info, Building2, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';
import {
  createSetupProcess,
  executeSetupStep,
  type N8nSetupConfig,
} from '@/modules/comercial/atendimento/services/n8nSetupService';

interface StepCreateInstanceProps {
  setupData: any;
  onRefresh: () => void;
  onInstanceCreated: (instanceId: string) => void;
}

const StepCreateInstance: React.FC<StepCreateInstanceProps> = ({
  setupData,
  onRefresh,
  onInstanceCreated,
}) => {
  const { data } = useCompanyScope();
  const companyId = data?.companyId;
  const userId = data?.userId;
  const { toast } = useToast();

  const [isCreating, setIsCreating] = useState(false);
  const [webhookConfig, setWebhookConfig] = useState<any>(null);
  const [formData, setFormData] = useState({
    instanceName: '',
    instanceScope: 'global' as 'global' | 'company' | 'group',
    companyId: null as string | null,
    scopeSetId: null as string | null,
    userAccessType: 'all' as 'all' | 'role' | 'specific',
    allowedRoles: ['admin', 'superadmin'] as string[], // Padrão quando role
    allowedUsers: [] as string[],
  });
  
  const [companies, setCompanies] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Atualizar allowedRoles quando mudar userAccessType
  useEffect(() => {
    if (formData.userAccessType === 'role' && formData.allowedRoles.length === 0) {
      setFormData(prev => ({
        ...prev,
        allowedRoles: ['admin', 'superadmin'],
      }));
    }
  }, [formData.userAccessType]);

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

  // Carregar grupos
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

  // Carregar usuários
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

  // Carregar configuração do webhook N8N
  useEffect(() => {
    loadWebhookConfig();
  }, [companyId]);

  const loadWebhookConfig = async () => {
    if (!companyId) return;

    try {
      const { data, error } = await supabase
        .from('integration_configs')
        .select('*')
        .eq('company_id', companyId)
        .eq('integration_type', 'n8n_webhook')
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading webhook config:', error);
        return;
      }

      if (data) {
        setWebhookConfig(data);
      }
    } catch (error) {
      console.error('Error loading webhook config:', error);
    }
  };

  const handleInputChange = (field: string) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  const handleCreate = async () => {
    if (!companyId || !userId) {
      toast({
        title: 'Erro',
        description: 'Informações de empresa ou usuário não encontradas.',
        variant: 'destructive',
      });
      return;
    }

    if (!webhookConfig?.config_data?.webhookUrl) {
      toast({
        title: 'Webhook não configurado',
        description: 'Configure o webhook N8N antes de criar uma instância.',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.instanceName) {
      toast({
        title: 'Campo obrigatório',
        description: 'Preencha o nome da instância.',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    try {
      // Verificar se já existe uma instância com esse nome
      const { data: existingInstance } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('id, instance_name')
        .eq('instance_name', formData.instanceName)
        .maybeSingle();

      if (existingInstance) {
        toast({
          title: 'Instância já existe',
          description: `Já existe uma instância com o nome "${formData.instanceName}". Escolha outro nome.`,
          variant: 'destructive',
        });
        setIsCreating(false);
        return;
      }

      // 1. Criar registro no banco da instância (ainda sem ID da Evolution)
      const { data: instanceData, error: instanceError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .insert({
          instance_name: formData.instanceName,
          instance_key: '', // Será gerado pela Evolution API
          status: 'disconnected',
          is_active: true,
          created_by: userId,
          instance_scope: formData.instanceScope,
          company_id: formData.instanceScope === 'company' ? formData.companyId : null,
          scope_set_id: formData.instanceScope === 'group' ? formData.scopeSetId : null,
          user_access_type: formData.userAccessType,
          allowed_roles: formData.userAccessType === 'role' ? formData.allowedRoles : [],
          allowed_users: formData.userAccessType === 'specific' ? formData.allowedUsers : [],
        })
        .select()
        .single();

      if (instanceError) {
        if (instanceError.code === '23505') {
          // Duplicado - pode ter sido criado por outro processo
          throw new Error(`Já existe uma instância com o nome "${formData.instanceName}". Escolha outro nome.`);
        }
        throw instanceError;
      }

      // 2. Criar processo de setup N8N
      const setupConfig: N8nSetupConfig = {
        webhookUrl: webhookConfig.config_data.webhookUrl,
        company_id: companyId,
        created_by: userId,
      };

      const setupResult = await createSetupProcess(setupConfig);
      if (!setupResult.success) {
        throw new Error(setupResult.error);
      }

      const setupId = setupResult.data.id;

      // 3. Atualizar instância com setup_id
      await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({ instance_id: instanceData.id })
        .eq('id', setupId);

      // 4. Executar ação CREATE no N8N
      const n8nResult = await executeSetupStep(
        setupId,
        'create_instance',
        webhookConfig.config_data.webhookUrl,
        {
          instance_id: instanceData.id,
          instance_name: formData.instanceName,
          company_id: companyId,
          data: {
            instance_name: formData.instanceName,
            company_id: companyId,
            // ev_instance_key será preenchido após a Evolution API retornar o hash
          },
        },
        userId
      );

      if (n8nResult.success) {
        // 5. Processar retorno do N8N e atualizar instância
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - N8N Result completo:', JSON.stringify(n8nResult, null, 2));
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - N8N Result.data:', JSON.stringify(n8nResult.data, null, 2));
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - Tipo de n8nResult.data:', typeof n8nResult.data, 'É array?', Array.isArray(n8nResult.data));
        
        // O N8N pode retornar como array [data] ou objeto direto {data}
        const evolutionData = Array.isArray(n8nResult.data) 
          ? n8nResult.data[0] 
          : n8nResult.data;
          
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - Evolution Data extraído:', JSON.stringify(evolutionData, null, 2));
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - Chaves do evolutionData:', Object.keys(evolutionData || {}));
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - Tem qrcode?', !!evolutionData?.qrcode);
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - Tem ev_qrcode?', !!evolutionData?.ev_qrcode);
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - evolutionData.qrcode:', evolutionData?.qrcode);
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - evolutionData.ev_qrcode:', evolutionData?.ev_qrcode);
        console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - evolutionData.instance:', evolutionData?.instance);
        console.log('[StepCreateInstance] formData.instanceName:', formData.instanceName);
        
        // IMPORTANTE: instance pode vir com ou sem prefixo ev_
        const instanceObj = evolutionData?.instance || evolutionData?.ev_instance || {};
        
        if (instanceObj && (instanceObj.instanceId || instanceObj.ev_instanceId)) {
          const instanceId = instanceObj.instanceId || instanceObj.ev_instanceId;
          const status = instanceObj.status || instanceObj.ev_status;
          const integration = instanceObj.integration || instanceObj.ev_integration;
          const webhookWaBusiness = instanceObj.webhookWaBusiness || instanceObj.ev_webhookWaBusiness;
          const accessTokenWaBusiness = instanceObj.accessTokenWaBusiness || instanceObj.ev_accessTokenWaBusiness;
          const hash = evolutionData.hash || evolutionData.ev_hash;
          
          console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - Dados extraídos do instance:', {
            instanceId,
            status,
            integration,
            hash,
          });
          
          console.log('[StepCreateInstance] Dados para salvar:', {
            instanceId,
            hash,
            status,
            integration,
            webhookWaBusiness,
            accessTokenWaBusiness,
          });
          
          // Atualizar instância com dados da Evolution API
          const { error: updateInstanceError } = await supabase
            .from('mod_comercial_atendimento_whatsapp_instances')
            .update({
              instance_key: hash, // Instance Key (hash) retornada pela Evolution API ao criar a instância
              status: status === 'close' ? 'disconnected' : status,
              phone_number: null, // Será preenchido após conectar
            })
            .eq('id', instanceData.id);

          if (updateInstanceError) {
            console.error('[StepCreateInstance] Erro ao atualizar instância:', updateInstanceError);
          } else {
            console.log('[StepCreateInstance] Instância atualizada com sucesso');
          }

          // Capturar QR Code se vier na resposta da criação
          // IMPORTANTE: O processEvolutionApiResponse adiciona prefixo ev_ em tudo
          // MAS o QR Code pode vir em vários lugares:
          // 1. evolutionData.qrcode (sem processamento)
          // 2. evolutionData.ev_qrcode (com processamento)
          // 3. evolutionData[0].qrcode (se for array)
          let qrcodeData = null;
          
          console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - Buscando QR Code em todas as possibilidades:');
          console.log('  - evolutionData.qrcode:', evolutionData?.qrcode);
          console.log('  - evolutionData.ev_qrcode:', evolutionData?.ev_qrcode);
          console.log('  - evolutionData[0]?.qrcode:', Array.isArray(evolutionData) ? evolutionData[0]?.qrcode : 'N/A');
          console.log('  - evolutionData[0]?.ev_qrcode:', Array.isArray(evolutionData) ? evolutionData[0]?.ev_qrcode : 'N/A');
          
          // Tentar todas as possibilidades
          if (evolutionData?.qrcode) {
            qrcodeData = evolutionData.qrcode;
            console.log('  ✅ ENCONTRADO em evolutionData.qrcode');
          } else if (evolutionData?.ev_qrcode) {
            qrcodeData = evolutionData.ev_qrcode;
            console.log('  ✅ ENCONTRADO em evolutionData.ev_qrcode');
          } else if (Array.isArray(n8nResult.data) && n8nResult.data[0]?.qrcode) {
            qrcodeData = n8nResult.data[0].qrcode;
            console.log('  ✅ ENCONTRADO em n8nResult.data[0].qrcode');
          } else if (Array.isArray(n8nResult.data) && n8nResult.data[0]?.ev_qrcode) {
            qrcodeData = n8nResult.data[0].ev_qrcode;
            console.log('  ✅ ENCONTRADO em n8nResult.data[0].ev_qrcode');
          } else {
            console.log('  ❌ QR Code NÃO ENCONTRADO em nenhum lugar');
          }
          
          console.log('[StepCreateInstance] 🔍 INVESTIGAÇÃO QR CODE - qrcodeData final:', {
            qrcodeData,
            has_qrcodeData: !!qrcodeData,
            qrcodeData_type: typeof qrcodeData,
            qrcodeData_keys: qrcodeData ? Object.keys(qrcodeData) : [],
            has_base64: !!(qrcodeData?.base64 || qrcodeData?.ev_base64),
            base64_preview: (qrcodeData?.base64 || qrcodeData?.ev_base64)?.substring(0, 50),
          });

          // Atualizar setup com dados completos da Evolution API
          // Todos os campos da Evolution API têm prefixo ev_ para facilitar manutenção
          const dataToSave = {
            // Campos do nosso sistema (sem prefixo)
            instance_name: formData.instanceName,
            instance_scope: formData.instanceScope,
            company_id: formData.companyId,
            scope_set_id: formData.scopeSetId,
            user_access_type: formData.userAccessType,
            allowed_roles: formData.allowedRoles,
            allowed_users: formData.allowedUsers,
            created_at: new Date().toISOString(),
            
            // Campos da Evolution API (com prefixo ev_)
            ev_instance_id: instanceId,
            ev_hash: hash,
            ev_integration: integration,
            ev_status: status,
            ev_webhook_wa_business: webhookWaBusiness || null,
            ev_access_token_wa_business: accessTokenWaBusiness || '',
            ev_settings: evolutionData.settings || {},
            ev_webhook: evolutionData.webhook || {},
            ev_websocket: evolutionData.websocket || {},
            ev_rabbitmq: evolutionData.rabbitmq || {},
            ev_nats: evolutionData.nats || {},
            ev_sqs: evolutionData.sqs || {},
            
            // Dados do QR Code (se vieram na resposta da criação)
            ...(qrcodeData && {
              ev_qrcode: {
                pairingCode: qrcodeData.ev_pairingCode || qrcodeData.pairingCode || null,
                code: qrcodeData.ev_code || qrcodeData.code || null,
                base64: qrcodeData.ev_base64 || qrcodeData.base64 || null,
                count: qrcodeData.ev_count || qrcodeData.count || null,
              }
            }),
          };
          
          console.log('[StepCreateInstance] 💾 Salvando step_create_data:', {
            instance_name: dataToSave.instance_name,
            ev_instance_id: dataToSave.ev_instance_id,
            has_qrcode: !!dataToSave.ev_qrcode,
            qrcode_base64_preview: dataToSave.ev_qrcode?.base64?.substring(0, 50),
            qrcode_source: qrcodeData.ev_base64 ? 'ev_base64' : qrcodeData.base64 ? 'base64' : 'nenhum',
            dataType: typeof dataToSave,
            isArray: Array.isArray(dataToSave),
          });
          
          const { error: updateSetupError } = await supabase
            .from('mod_comercial_atendimento_whatsapp_n8n_setup')
            .update({
              step_create_data: dataToSave,
              step_create_completed_at: new Date().toISOString(),
              step_create_status: 'completed',
            })
            .eq('id', setupId);

          if (updateSetupError) {
            console.error('[StepCreateInstance] ❌ Erro ao atualizar setup:', updateSetupError);
          } else {
            console.log('[StepCreateInstance] ✅ Setup atualizado com sucesso com dados:', {
              instance_name: formData.instanceName,
              ev_instance_id: instanceId,
              ev_hash: hash,
              has_qrcode: !!(qrcodeData?.ev_base64 || qrcodeData?.base64),
              qrcode_source: qrcodeData?.ev_base64 ? 'ev_base64' : qrcodeData?.base64 ? 'base64' : 'nenhum',
              dataToSave_ev_qrcode: dataToSave.ev_qrcode,
              dataToSave_ev_qrcode_base64_preview: dataToSave.ev_qrcode?.base64?.substring(0, 50),
            });
            
            // Verificar o que foi realmente salvo no banco
            const { data: verifyData } = await supabase
              .from('mod_comercial_atendimento_whatsapp_n8n_setup')
              .select('step_create_data')
              .eq('id', setupId)
              .single();
            
            console.log('[StepCreateInstance] 🔍 VERIFICAÇÃO PÓS-SALVAMENTO - Dados no banco:', {
              step_create_data: verifyData?.step_create_data,
              step_create_data_type: typeof verifyData?.step_create_data,
              is_array: Array.isArray(verifyData?.step_create_data),
              ev_qrcode_no_banco: Array.isArray(verifyData?.step_create_data) 
                ? verifyData.step_create_data[0]?.ev_qrcode 
                : verifyData?.step_create_data?.ev_qrcode,
              ev_qrcode_base64_no_banco: Array.isArray(verifyData?.step_create_data)
                ? verifyData.step_create_data[0]?.ev_qrcode?.base64?.substring(0, 50)
                : verifyData?.step_create_data?.ev_qrcode?.base64?.substring(0, 50),
            });
          }

          // Informar ao usuário se o QR Code já veio na resposta
          const hasQrCodeInResponse = !!(qrcodeData?.ev_base64 || qrcodeData?.base64);
          if (hasQrCodeInResponse) {
            toast({
              title: '✅ Instância criada com QR Code!',
              description: 'A instância foi criada e o QR Code já está disponível. Você pode prosseguir para a próxima etapa.',
            });
          } else {
            toast({
              title: '✅ Instância criada!',
              description: 'A instância foi criada com sucesso. Prossiga para gerar o QR Code.',
            });
          }
        } else {
          console.warn('[StepCreateInstance] evolutionData.instance não encontrado. Data recebido:', n8nResult.data);
          
          // Mesmo sem dados da Evolution, salvar o mínimo necessário
          const { error: fallbackUpdateError } = await supabase
            .from('mod_comercial_atendimento_whatsapp_n8n_setup')
            .update({
              step_create_data: {
                instance_name: formData.instanceName,
                instance_scope: formData.instanceScope,
                company_id: formData.companyId,
                scope_set_id: formData.scopeSetId,
                user_access_type: formData.userAccessType,
                allowed_roles: formData.allowedRoles,
                allowed_users: formData.allowedUsers,
                created_at: new Date().toISOString(),
              },
              step_create_completed_at: new Date().toISOString(),
              step_create_status: 'completed',
            })
            .eq('id', setupId);
          
          if (fallbackUpdateError) {
            console.error('[StepCreateInstance] Erro ao atualizar setup (fallback):', fallbackUpdateError);
          } else {
            console.log('[StepCreateInstance] Setup atualizado com sucesso (fallback) com dados:', {
              instance_name: formData.instanceName,
            });
          }
          
          toast({
            title: 'Instância criada!',
            description: 'A instância foi criada com sucesso no Evolution.',
          });
        }

        // Aguardar refresh dos dados antes de chamar callback
        await onRefresh();
        onInstanceCreated(instanceData.id);
      } else {
        // Marcar como falha no setup
        await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .update({
            step_create_status: 'failed',
            step_create_error: n8nResult.error || 'Erro desconhecido ao criar instância',
          })
          .eq('id', setupId);

        toast({
          title: 'Erro ao criar instância',
          description: n8nResult.error || 'Erro desconhecido.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      console.error('Error creating instance:', error);
      toast({
        title: 'Erro',
        description: error.message || 'Erro ao criar instância.',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const status = setupData?.step_create_status || 'pending';
  const isCompleted = status === 'completed';
  const isFailed = status === 'failed';
  
  // Log para debug
  console.log('[StepCreateInstance] Render - setupData:', {
    hasSetupData: !!setupData,
    status,
    isCompleted,
    instance_name: setupData?.step_create_data?.instance_name,
    step_create_data_keys: setupData?.step_create_data ? Object.keys(setupData.step_create_data) : null,
  });

  return (
    <div className="space-y-6">
      {/* Status */}
      {isCompleted && (
        <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            Instância criada com sucesso!
            <br />
            <span className="text-sm">
              Nome: {setupData.step_create_data?.instance_name || 'N/A'}
            </span>
          </AlertDescription>
        </Alert>
      )}

      {isFailed && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Erro ao criar instância: {setupData.step_create_error}
          </AlertDescription>
        </Alert>
      )}

      {!webhookConfig && (
        <Alert className="py-2">
          <Info className="h-3.5 w-3.5" />
          <AlertDescription className="text-[11px]">
            Configure o webhook N8N primeiro antes de criar uma instância.
          </AlertDescription>
        </Alert>
      )}

      {/* Formulário */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="instance_name">Nome da Instância *</Label>
              <Input
                id="instance_name"
                value={formData.instanceName}
                onChange={handleInputChange('instanceName')}
                placeholder="minha-instancia"
                disabled={isCompleted || isCreating}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Nome único para identificar a instância (sem espaços). A chave será gerada automaticamente pela Evolution API.
              </p>
            </div>

            {/* Escopo da Instância */}
            <div>
              <Label htmlFor="instance_scope" className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Escopo da Instância *
              </Label>
              <Select
                value={formData.instanceScope}
                onValueChange={(value) => setFormData(prev => ({ ...prev, instanceScope: value as any }))}
                disabled={isCompleted || isCreating}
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
              <p className="text-xs text-muted-foreground mt-1">
                Define quais empresas podem usar esta instância
              </p>
            </div>

            {/* Seletor de Empresa (se scope = company) */}
            {formData.instanceScope === 'company' && (
              <div>
                <Label htmlFor="company_select">Selecionar Empresa *</Label>
                <Select
                  value={formData.companyId || ''}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, companyId: value }))}
                  disabled={isCompleted || isCreating}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Escolha a empresa" />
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

            {/* Seletor de Grupo (se scope = group) */}
            {formData.instanceScope === 'group' && (
              <div>
                <Label htmlFor="group_select">Selecionar Grupo *</Label>
                <Select
                  value={formData.scopeSetId || ''}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, scopeSetId: value }))}
                  disabled={isCompleted || isCreating}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Escolha o grupo" />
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
                    Nenhum grupo encontrado
                  </p>
                )}
              </div>
            )}

            {/* Tipo de Acesso de Usuário */}
            <div>
              <Label htmlFor="user_access">Acesso de Usuários *</Label>
              <Select
                value={formData.userAccessType}
                onValueChange={(value) => setFormData(prev => ({ ...prev, userAccessType: value as any }))}
                disabled={isCompleted || isCreating}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo de acesso" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Usuários</SelectItem>
                  <SelectItem value="role">Apenas Admins (Admin + Superadmin)</SelectItem>
                  <SelectItem value="specific">Usuários Específicos</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                {formData.userAccessType === 'all' && 'Qualquer usuário poderá usar esta instância'}
                {formData.userAccessType === 'role' && 'Apenas usuários com role Admin ou Superadmin'}
                {formData.userAccessType === 'specific' && `${formData.allowedUsers.length} usuários selecionados`}
              </p>
            </div>

            {/* Seletor de Usuários Específicos */}
            {formData.userAccessType === 'specific' && (
              <div className="col-span-full">
                <Label className="flex items-center gap-2 mb-2">
                  <Users className="h-4 w-4" />
                  Selecionar Usuários ({formData.allowedUsers.length} selecionados)
                </Label>
                <div className="border rounded-md p-3 max-h-48 overflow-y-auto space-y-2 bg-muted/20">
                  {users.map(user => (
                    <div key={user.id} className="flex items-center space-x-2 p-2 hover:bg-accent/50 rounded">
                      <Checkbox
                        id={`create_user_${user.id}`}
                        checked={formData.allowedUsers.includes(user.id)}
                        onCheckedChange={(checked) => {
                          const newUsers = checked
                            ? [...formData.allowedUsers, user.id]
                            : formData.allowedUsers.filter(id => id !== user.id);
                          setFormData(prev => ({ ...prev, allowedUsers: newUsers }));
                        }}
                        disabled={isCompleted || isCreating}
                      />
                      <Label htmlFor={`create_user_${user.id}`} className="text-sm cursor-pointer flex-1">
                        {user.name}
                        <span className="text-xs text-muted-foreground ml-2">({user.email})</span>
                        <Badge variant="outline" className="ml-2 text-xs">{user.role}</Badge>
                      </Label>
                    </div>
                  ))}
                  {users.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-2">
                      Carregando usuários...
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Informações de Escopo */}
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription className="text-xs">
                <strong>Configuração atual:</strong>
                <ul className="mt-2 space-y-1 list-disc list-inside">
                  <li>
                    <strong>Escopo:</strong> {
                      formData.instanceScope === 'global' ? 'Disponível para todas as empresas' :
                      formData.instanceScope === 'company' ? 'Apenas para sua empresa' :
                      'Grupo de empresas (configure depois)'
                    }
                  </li>
                  <li>
                    <strong>Acesso:</strong> {
                      formData.userAccessType === 'all' ? 'Todos os usuários' :
                      formData.userAccessType === 'role' ? 'Apenas Admins' :
                      'Usuários específicos'
                    }
                  </li>
                </ul>
              </AlertDescription>
            </Alert>

            <Button
              onClick={handleCreate}
              disabled={isCompleted || isCreating || !webhookConfig}
              className="w-full"
              size="lg"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Criando Instância...
                </>
              ) : isCompleted ? (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Instância Criada
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Criar Instância
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Informações */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Como funciona:</strong>
          <ul className="mt-2 space-y-1 text-sm list-disc list-inside">
            <li>O sistema envia uma requisição para o N8N com action="create"</li>
            <li>O N8N cria a instância no Evolution API</li>
            <li>As informações são salvas no banco de dados</li>
            <li>Você poderá avançar para conectar a instância</li>
          </ul>
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default StepCreateInstance;

