/**
 * Componente principal do wizard de setup Evolution via N8N
 * 
 * Gerencia o processo completo de criação e configuração de instâncias WhatsApp
 * através de 6 etapas sequenciais.
 */

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/core/ui/library/card';
import { useToast } from '@/core/ui/hooks/useToast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/ui/library/tabs';
import { Progress } from '@/core/ui/library/progress';
import { Badge } from '@/core/ui/library/badge';
import { Button } from '@/core/ui/library/button';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  Loader2,
  Plus,
  QrCode,
  Settings,
  Webhook,
  Users,
  MessageSquare,
  Asterisk
} from 'lucide-react';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { supabase } from '@/integrations/supabase/client';
import { 
  createSetupProcess,
  getSetupProcess,
  calculateSetupProgress,
  getNextPendingStep,
  type SetupStep,
  type StepStatus
} from '../../services/n8nSetupService';
import { StepCreateInstance } from './StepCreateInstance';
import { StepConnectInstance } from './StepConnectInstance';
import { StepConfigureSettings } from './StepConfigureSettings';
import { StepConfigureWebhooks } from './StepConfigureWebhooks';
import { StepImportContacts } from './StepImportContacts';
import { StepImportMessages } from './StepImportMessages';
import { toast } from 'sonner';

export interface SetupData {
  id: string;
  instance_id: string | null;
  overall_status: string;
  step_create_status: StepStatus;
  step_connect_status: StepStatus;
  step_settings_status: StepStatus;
  step_webhooks_status: StepStatus;
  step_contacts_status: StepStatus;
  step_messages_status: StepStatus;
  step_create_data: any;
  step_connect_data: any;
  step_connect_qr_code: string | null;
  step_settings_data: any;
  step_webhooks_data: any;
  step_contacts_data: any;
  step_messages_data: any;
  n8n_webhook_url: string;
}

interface EvolutionN8nSetupProps {
  forceNew?: boolean; // Força criação de nova instância mesmo se houver setups não concluídos
  instanceId?: string | null; // ID da instância específica para continuar o setup
  onSetupCreated?: (setupId: string) => void; // Callback quando novo setup é criado
  onSetupComplete?: () => void; // Callback quando setup é concluído (todas as etapas)
}

export const EvolutionN8nSetup: React.FC<EvolutionN8nSetupProps> = ({ 
  forceNew = false,
  instanceId = null,
  onSetupCreated,
  onSetupComplete
}) => {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>('create');
  const [setupData, setSetupData] = useState<SetupData | null>(null);
  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [nextPendingStep, setNextPendingStep] = useState<SetupStep | null>(null);
  const [availableSetups, setAvailableSetups] = useState<SetupData[]>([]); // Lista de setups não concluídos
  const [webhookError, setWebhookError] = useState<string | null>(null); // Erro de webhook não configurado
  const [instanceName, setInstanceName] = useState<string | null>(null); // Nome da instância
  const { toast } = useToast();
  
  // Ref para controlar se já está criando um setup para evitar condições de corrida (React Strict Mode)
  const isCreatingRef = useRef(false);

  // Função para verificar configuração N8N (extraída para reutilização)
  const checkN8nConfig = async (): Promise<{ config: any; error: string | null }> => {
    if (!companyId) {
      return { config: null, error: 'Empresa não identificada' };
    }

    try {
      // Primeira tentativa: buscar com is_active=true
      const { data: n8nConfig, error: configError } = await supabase
        .from('integration_configs')
        .select('id, config_data, is_active, company_id, integration_type, created_at, updated_at')
        .eq('company_id', companyId)
        .eq('integration_type', 'n8n')
        .eq('is_active', true)
        .maybeSingle();

      // Log detalhado
      console.log('[EvolutionN8nSetup] 🔍 Verificando configuração N8N (tentativa 1 - is_active=true):', {
        companyId,
        found: !!n8nConfig,
        configId: n8nConfig?.id,
        hasConfigData: !!n8nConfig?.config_data,
        configDataType: typeof n8nConfig?.config_data,
        configDataKeys: n8nConfig?.config_data ? Object.keys(n8nConfig.config_data) : [],
        configDataFull: JSON.stringify(n8nConfig?.config_data, null, 2), // Log completo do config_data
        hasWebhookUrl: !!n8nConfig?.config_data?.webhookUrl,
        webhookUrl: n8nConfig?.config_data?.webhookUrl,
        isActive: n8nConfig?.is_active,
        error: configError,
        errorCode: configError?.code,
        errorMessage: configError?.message,
        errorDetails: configError
      });

      // Se encontrou e tem webhookUrl, retornar
      if (n8nConfig && n8nConfig.config_data?.webhookUrl) {
        console.log('[EvolutionN8nSetup] ✅ Configuração encontrada com is_active=true');
        return { config: n8nConfig, error: null };
      }

      // Se houve erro diferente de "não encontrado", logar
      if (configError && configError.code !== 'PGRST116') {
        console.error('[EvolutionN8nSetup] ❌ Erro ao buscar configuração N8N:', configError);
      }

      // Segunda tentativa: buscar sem filtro is_active
      console.log('[EvolutionN8nSetup] 🔍 Tentativa 2 - sem filtro is_active...');
      const { data: allConfigs, error: allConfigsError } = await supabase
        .from('integration_configs')
        .select('id, config_data, is_active, company_id, integration_type, created_at, updated_at')
        .eq('company_id', companyId)
        .eq('integration_type', 'n8n')
        .order('updated_at', { ascending: false });

      console.log('[EvolutionN8nSetup] 📊 Todas as configurações N8N encontradas:', {
        count: allConfigs?.length || 0,
        configs: allConfigs?.map(c => ({
          id: c.id,
          company_id: c.company_id,
          is_active: c.is_active,
          hasConfigData: !!c.config_data,
          configDataKeys: c.config_data ? Object.keys(c.config_data) : [],
          hasWebhookUrl: !!c.config_data?.webhookUrl,
          webhookUrl: c.config_data?.webhookUrl,
          updated_at: c.updated_at
        })),
        error: allConfigsError
      });

      // Procurar a primeira configuração com webhookUrl
      const configWithWebhook = allConfigs?.find(c => c.config_data?.webhookUrl);
      
      if (configWithWebhook) {
        console.log('[EvolutionN8nSetup] ✅ Configuração encontrada sem filtro is_active:', {
          id: configWithWebhook.id,
          is_active: configWithWebhook.is_active,
          webhookUrl: configWithWebhook.config_data?.webhookUrl
        });
        return { config: configWithWebhook, error: null };
      }

      // Terceira tentativa: buscar TODAS as configurações (sem filtro de company_id para debug)
      console.log('[EvolutionN8nSetup] 🔍 Tentativa 3 - debug: todas as configurações N8N (sem filtro company_id)...');
      const { data: allN8nConfigs, error: allN8nError } = await supabase
        .from('integration_configs')
        .select('id, config_data, is_active, company_id, integration_type, created_at, updated_at')
        .eq('integration_type', 'n8n')
        .order('updated_at', { ascending: false })
        .limit(10);

      console.log('[EvolutionN8nSetup] 🔍 DEBUG: Todas as configurações N8N no sistema (últimas 10):', {
        count: allN8nConfigs?.length || 0,
        configs: allN8nConfigs?.map(c => ({
          id: c.id,
          company_id: c.company_id,
          currentCompanyId: companyId,
          companyIdMatch: c.company_id === companyId,
          is_active: c.is_active,
          hasConfigData: !!c.config_data,
          configDataKeys: c.config_data ? Object.keys(c.config_data) : [],
          hasWebhookUrl: !!c.config_data?.webhookUrl,
          webhookUrl: c.config_data?.webhookUrl,
          updated_at: c.updated_at
        })),
        error: allN8nError
      });

      // Se não encontrou nenhuma configuração válida
      return { 
        config: null, 
        error: 'Webhook N8N não configurado. Configure primeiro em Configurações > Integrações > N8N' 
      };

    } catch (error: any) {
      console.error('[EvolutionN8nSetup] ❌ Erro ao verificar configuração N8N:', error);
      return { 
        config: null, 
        error: `Erro ao verificar configuração N8N: ${error.message || 'Erro desconhecido'}` 
      };
    }
  };

  // Função para criar novo setup
  const createNewSetup = async () => {
    if (!companyId) {
      setWebhookError('Empresa não identificada');
      return;
    }

    // Evitar múltiplas chamadas simultâneas (race condition)
    if (isCreatingRef.current) {
      console.log('[EvolutionN8nSetup] ⚠️ Tentativa de criar setup enquanto outro está sendo criado. Ignorando.');
      return;
    }

    isCreatingRef.current = true; // Bloquear novas chamadas

    try {
      setWebhookError(null);
      
      // Verificar configuração N8N
      const { config: n8nConfig, error: configCheckError } = await checkN8nConfig();

      if (configCheckError || !n8nConfig) {
        setWebhookError(configCheckError || 'Webhook N8N não configurado');
        throw new Error(configCheckError || 'Webhook N8N não configurado');
      }

      if (!n8nConfig.config_data?.webhookUrl) {
        const errorMsg = 'Webhook URL não encontrada na configuração N8N. Verifique se a configuração foi salva corretamente em Configurações > Integrações > N8N';
        setWebhookError(errorMsg);
        throw new Error(errorMsg);
      }

      console.log('[EvolutionN8nSetup] ✅ Configuração N8N válida encontrada:', {
        configId: n8nConfig.id,
        webhookUrl: n8nConfig.config_data.webhookUrl,
        isActive: n8nConfig.is_active
      });

      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) {
        throw new Error('Usuário não autenticado');
      }

      // Limpar instâncias órfãs (sem setup associado) da mesma empresa
      // Isso previne acúmulo de instâncias temporárias
      // Buscar instâncias temporárias (nome começa com "setup-" e instance_key começa com "TEMP-")
      const { data: orphanInstances } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('id')
        .eq('hub_company_id', companyId)
        .eq('is_active', false)
        .like('instance_name', 'setup-%')
        .like('instance_key', 'TEMP-%');

      // Deletar instâncias órfãs que não têm setup associado
      if (orphanInstances && orphanInstances.length > 0) {
        for (const orphan of orphanInstances) {
          try {
            // Verificar se há setup associado
            const { data: setup } = await supabase
              .from('mod_comercial_atendimento_whatsapp_n8n_setup')
              .select('id')
              .eq('instance_id', orphan.id)
              .maybeSingle();

            // Se não há setup, deletar instância órfã
            if (!setup) {
              const { error: deleteError } = await supabase
                .from('mod_comercial_atendimento_whatsapp_instances')
                .delete()
                .eq('id', orphan.id);

              if (deleteError) {
                console.warn('[EvolutionN8nSetup] Erro ao deletar instância órfã:', deleteError);
              }
            }
          } catch (error) {
            console.warn('[EvolutionN8nSetup] Erro ao processar instância órfã:', error);
            // Continuar com outras instâncias mesmo se uma falhar
          }
        }
      }

      // Gerar instance_key temporário (será substituído pelo hash real da Evolution API na etapa 1)
      // Formato: TEMP-{timestamp}-{random}
      const tempInstanceKey = `TEMP-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;

      // Gerar nome único para a instância temporária
      // Usar combinação de timestamp + random para evitar colisões
      const generateUniqueName = () => {
        const timestamp = Date.now();
        const random1 = Math.random().toString(36).substring(2, 10);
        const random2 = Math.random().toString(36).substring(2, 10);
        // Usar crypto.randomUUID se disponível, senão usar timestamp + random
        let uuid = '';
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
          uuid = crypto.randomUUID().replace(/-/g, '').substring(0, 12);
        } else {
          uuid = `${random1}${random2}`;
        }
        return `setup-${timestamp}-${uuid}`;
      };

      let uniqueInstanceName = generateUniqueName();
      let attempts = 0;
      const maxAttempts = 5;

      // Verificar se o nome já existe e gerar novo se necessário
      while (attempts < maxAttempts) {
        const { data: existing } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .select('id')
          .eq('instance_name', uniqueInstanceName)
          .maybeSingle();

        if (!existing) {
          break; // Nome único encontrado
        }

        uniqueInstanceName = generateUniqueName();
        attempts++;
      }

      if (attempts >= maxAttempts) {
        throw new Error('Não foi possível gerar um nome único para a instância. Tente novamente.');
      }

      // Criar instância temporária para o setup (sem nome ainda, será definido na etapa 1)
      const { data: tempInstance, error: instanceError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .insert({
          instance_name: uniqueInstanceName,
          instance_key: tempInstanceKey, // Chave temporária (será substituída na etapa 1)
          is_active: false, // Inativo até completar o setup
          hub_company_id: companyId,
          status: 'disconnected',
          created_by: userId, // Adicionar created_by obrigatório
          import_source: 'evolution', // ✅ Instância criada via Evolution API
          setup_completed: false, // ✅ Setup ainda não foi concluído
        })
        .select('id')
        .single();

      if (instanceError || !tempInstance) {
        throw new Error(`Erro ao criar instância temporária: ${instanceError?.message || 'Erro desconhecido'}`);
      }

      const setupId = await createSetupProcess(
        tempInstance.id,
        companyId,
        n8nConfig.config_data.webhookUrl,
        userId
      );
      
      const newSetup = await getSetupProcess(setupId);
      setSetupData(newSetup as SetupData);
      setActiveTab('create');
      setProgress(0);
      onSetupCreated?.(setupId);
      onSetupCreated?.(setupId);
    } catch (error: any) {
      console.error('Erro ao criar novo setup:', error);
      throw error;
    } finally {
      // Pequeno delay antes de liberar para garantir que estado foi atualizado
      setTimeout(() => {
        isCreatingRef.current = false;
      }, 1000);
    }
  };

  // ✅ NOVA LÓGICA: Sincronizar instância importada
  // Se a instância existe mas não tem setup, criar um setup "backfilled"
  const syncImportedInstance = async (targetInstanceId: string) => {
    // Evitar race conditions
    if (isCreatingRef.current) return;
    isCreatingRef.current = true;

    console.log('[EvolutionN8nSetup] 🔄 Tentando sincronizar instância importada:', targetInstanceId);

    try {
      // 1. Buscar dados da instância
      const { data: instance, error: instanceError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .select('*')
        .eq('id', targetInstanceId)
        .single();

      if (instanceError || !instance) {
        console.error('[EvolutionN8nSetup] ❌ Erro ao buscar instância para sync:', instanceError);
        return;
      }

      // 2. Buscar config do N8N (necessário para o setup)
      const { data: n8nConfig } = await supabase
        .from('integration_configs')
        .select('*')
        .eq('integration_type', 'n8n')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .maybeSingle();

      const webhookUrl = n8nConfig?.config_data?.webhookUrl || '';
      const userId = (await supabase.auth.getUser()).data.user?.id;

      if (!userId) {
        console.error('[EvolutionN8nSetup] ❌ Usuário não autenticado para sync');
        return;
      }

      // 3. Criar setup com status preenchido
      const isConnected = instance.status === 'connected' || instance.status === 'open';
      
      const insertData = {
        instance_id: instance.id,
        hub_company_id: instance.hub_company_id,
        company_id: instance.hub_company_id, // Compatibilidade
        n8n_webhook_url: webhookUrl,
        created_by: userId,
        
        // Status Geral
        overall_status: 'in_progress', // Em progresso para concluir importação
        
        // Etapa 1: Criar (Já existe)
        step_create_status: 'completed',
        step_create_data: {
          instance_name: instance.instance_name,
          instance_id: instance.id,
          imported_via: 'sync'
        },
        step_create_completed_at: new Date().toISOString(),

        // Etapa 2: Conectar
        step_connect_status: isConnected ? 'completed' : 'pending',
        step_connect_data: isConnected ? { status: instance.status } : null,
        step_connect_completed_at: isConnected ? new Date().toISOString() : null,

        // Outras etapas
        step_settings_status: 'pending',
        step_webhooks_status: 'pending',
        step_contacts_status: 'pending',
        step_messages_status: 'pending',
      };

      console.log('[EvolutionN8nSetup] 💾 Criando setup sincronizado:', insertData);

      const { data: newSetup, error: createError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .insert(insertData)
        .select('*, instance:mod_comercial_atendimento_whatsapp_instances!instance_id(id, instance_name, status, is_active)') // Já carregar com join
        .single();

      if (createError) {
        console.error('[EvolutionN8nSetup] ❌ Erro ao criar setup sincronizado:', createError);
        toast({
          title: 'Erro ao sincronizar',
          description: 'Falha ao sincronizar dados da instância.',
          variant: 'destructive',
        });
      } else if (newSetup) {
        // Carregar o setup recém-criado
         console.log('[EvolutionN8nSetup] ✅ Setup sincronizado criado com sucesso:', newSetup.id);
         
         if (!forceNew) {
           setSetupData(newSetup as any);
           const progressValue = await calculateSetupProgress(newSetup.id);
           setProgress(progressValue);
           
           const nextStep = await getNextPendingStep(newSetup.id);
           setNextPendingStep(nextStep);
           if (nextStep) setActiveTab(nextStep);
           
           toast({
             title: 'Sincronização concluída',
             description: 'Os dados da instância foram carregados corretamente.',
           });
         }
      }

    } catch (error) {
      console.error('[EvolutionN8nSetup] ❌ Erro fatal no sync:', error);
    } finally {
      setTimeout(() => { isCreatingRef.current = false; }, 1000);
    }
  };

  // Carregar ou criar setup
  useEffect(() => {
    const loadSetup = async () => {
      if (!companyId) return;

      try {
        // Buscar setups não concluídos para esta empresa (mesmo com forceNew, para mostrar na lista)
        // Um setup é considerado não concluído se:
        // - overall_status != 'completed' OU é NULL
        // - OU step_create_status != 'completed' (não iniciou ainda)
        const { data: allSetups, error: allSetupsError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_n8n_setup')
          .select(`
            *,
            instance:mod_comercial_atendimento_whatsapp_instances!instance_id(
              id,
              instance_name,
              status,
              is_active
            )
          `)
          .eq('hub_company_id', companyId) // ✅ Usar hub_company_id
          .order('created_at', { ascending: false });

        // Filtrar apenas setups não concluídos
        // Um setup é considerado não concluído se overall_status não é 'completed'
        // (pode ser NULL, 'in_progress', 'failed', 'not_started')
        const incompleteSetups = allSetups?.filter((setup: any) => {
          return setup.overall_status !== 'completed';
        }) || [];

        // Sempre definir availableSetups (mesmo que vazio) para mostrar na UI
        setAvailableSetups(incompleteSetups as SetupData[]);

        if (incompleteSetups && incompleteSetups.length > 0 && !allSetupsError) {
          // Há setups não concluídos
          
          // Se instanceId foi fornecido, buscar setup específico dessa instância
          let setupToLoad: any = null;
          if (instanceId) {
            setupToLoad = incompleteSetups.find((setup: any) => setup.instance_id === instanceId);
            if (!setupToLoad) {
              // Se não encontrou setup incompleto, buscar qualquer setup dessa instância
              const { data: instanceSetup } = await supabase
                .from('mod_comercial_atendimento_whatsapp_n8n_setup')
                .select(`
                  *,
                  instance:mod_comercial_atendimento_whatsapp_instances!instance_id(
                    id,
                    instance_name,
                    status,
                    is_active
                  )
                `)
                .eq('instance_id', instanceId)
                .eq('hub_company_id', companyId)
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();
              
              if (instanceSetup) {
                setupToLoad = instanceSetup;
              }
            }
          }
          
          // Se forceNew, não carregar automaticamente (usuário escolhe ou cria novo)
          // Se não forceNew, carregar setup específico (se fornecido) ou o mais recente
          if (!forceNew) {
            // ⚠️ CORREÇÃO CRÍTICA: Se instanceId foi fornecido mas não encontrou setup,
            // NÃO carregar o setup mais recente de outra instância!
            // Isso causava o bug onde contatos de uma instância apareciam em outra
            let targetSetup = null;
            
            if (instanceId) {
              // Se instanceId foi especificado, APENAS usar setup dessa instância
              targetSetup = setupToLoad;
              
              if (!targetSetup) {
                console.warn('[EvolutionN8nSetup] ⚠️ instanceId fornecido mas nenhum setup encontrado:', {
                  instanceId,
                  availableSetups: incompleteSetups.map((s: any) => ({
                    id: s.id,
                    instance_id: s.instance_id,
                    instance_name: s.instance?.instance_name
                  }))
                });
                // NÃO carregar nenhum setup - deixar vazio para criar novo
              }
            } else {
              // Se não foi especificado instanceId, pode usar o mais recente
              targetSetup = incompleteSetups[0];
            }
            
            // Só carregar se encontrou um setup válido
            if (targetSetup) {
              console.log('[EvolutionN8nSetup] 📊 Carregando setup:', {
                setup_id: targetSetup.id,
                instance_id: targetSetup.instance_id,
                instance_name: targetSetup.instance?.instance_name,
                hub_company_id: targetSetup.hub_company_id,
                overall_status: targetSetup.overall_status,
                step_contacts_status: targetSetup.step_contacts_status,
                step_contacts_imported: targetSetup.step_contacts_imported,
                step_contacts_total: targetSetup.step_contacts_total,
                step_create_data: targetSetup.step_create_data,
                was_instanceId_provided: !!instanceId,
                matched_instanceId: instanceId === targetSetup.instance_id
              });
              
              const setupData = {
                ...targetSetup,
                instance_name: targetSetup.instance?.instance_name || 'Sem nome',
              } as SetupData;
              
              setSetupData(setupData);
              
              // Calcular progresso
              const progressValue = await calculateSetupProgress(setupData.id);
              setProgress(progressValue);

              // Encontrar próxima etapa pendente
              const nextStep = await getNextPendingStep(setupData.id);
              setNextPendingStep(nextStep);

              // Definir tab ativa baseado na próxima etapa pendente
              if (nextStep) {
                setActiveTab(nextStep);
              } else {
                setActiveTab('create');
              }
            } else {
              console.log('[EvolutionN8nSetup] ℹ️ Nenhum setup válido encontrado para carregar:', {
                instanceId_provided: instanceId,
                total_incomplete_setups: incompleteSetups.length
              });
              // Não fazer nada - deixar o componente mostrar a tela de criar novo setup
            }
          }
          // Se forceNew, não carregar nenhum setup - deixar usuário escolher ou criar novo
        } else {
          // Não há setups não concluídos
          // Se forceNew, não criar automaticamente (usuário deve clicar em "Criar Nova Instância")
          // Se não forceNew, tentar criar novo automaticamente
          // Se não forceNew, tentar criar novo automaticamente
          if (!forceNew) {
            // ⚠️ CORREÇÃO IMPORTANTE: Só criar automaticamente se NÃO foi pedido uma instância específica
            // Se instanceId foi fornecido e não achou setup, NÃO criar um novo setup aleatório!
            if (!instanceId) {
              try {
                await createNewSetup();
              } catch (error: any) {
                // Erro já foi tratado em createNewSetup (setWebhookError)
                console.error('Erro ao criar novo setup:', error);
              }
            } else {
              // ✅ NOVA LÓGICA: Sincronizar instância importada
              // Chamar a função de sincronização definida anteriormente
              await syncImportedInstance(instanceId);
            }
          }
        }
      } catch (error: any) {
        console.error('Erro ao carregar setup:', error);
        if (error.message?.includes('Webhook N8N não configurado')) {
          setWebhookError(error.message);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadSetup();
  }, [companyId, forceNew, instanceId]);

  // Atualizar progresso quando setup mudar
  useEffect(() => {
    if (setupData) {
      calculateSetupProgress(setupData.id).then(setProgress);
      getNextPendingStep(setupData.id).then(setNextPendingStep);
    }
  }, [setupData]);

  // Buscar nome da instância se houver instance_id
  useEffect(() => {
    const fetchInstanceName = async () => {
      if (setupData?.instance_id) {
        const { data: instance } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .select('instance_name')
          .eq('id', setupData.instance_id)
          .single();
        
        if (instance) {
          setInstanceName(instance.instance_name);
        } else {
          setInstanceName(null);
        }
      } else {
        setInstanceName(null);
      }
    };
    
    fetchInstanceName();
  }, [setupData?.instance_id]);

  const getStepStatus = (step: SetupStep): StepStatus => {
    if (!setupData) return 'pending';
    
    const statusMap: Record<SetupStep, keyof SetupData> = {
      create: 'step_create_status',
      connect: 'step_connect_status',
      settings: 'step_settings_status',
      webhooks: 'step_webhooks_status',
      import_contacts: 'step_contacts_status',
      import_messages: 'step_messages_status',
      find_contacts: 'step_contacts_status',
    };

    return (setupData[statusMap[step]] as StepStatus) || 'pending';
  };

  // Ícones específicos para cada etapa
  const getStepSpecificIcon = (step: SetupStep) => {
    const iconClass = "h-4 w-4 flex-shrink-0";
    switch (step) {
      case 'create':
        return <Plus className={iconClass} />;
      case 'connect':
        return <QrCode className={iconClass} />;
      case 'settings':
        return <Settings className={iconClass} />;
      case 'webhooks':
        return <Webhook className={iconClass} />;
      case 'import_contacts':
        return <Users className={iconClass} />;
      case 'import_messages':
        return <MessageSquare className={iconClass} />;
      default:
        return <Settings className={iconClass} />;
    }
  };

  const getStepIcon = (step: SetupStep, status: StepStatus) => {
    // Se completado, mostrar check verde
    if (status === 'completed') {
      return <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0" />;
    }
    // Se processando, mostrar spinner
    if (status === 'processing') {
      return <Loader2 className="h-4 w-4 text-blue-600 dark:text-blue-400 animate-spin flex-shrink-0" />;
    }
    // Se falhou, mostrar alerta
    if (status === 'failed') {
      return <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 flex-shrink-0" />;
    }
    // Se pendente, mostrar ícone específico da etapa
    return getStepSpecificIcon(step);
  };

  // Verificar se etapa é obrigatória
  const isStepRequired = (step: SetupStep): boolean => {
    // Criar e Conectar são obrigatórias
    return step === 'create' || step === 'connect';
  };

  // Verificar se etapa é opcional
  const isStepOptional = (step: SetupStep): boolean => {
    // Settings e Webhooks são opcionais
    return step === 'settings' || step === 'webhooks';
  };

  const getStepBadge = (step: SetupStep, position: 'top' | 'bottom' = 'bottom') => {
    const status = getStepStatus(step);
    const isRequired = isStepRequired(step);
    const isOptional = isStepOptional(step);

    if (position === 'top' && isOptional) {
      return (
        <Badge variant="outline" className="text-[8px] px-1 py-0 text-muted-foreground border-muted-foreground/30 flex-shrink-0" title="Opcional">
          Opcional
        </Badge>
      );
    }

    if (position === 'bottom' && isRequired && status === 'pending') {
      return (
        <Asterisk className="h-2.5 w-2.5 text-red-500 dark:text-red-400 flex-shrink-0" title="Obrigatório" />
      );
    }

    return null;
  };

  // Verificar se configuração básica está completa (create + connect)
  const isBasicSetupComplete = (): boolean => {
    if (!setupData) return false;
    return (
      getStepStatus('create') === 'completed' &&
      getStepStatus('connect') === 'completed'
    );
  };

  // Função para concluir setup (marcar como concluído)
  const handleCompleteSetup = async () => {
    if (!setupData) return;

    try {
      // Atualizar overall_status para 'completed'
      const { error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({
          overall_status: 'completed',
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', setupData.id);

      if (error) {
        console.error('[EvolutionN8nSetup] Erro ao concluir setup:', error);
        toast.error('Erro ao concluir setup', {
          description: error.message || 'Não foi possível marcar o setup como concluído.',
        });
        return;
      }

      // ✅ Atualizar também a tabela de instâncias para marcar setup_completed = true
      if (setupData.instance_id) {
        const { error: instanceError } = await supabase
          .from('mod_comercial_atendimento_whatsapp_instances')
          .update({
            setup_completed: true,
          })
          .eq('id', setupData.instance_id);

        if (instanceError) {
          console.warn('[EvolutionN8nSetup] Aviso: não foi possível atualizar setup_completed na instância:', instanceError);
          // Não falhar o processo por isso, apenas logar
        }
      }

      // Atualizar estado local
      const updated = await getSetupProcess(setupData.id);
      setSetupData(updated as SetupData);
      
      const progressValue = await calculateSetupProgress(setupData.id);
      setProgress(progressValue);

      toast.success('Setup concluído!', {
        description: 'A configuração básica foi concluída com sucesso.',
      });

      // Chamar callback se fornecido
      if (onSetupComplete) {
        onSetupComplete();
      }
    } catch (error: any) {
      console.error('[EvolutionN8nSetup] Erro ao concluir setup:', error);
      toast.error('Erro ao concluir setup', {
        description: error.message || 'Erro desconhecido ao concluir setup.',
      });
    }
  };

  const handleStepComplete = async () => {
    if (setupData) {
      const updated = await getSetupProcess(setupData.id);
      setSetupData(updated as SetupData);
      
      const progressValue = await calculateSetupProgress(setupData.id);
      setProgress(progressValue);

      const nextStep = await getNextPendingStep(setupData.id);
      setNextPendingStep(nextStep);
      
      // Avançar para próxima etapa se houver
      if (nextStep) {
        setActiveTab(nextStep);
      }
    }
  };

  // Se há erro de webhook não configurado, mostrar mensagem clara
  if (webhookError && !setupData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-600" />
            Configuração Necessária
          </CardTitle>
          <CardDescription>
            Configure o webhook N8N antes de criar uma nova instância
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <p className="font-semibold mb-2">{webhookError}</p>
              <p className="text-sm mb-4">
                Para criar uma nova instância WhatsApp, você precisa configurar o webhook N8N primeiro.
              </p>
              <div className="space-y-2">
                <p className="text-sm font-medium">Passos para configurar:</p>
                <ol className="text-sm list-decimal list-inside space-y-1 ml-2">
                  <li>Acesse <strong>Configurações</strong> no menu lateral</li>
                  <li>Vá em <strong>Integrações</strong></li>
                  <li>Configure o <strong>N8N</strong> com a URL do seu webhook</li>
                  <li>Volte aqui e tente criar a instância novamente</li>
                </ol>
              </div>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-2">Carregando setup...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!setupData) {
    // Se há setups não concluídos disponíveis, mostrar lista
    if (availableSetups.length > 0) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Instâncias em Configuração</CardTitle>
            <CardDescription>
              Você tem {availableSetups.length} instância(s) com setup não concluído. Escolha uma para continuar ou crie uma nova.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {availableSetups.map((setup: any) => {
              const instanceName = setup.instance?.instance_name || setup.step_create_data?.instance_name || 'Sem nome';
              return (
                <div
                  key={setup.id}
                  className="p-4 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={async () => {
                    const fullSetup = await getSetupProcess(setup.id);
                    setSetupData(fullSetup as SetupData);
                    const progressValue = await calculateSetupProgress(setup.id);
                    setProgress(progressValue);
                    const nextStep = await getNextPendingStep(setup.id);
                    setNextPendingStep(nextStep);
                    if (nextStep) {
                      setActiveTab(nextStep);
                    }
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold">{instanceName}</h4>
                      <p className="text-sm text-muted-foreground">
                        Status: {setup.overall_status || 'not_started'}
                      </p>
                    </div>
                    <Badge variant={setup.overall_status === 'completed' ? 'default' : 'secondary'}>
                      {setup.overall_status || 'Não iniciado'}
                    </Badge>
                  </div>
                </div>
              );
            })}
            <Button
              onClick={async () => {
                setIsLoading(true);
                try {
                  await createNewSetup();
                } catch (error: any) {
                  console.error('Erro ao criar nova instância:', error);
                } finally {
                  setIsLoading(false);
                }
              }}
              className="w-full gap-2"
            >
              <Plus className="h-4 w-4" />
              Criar Nova Instância
            </Button>
          </CardContent>
        </Card>
      );
    }

    // Se não há setups e não conseguiu criar, mostrar erro com instruções claras
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-yellow-600" />
            Configuração Necessária
          </CardTitle>
          <CardDescription>
            Configure o webhook N8N antes de criar uma nova instância
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <p className="font-semibold mb-2">{webhookError || 'Webhook N8N não configurado'}</p>
              <p className="text-sm mb-4">
                Para criar uma nova instância WhatsApp, você precisa configurar o webhook N8N primeiro.
              </p>
              <div className="space-y-2">
                <p className="text-sm font-medium">Passos para configurar:</p>
                <ol className="text-sm list-decimal list-inside space-y-1 ml-2">
                  <li>Acesse <strong>Configurações</strong> no menu lateral</li>
                  <li>Vá em <strong>Integrações</strong></li>
                  <li>Configure o <strong>N8N</strong> com:
                    <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                      <li>URL do N8N (ex: https://seu-n8n.com)</li>
                      <li>API Key do N8N</li>
                      <li>URL do Webhook (ex: https://seu-n8n.com/webhook/evolution)</li>
                    </ul>
                  </li>
                  <li>Clique em <strong>Salvar Configuração</strong></li>
                  <li>Volte aqui e tente criar a instância novamente</li>
                </ol>
              </div>
            </AlertDescription>
          </Alert>
              <div className="flex flex-col gap-3">
            <div className="flex gap-2 justify-center">
              <Button
                variant="outline"
                onClick={() => {
                  try {
                    // Navegar para a aba N8N dentro de Configurações do WhatsApp Evolution API
                    // module=Integrações&tab=whatsapp-advanced&subtab=n8n
                    navigate('/configuracoes/integracoes?module=Integrações&tab=whatsapp-advanced&subtab=n8n');
                  } catch (error) {
                    console.error('Erro ao navegar para configurações:', error);
                    // Fallback: tentar abrir em nova aba
                    window.open('/configuracoes/integracoes?module=Integrações&tab=whatsapp-advanced&subtab=n8n', '_blank');
                  }
                }}
                className="gap-2"
              >
                <Settings className="h-4 w-4" />
                Ir para Configurações N8N
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  console.log('[EvolutionN8nSetup] 🔄 Verificando configuração manualmente...');
                  const { config, error: checkError } = await checkN8nConfig();
                  if (config && config.config_data?.webhookUrl) {
                    toast.success('✅ Configuração N8N encontrada!', {
                      description: `Webhook: ${config.config_data.webhookUrl.substring(0, 50)}...`
                    });
                    setWebhookError(null);
                    // Tentar criar setup após verificação bem-sucedida
                    try {
                      setIsLoading(true);
                      await createNewSetup();
                    } catch (error: any) {
                      console.error('Erro ao criar setup após verificação:', error);
                      toast.error('Erro ao criar instância', {
                        description: error.message || 'Verifique os logs do console'
                      });
                    } finally {
                      setIsLoading(false);
                    }
                  } else {
                    toast.error('❌ Configuração N8N não encontrada', {
                      description: checkError || 'Verifique se a configuração foi salva corretamente'
                    });
                    setWebhookError(checkError || 'Webhook N8N não configurado');
                  }
                }}
                className="gap-2"
                disabled={isLoading}
              >
                <Loader2 className="h-4 w-4" />
                Verificar Configuração
              </Button>
            </div>
            <Button
              onClick={async () => {
                setIsLoading(true);
                try {
                  await createNewSetup();
                } catch (error: any) {
                  console.error('Erro ao criar nova instância:', error);
                  toast.error('Erro ao criar instância', {
                    description: error.message || 'Verifique os logs do console para mais detalhes'
                  });
                } finally {
                  setIsLoading(false);
                }
              }}
              className="gap-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Tentar Criar Nova Instância
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Setup Evolution via N8N
        </CardTitle>
        <CardDescription>
          Configure sua instância WhatsApp em 6 etapas sequenciais
          {instanceName && (
            <span className="ml-2 font-semibold text-foreground">
              - Instância: {instanceName}
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Barra de Progresso */}
        <div className="mb-6 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progresso Geral</span>
            <span className="font-semibold">{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {Math.round((progress / 100) * 6)} de 6 etapas concluídas
            </p>
            {/* Botão Concluir - aparece quando create e connect estão completos */}
            {isBasicSetupComplete() && setupData?.overall_status !== 'completed' && (
              <Button
                onClick={handleCompleteSetup}
                className="gap-2 h-8 text-xs"
                size="sm"
              >
                <CheckCircle className="h-3.5 w-3.5" />
                Concluir Configuração Básica
              </Button>
            )}
            {setupData?.overall_status === 'completed' && (
              <Badge variant="default" className="gap-1.5">
                <CheckCircle className="h-3 w-3" />
                Concluído
              </Badge>
            )}
          </div>
        </div>

        {/* Tabs com as 6 etapas */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-6 h-auto bg-muted/30 dark:bg-muted/10 p-1.5 gap-1 mb-6 rounded-lg">
            <TabsTrigger 
              value="create" 
              className="flex flex-col items-center justify-center gap-1 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all rounded-md min-h-[60px]"
              title="Criar Instância (Obrigatório)"
            >
              <div className="h-4" />
              <div className="flex items-center gap-1">
                {getStepIcon('create', getStepStatus('create'))}
                <span className="hidden sm:inline font-medium">Criar</span>
              </div>
              {getStepBadge('create', 'bottom')}
            </TabsTrigger>
            <TabsTrigger 
              value="connect" 
              className="flex flex-col items-center justify-center gap-1 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all rounded-md min-h-[60px]"
              title="Conectar Instância (Obrigatório)"
            >
              <div className="h-4" />
              <div className="flex items-center gap-1">
                {getStepIcon('connect', getStepStatus('connect'))}
                <span className="hidden sm:inline font-medium">Conectar</span>
              </div>
              {getStepBadge('connect', 'bottom')}
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="flex flex-col items-center justify-center gap-1 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all rounded-md min-h-[60px]"
              title="Configurar Settings (Opcional)"
            >
              {getStepBadge('settings', 'top')}
              <div className="flex items-center gap-1">
                {getStepIcon('settings', getStepStatus('settings'))}
                <span className="hidden sm:inline font-medium">Settings</span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="webhooks" 
              className="flex flex-col items-center justify-center gap-1 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all rounded-md min-h-[60px]"
              title="Configurar Webhooks (Opcional)"
            >
              {getStepBadge('webhooks', 'top')}
              <div className="flex items-center gap-1">
                {getStepIcon('webhooks', getStepStatus('webhooks'))}
                <span className="hidden sm:inline font-medium">Webhooks</span>
              </div>
            </TabsTrigger>
            <TabsTrigger 
              value="import_contacts" 
              className="flex flex-col items-center justify-center gap-1 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all rounded-md min-h-[60px]"
              title="Importar Contatos"
            >
              <div className="h-4" />
              <div className="flex items-center gap-1">
                {getStepIcon('import_contacts', getStepStatus('import_contacts'))}
                <span className="hidden sm:inline font-medium">Contatos</span>
              </div>
              {getStepBadge('import_contacts', 'bottom')}
            </TabsTrigger>
            <TabsTrigger 
              value="import_messages" 
              className="flex flex-col items-center justify-center gap-1 text-xs px-2 py-2.5 data-[state=active]:bg-background data-[state=active]:shadow-sm data-[state=active]:text-primary transition-all rounded-md min-h-[60px]"
              title="Importar Mensagens"
            >
              <div className="h-4" />
              <div className="flex items-center gap-1">
                {getStepIcon('import_messages', getStepStatus('import_messages'))}
                <span className="hidden sm:inline font-medium">Mensagens</span>
              </div>
              {getStepBadge('import_messages', 'bottom')}
            </TabsTrigger>
          </TabsList>

          {/* Conteúdo das etapas */}
          <TabsContent value="create">
            <StepCreateInstance
              setupData={setupData}
              onComplete={handleStepComplete}
            />
          </TabsContent>

          <TabsContent value="connect">
            <StepConnectInstance
              setupData={setupData}
              onComplete={handleStepComplete}
            />
          </TabsContent>

          <TabsContent value="settings">
            <StepConfigureSettings
              setupData={setupData}
              onComplete={handleStepComplete}
            />
          </TabsContent>

          <TabsContent value="webhooks">
            <StepConfigureWebhooks
              setupData={setupData}
              onComplete={handleStepComplete}
            />
          </TabsContent>

          <TabsContent value="import_contacts">
            <StepImportContacts
              setupData={setupData}
              onComplete={handleStepComplete}
            />
          </TabsContent>

          <TabsContent value="import_messages">
            <StepImportMessages
              setupData={setupData}
              onComplete={handleStepComplete}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

