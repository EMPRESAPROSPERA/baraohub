/**
 * Evolution N8N Setup
 * Componente com 6 abas para gerenciar o setup completo de instâncias Evolution via N8N
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import {
  Zap,
  Plus,
  QrCode,
  Settings,
  Webhook,
  Users,
  MessageSquare,
  CheckCircle,
  Clock,
  AlertCircle,
  Loader2,
  RotateCcw,
  X,
} from 'lucide-react';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { useToast } from '@/hooks/use-toast';

// Importar as abas individuais
import StepCreateInstance from './StepCreateInstance';
import StepConnectInstance from './StepConnectInstance';
import StepConfigureSettings from './StepConfigureSettings';
import StepConfigureWebhooks from './StepConfigureWebhooks';
import StepImportContacts from './StepImportContacts';
import StepImportMessages from './StepImportMessages';

import { calculateSetupProgress, getSetupProcess, getInProgressSetups, cancelSetup } from '@/modules/comercial/atendimento/services/n8nSetupService';
import type { SetupStep, StepStatus } from '@/modules/comercial/atendimento/services/n8nSetupService';

interface StepConfig {
  id: SetupStep;
  label: string;
  icon: any;
  description: string;
}

const SETUP_STEPS: StepConfig[] = [
  {
    id: 'create_instance',
    label: 'Criar Instância',
    icon: Plus,
    description: 'Crie uma nova instância no Evolution API',
  },
  {
    id: 'settings',
    label: 'Configurações',
    icon: Settings,
    description: 'Configure as definições da instância',
  },
  {
    id: 'webhooks',
    label: 'Webhooks',
    icon: Webhook,
    description: 'Configure webhooks do Evolution',
  },
  {
    id: 'connect',
    label: 'Conectar',
    icon: QrCode,
    description: 'Conecte o WhatsApp com QR Code',
  },
  {
    id: 'find_contacts',
    label: 'Contatos',
    icon: Users,
    description: 'Importe contatos do WhatsApp',
  },
  {
    id: 'import_messages',
    label: 'Mensagens',
    icon: MessageSquare,
    description: 'Importe histórico de mensagens',
  },
];

const EvolutionN8nSetup: React.FC = () => {
  const { data: companyData } = useCompanyScope();
  const companyId = companyData?.companyId;
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<SetupStep>('create_instance');
  const [setupData, setSetupData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [hasInitializedTab, setHasInitializedTab] = useState(false);

  // Carregar instância em andamento do localStorage ou banco ao montar
  useEffect(() => {
    if (!companyId) return;

    const loadInProgressSetup = async () => {
      // 1. Tentar carregar do localStorage primeiro
      const savedInstanceId = localStorage.getItem(`n8n_setup_instance_${companyId}`);
      
      if (savedInstanceId) {
        console.log('[EvolutionN8nSetup] Retomando setup do localStorage:', savedInstanceId);
        setSelectedInstanceId(savedInstanceId);
        return;
      }

      // 2. Se não houver no localStorage, buscar no banco
      const result = await getInProgressSetups(companyId);
      if (result.success && result.data && result.data.length > 0) {
        const latestSetup = result.data[0];
        const instanceId = latestSetup.instance_id;
        
        console.log('[EvolutionN8nSetup] Setup em andamento encontrado no banco:', {
          instance_id: instanceId,
          instance_name: latestSetup.instance?.instance_name,
          progress: calculateSetupProgress(latestSetup),
        });

        setSelectedInstanceId(instanceId);
        
        toast({
          title: 'Setup retomado',
          description: `Continuando setup da instância "${latestSetup.instance?.instance_name || 'sem nome'}"`,
        });
      }
    };

    loadInProgressSetup();
  }, [companyId]);

  // Salvar selectedInstanceId no localStorage quando mudar
  useEffect(() => {
    if (selectedInstanceId && companyId) {
      localStorage.setItem(`n8n_setup_instance_${companyId}`, selectedInstanceId);
      console.log('[EvolutionN8nSetup] Instância salva no localStorage:', selectedInstanceId);
    }
  }, [selectedInstanceId, companyId]);

  // Carregar dados do setup
  useEffect(() => {
    loadSetupData();
  }, [selectedInstanceId]);

  // Ao carregar setupData pela primeira vez, determinar qual aba mostrar (retomar de onde parou)
  // IMPORTANTE: Não mudar de aba automaticamente após atualizações de dados, apenas na primeira carga
  useEffect(() => {
    if (setupData && !hasInitializedTab) {
      // Só retomar automaticamente na primeira carga
      const nextStep = getNextPendingStep();
      if (nextStep && nextStep !== activeTab) {
        console.log('[EvolutionN8nSetup] Retomando na etapa:', nextStep);
        setActiveTab(nextStep);
      }
      setHasInitializedTab(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupData?.id]); // Só executar quando o setup ID mudar pela primeira vez
  
  // Resetar hasInitializedTab quando mudar de instância
  useEffect(() => {
    setHasInitializedTab(false);
  }, [selectedInstanceId]);

  const loadSetupData = async () => {
    if (!selectedInstanceId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const result = await getSetupProcess(selectedInstanceId);
      if (result.success && result.data) {
        setSetupData(result.data);
        
        // Se o setup foi concluído, limpar do localStorage
        if (result.data.overall_status === 'completed') {
          console.log('[EvolutionN8nSetup] Setup concluído! Limpando localStorage.');
          localStorage.removeItem(`n8n_setup_instance_${companyId}`);
        }
      }
    } catch (error) {
      console.error('Error loading setup data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStepStatus = (stepId: SetupStep): StepStatus => {
    if (!setupData) return 'pending';
    // Mapear create_instance para create (banco ainda usa step_create_status)
    const dbStepKey = stepId === 'create_instance' ? 'create' : stepId;
    return setupData[`step_${dbStepKey}_status`] || 'pending';
  };

  const getStepIcon = (stepId: SetupStep) => {
    const status = getStepStatus(stepId);
    
    switch (status) {
      case 'completed':
        return CheckCircle;
      case 'processing':
        return Loader2;
      case 'failed':
        return AlertCircle;
      default:
        return Clock;
    }
  };

  const getStepIconColor = (stepId: SetupStep) => {
    const status = getStepStatus(stepId);
    
    switch (status) {
      case 'completed':
        return 'text-green-500';
      case 'processing':
        return 'text-blue-500 animate-spin';
      case 'failed':
        return 'text-red-500';
      default:
        return 'text-gray-400';
    }
  };

  const getNextPendingStep = (): SetupStep | null => {
    if (!setupData) return 'create_instance';

    // Ordem das etapas (ATUALIZADA: settings e webhooks ANTES do connect)
    const stepOrder: SetupStep[] = ['create_instance', 'settings', 'webhooks', 'connect', 'find_contacts', 'import_messages'];

    // Encontrar primeira etapa não concluída
    for (const step of stepOrder) {
      const status = getStepStatus(step);
      if (status !== 'completed') {
        return step;
      }
    }

    // Se todas concluídas, retornar a última
    return 'import_messages';
  };

  const progress = setupData ? calculateSetupProgress(setupData) : 0;

  return (
    <div className="space-y-6">
      {/* Header com progresso */}
      <Card className="border-border/60 dark:border-border/40">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Setup Evolution via N8N
              </CardTitle>
              <CardDescription>
                Configure sua instância WhatsApp em 6 etapas automatizadas
                {setupData?.step_create_data?.instance_name && (
                  <span className="ml-2 font-medium">
                    • {setupData.step_create_data.instance_name}
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={progress === 100 ? "default" : "secondary"} className="text-sm">
                {progress}% Concluído
              </Badge>
              {setupData && setupData.overall_status !== 'completed' && (
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      if (!confirm('Deseja realmente cancelar este setup? Esta ação não pode ser desfeita e deletará a instância do Evolution API.')) {
                        return;
                      }

                      setIsCanceling(true);
                      try {
                        // Buscar instance_name de várias fontes (compatibilidade com estrutura aninhada)
                        const createData = setupData.step_create_data || {};
                        const evInstanceObj = createData.ev_instance || {};
                        
                        const instanceName = setupData.step_create_data?.instance_name 
                                           || evInstanceObj.ev_instanceName 
                                           || evInstanceObj.instanceName
                                           || null;
                        
                        console.log('[EvolutionN8nSetup] Cancelando setup:', {
                          setupId: setupData.id,
                          instanceId: setupData.instance_id,
                          instanceName,
                          hasCreateData: !!createData,
                          hasEvInstance: !!evInstanceObj,
                        });
                        
                        const result = await cancelSetup(
                          setupData.id,
                          setupData.n8n_webhook_url,
                          setupData.instance_id,
                          instanceName,
                          companyId!,
                          companyData?.userId || ''
                        );

                        if (result.success) {
                          // Limpar estado local
                          localStorage.removeItem(`n8n_setup_instance_${companyId}`);
                          setSelectedInstanceId(null);
                          setSetupData(null);
                          setActiveTab('create_instance');
                          toast({
                            title: 'Setup cancelado',
                            description: 'Instância deletada e setup cancelado com sucesso.',
                          });
                        } else {
                          toast({
                            title: 'Erro ao cancelar',
                            description: result.error || 'Erro ao cancelar setup.',
                            variant: 'destructive',
                          });
                        }
                      } catch (error: any) {
                        console.error('Error canceling setup:', error);
                        toast({
                          title: 'Erro',
                          description: error.message || 'Erro ao cancelar setup.',
                          variant: 'destructive',
                        });
                      } finally {
                        setIsCanceling(false);
                      }
                    }}
                    disabled={isCanceling}
                  >
                    {isCanceling ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        Cancelando...
                      </>
                    ) : (
                      <>
                        <X className="h-4 w-4 mr-1" />
                        Cancelar Setup
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (confirm('Deseja iniciar um novo setup? O setup atual será mantido mas você começará um novo.')) {
                        localStorage.removeItem(`n8n_setup_instance_${companyId}`);
                        setSelectedInstanceId(null);
                        setSetupData(null);
                        setActiveTab('create_instance');
                        toast({
                          title: 'Novo setup',
                          description: 'Pronto para criar uma nova instância',
                        });
                      }
                    }}
                  >
                    <RotateCcw className="h-4 w-4 mr-1" />
                    Novo Setup
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Progress value={progress} className="h-2" />
            <div className="flex justify-between items-center text-xs text-muted-foreground">
              <span>
                {setupData?.overall_status === 'completed' 
                  ? 'Setup concluído!' 
                  : setupData 
                    ? 'Retomando de onde parou...' 
                    : 'Pronto para começar'}
              </span>
              <span>
                {SETUP_STEPS.filter(step => getStepStatus(step.id) === 'completed').length} de {SETUP_STEPS.length} etapas
              </span>
            </div>
            
            {setupData && setupData.overall_status !== 'completed' && (
              <div className="flex items-center gap-2 p-2 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-md">
                <Clock className="h-4 w-4 text-blue-600" />
                <span className="text-xs text-blue-800 dark:text-blue-200">
                  Setup em andamento - Continue na aba destacada
                </span>
              </div>
            )}
            
            {setupData?.overall_status === 'completed' && (
              <div className="flex items-center gap-2 p-2 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-md">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <span className="text-xs text-green-800 dark:text-green-200">
                  Setup concluído com sucesso! Instância: {setupData.step_create_data?.instance_name}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Abas do setup */}
      <Card className="border-border/60 dark:border-border/40">
        <CardContent className="pt-6">
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as SetupStep)}>
            <TabsList className="grid w-full grid-cols-6 h-auto p-1 gap-1 bg-muted/50">
              {SETUP_STEPS.map((step) => {
                const StepIcon = step.icon;
                const StatusIcon = getStepIcon(step.id);
                const status = getStepStatus(step.id);

                return (
                  <TabsTrigger
                    key={step.id}
                    value={step.id}
                    className="flex flex-col items-center gap-1 p-3 h-auto data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                  >
                    <div className="relative">
                      <StepIcon className="h-5 w-5" />
                      <StatusIcon 
                        className={`h-3 w-3 absolute -top-1 -right-1 ${getStepIconColor(step.id)}`} 
                      />
                    </div>
                    <span className="text-xs font-medium line-clamp-1">{step.label}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {/* Conteúdo das abas */}
            <TabsContent value="create_instance" className="mt-6">
              <StepCreateInstance
                setupData={setupData}
                onRefresh={loadSetupData}
                onInstanceCreated={(instanceId) => setSelectedInstanceId(instanceId)}
              />
            </TabsContent>

            <TabsContent value="connect" className="mt-6">
              <StepConnectInstance
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
              />
            </TabsContent>

            <TabsContent value="settings" className="mt-6">
              <StepConfigureSettings
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
              />
            </TabsContent>

            <TabsContent value="webhooks" className="mt-6">
              <StepConfigureWebhooks
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
              />
            </TabsContent>

            <TabsContent value="find_contacts" className="mt-6">
              <StepImportContacts
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
              />
            </TabsContent>

            <TabsContent value="import_messages" className="mt-6">
              <StepImportMessages
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default EvolutionN8nSetup;


