/**
 * Componente principal do wizard de setup Evolution via N8N
 * 
 * Gerencia o processo completo de criação e configuração de instâncias WhatsApp
 * através de 6 etapas sequenciais.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/core/ui/library/card';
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
  MessageSquare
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
  onSetupCreated?: (setupId: string) => void; // Callback quando novo setup é criado
}

export const EvolutionN8nSetup: React.FC<EvolutionN8nSetupProps> = ({ 
  forceNew = false,
  onSetupCreated 
}) => {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;
  const [activeTab, setActiveTab] = useState<string>('create');
  const [setupData, setSetupData] = useState<SetupData | null>(null);
  const [progress, setProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [nextPendingStep, setNextPendingStep] = useState<SetupStep | null>(null);
  const [availableSetups, setAvailableSetups] = useState<SetupData[]>([]); // Lista de setups não concluídos
  const [webhookError, setWebhookError] = useState<string | null>(null); // Erro de webhook não configurado

  // Função para criar novo setup
  const createNewSetup = async () => {
    if (!companyId) {
      setWebhookError('Empresa não identificada');
      return;
    }

    try {
      setWebhookError(null);
      
      const { data: n8nConfig, error: configError } = await supabase
        .from('integration_configs')
        .select('config_data')
        .eq('company_id', companyId)
        .eq('integration_type', 'n8n')
        .eq('is_active', true)
        .single();

      if (configError || !n8nConfig?.config_data?.webhookUrl) {
        const errorMsg = 'Webhook N8N não configurado. Configure primeiro em Configurações > Integrações > N8N';
        setWebhookError(errorMsg);
        throw new Error(errorMsg);
      }

      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) {
        throw new Error('Usuário não autenticado');
      }

      // Criar instância temporária para o setup (sem nome ainda, será definido na etapa 1)
      const { data: tempInstance, error: instanceError } = await supabase
        .from('mod_comercial_atendimento_whatsapp_instances')
        .insert({
          instance_name: `nova-instancia-${Date.now()}`,
          is_active: false, // Inativo até completar o setup
          hub_company_id: companyId,
          status: 'disconnected',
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
    } catch (error: any) {
      console.error('Erro ao criar novo setup:', error);
      throw error;
    }
  };

  // Carregar ou criar setup
  useEffect(() => {
    const loadSetup = async () => {
      if (!companyId) return;

      try {
        // Se forceNew, criar novo setup diretamente
        if (forceNew) {
          await createNewSetup();
          setIsLoading(false);
          return;
        }

        // Buscar setups não concluídos para esta empresa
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
          .eq('company_id', companyId)
          .order('created_at', { ascending: false });

        // Filtrar apenas setups não concluídos
        // Um setup é considerado não concluído se overall_status não é 'completed'
        // (pode ser NULL, 'in_progress', 'failed', 'not_started')
        const incompleteSetups = allSetups?.filter((setup: any) => {
          return setup.overall_status !== 'completed';
        }) || [];

        if (incompleteSetups && incompleteSetups.length > 0 && !allSetupsError) {
          // Há setups não concluídos - usar o mais recente
          const latestSetup = incompleteSetups[0] as any;
          const setupData = {
            ...latestSetup,
            instance_name: latestSetup.instance?.instance_name || 'Sem nome',
          } as SetupData;
          
          setSetupData(setupData);
          setAvailableSetups(incompleteSetups as SetupData[]);
          
          // Calcular progresso
          const progressValue = await calculateSetupProgress(setupData.id);
          setProgress(progressValue);

          // Encontrar próxima etapa pendente
          const nextStep = await getNextPendingStep(setupData.id);
          setNextPendingStep(nextStep);

          // Definir tab ativa baseado na próxima etapa pendente
          if (nextStep) {
            setActiveTab(nextStep);
          }
        } else {
          // Não há setups não concluídos - tentar criar novo
          try {
            await createNewSetup();
          } catch (error: any) {
            // Erro já foi tratado em createNewSetup (setWebhookError)
            console.error('Erro ao criar novo setup:', error);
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
  }, [companyId, forceNew]);

  // Atualizar progresso quando setup mudar
  useEffect(() => {
    if (setupData) {
      calculateSetupProgress(setupData.id).then(setProgress);
      getNextPendingStep(setupData.id).then(setNextPendingStep);
    }
  }, [setupData]);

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

  const getStepIcon = (step: SetupStep, status: StepStatus) => {
    if (status === 'completed') {
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    }
    if (status === 'processing') {
      return <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />;
    }
    if (status === 'failed') {
      return <AlertCircle className="h-4 w-4 text-red-600" />;
    }
    return <Clock className="h-4 w-4 text-gray-400" />;
  };

  const getStepBadge = (step: SetupStep) => {
    const status = getStepStatus(step);
    const variants: Record<StepStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      completed: 'default',
      processing: 'secondary',
      failed: 'destructive',
      pending: 'outline',
    };

    return (
      <Badge variant={variants[status]} className="ml-2">
        {status === 'completed' && '✓'}
        {status === 'processing' && '⏳'}
        {status === 'failed' && '✗'}
        {status === 'pending' && '○'}
      </Badge>
    );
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

    // Se não há setups e não conseguiu criar, mostrar erro
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <p className="text-muted-foreground mb-4">
              Configure o webhook N8N primeiro antes de iniciar o setup.
            </p>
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
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Tentar Criar Nova Instância
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Buscar nome da instância se houver instance_id
  const [instanceName, setInstanceName] = useState<string | null>(null);
  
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
        }
      }
    };
    
    fetchInstanceName();
  }, [setupData?.instance_id]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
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
          </div>
          {!forceNew && (
            <Button
              variant="outline"
              size="sm"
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
              className="gap-2"
            >
              <Plus className="h-4 w-4" />
              Nova Instância
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Barra de Progresso */}
        <div className="mb-6 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Progresso Geral</span>
            <span className="font-semibold">{progress}%</span>
          </div>
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-muted-foreground text-center">
            {Math.round((progress / 100) * 6)} de 6 etapas concluídas
          </p>
        </div>

        {/* Tabs com as 6 etapas */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-6 mb-6">
            <TabsTrigger value="create" className="flex items-center gap-2 text-xs">
              {getStepIcon('create', getStepStatus('create'))}
              <span className="hidden sm:inline">Criar</span>
              {getStepBadge('create')}
            </TabsTrigger>
            <TabsTrigger value="connect" className="flex items-center gap-2 text-xs">
              {getStepIcon('connect', getStepStatus('connect'))}
              <span className="hidden sm:inline">Conectar</span>
              {getStepBadge('connect')}
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2 text-xs">
              {getStepIcon('settings', getStepStatus('settings'))}
              <span className="hidden sm:inline">Settings</span>
              {getStepBadge('settings')}
            </TabsTrigger>
            <TabsTrigger value="webhooks" className="flex items-center gap-2 text-xs">
              {getStepIcon('webhooks', getStepStatus('webhooks'))}
              <span className="hidden sm:inline">Webhooks</span>
              {getStepBadge('webhooks')}
            </TabsTrigger>
            <TabsTrigger value="import_contacts" className="flex items-center gap-2 text-xs">
              {getStepIcon('import_contacts', getStepStatus('import_contacts'))}
              <span className="hidden sm:inline">Contatos</span>
              {getStepBadge('import_contacts')}
            </TabsTrigger>
            <TabsTrigger value="import_messages" className="flex items-center gap-2 text-xs">
              {getStepIcon('import_messages', getStepStatus('import_messages'))}
              <span className="hidden sm:inline">Mensagens</span>
              {getStepBadge('import_messages')}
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

