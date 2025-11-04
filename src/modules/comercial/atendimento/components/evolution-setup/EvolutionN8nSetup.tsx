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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  X,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { useCompanyScope } from '@/hooks/useCompanyScope';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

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
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<SetupStep>('create_instance');
  const [setupData, setSetupData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [isCanceling, setIsCanceling] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [hasInitializedTab, setHasInitializedTab] = useState(false);
  const [availableInstances, setAvailableInstances] = useState<any[]>([]);
  const [isHeaderExpanded, setIsHeaderExpanded] = useState(false);

  // Escutar evento "Novo Setup" vindo do botão no header da página
  useEffect(() => {
    const handleNewSetup = () => {
      console.log('[EvolutionN8nSetup] 🆕 Evento "Novo Setup" recebido');
      if (confirm('Deseja iniciar um novo setup? O setup atual será mantido mas você começará um novo.')) {
        localStorage.removeItem(`n8n_setup_instance_${companyId}`);
        setSelectedInstanceId(null);
        setSetupData(null);
        setActiveTab('create_instance');
        setHasInitializedTab(false);
        toast({
          title: 'Novo setup',
          description: 'Pronto para criar uma nova instância',
        });
      }
    };

    window.addEventListener('evolution-setup-new-instance', handleNewSetup);
    return () => window.removeEventListener('evolution-setup-new-instance', handleNewSetup);
  }, [companyId]);
  
  // Expor dados para o seletor no header da página
  useEffect(() => {
    // Função helper para calcular progresso de uma instância (apenas etapas obrigatórias)
    const calculateInstanceProgress = (setup: any): number => {
      const stepIdToDbField: Record<string, string> = {
        'create_instance': 'create',
        'connect': 'connect',
        'find_contacts': 'contacts',
        'import_messages': 'messages',
      };
      
      const mainSteps = ['create_instance', 'connect', 'find_contacts', 'import_messages'];
      const completedMain = mainSteps.filter(step => {
        const dbStepKey = stepIdToDbField[step] || step;
        return setup[`step_${dbStepKey}_status`] === 'completed';
      }).length;
      
      return Math.round((completedMain / mainSteps.length) * 100);
    };
    
    // Disparar evento com dados das instâncias disponíveis (mesmo se vazio)
    const instances = availableInstances.map(setup => {
      const instanceProgress = calculateInstanceProgress(setup);
      let instanceName = 'Sem nome';
      if (Array.isArray(setup.step_create_data)) {
        instanceName = setup.step_create_data[0]?.instance_name 
                    || setup.step_create_data[0]?.ev_instance?.ev_instanceName
                    || setup.instance?.instance_name 
                    || 'Sem nome';
      } else {
        instanceName = setup.step_create_data?.instance_name 
                    || setup.step_create_data?.ev_instance?.ev_instanceName
                    || setup.instance?.instance_name 
                    || 'Sem nome';
      }
      
      return {
        id: setup.instance_id,
        name: instanceName,
        progress: instanceProgress,
      };
    });
    
    window.dispatchEvent(new CustomEvent('evolution-setup-instances-updated', {
      detail: {
        instances,
        selectedId: selectedInstanceId,
      }
    }));
  }, [availableInstances, selectedInstanceId]);
  
  // Escutar evento de seleção de instância vindo do header
  useEffect(() => {
    const handleInstanceSelected = (event: any) => {
      const instanceId = event.detail?.instanceId;
      if (instanceId) {
        console.log('[EvolutionN8nSetup] 📌 Instância selecionada via header:', instanceId);
        setSelectedInstanceId(instanceId);
        setHasInitializedTab(false);
      }
    };
    
    window.addEventListener('evolution-setup-select-instance', handleInstanceSelected);
    return () => window.removeEventListener('evolution-setup-select-instance', handleInstanceSelected);
  }, []);

  // Configurar realtime para monitorar mudanças nas instâncias E setups
  useEffect(() => {
    if (!companyId) return;

    console.log('[EvolutionN8nSetup] 🔴 Configurando realtime para instâncias WhatsApp e setups...');

    const channel = supabase
      .channel('whatsapp-instances-and-setup-realtime')
      .on(
        'postgres_changes',
        {
          event: '*', // INSERT, UPDATE, DELETE
          schema: 'public',
          table: 'mod_comercial_atendimento_whatsapp_instances',
        },
        (payload) => {
          console.log('[EvolutionN8nSetup] 🔴 REALTIME - Mudança na tabela de instâncias:', payload);
          
          // Invalidar cache do React Query
          queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
          console.log('[EvolutionN8nSetup] ✅ Cache invalidado via realtime (instâncias)');
          
          // Recarregar lista de instâncias em progresso
          const reloadInstances = async () => {
            const result = await getInProgressSetups(companyId);
            if (result.success && result.data) {
              setAvailableInstances(result.data);
              console.log('[EvolutionN8nSetup] ✅ Lista de instâncias atualizada via realtime');
            }
          };
          reloadInstances();
          
          // Se a instância atual foi deletada, limpar seleção
          if (payload.eventType === 'DELETE' && payload.old?.id === selectedInstanceId) {
            console.log('[EvolutionN8nSetup] 🗑️ Instância selecionada foi deletada, limpando seleção');
            setSelectedInstanceId(null);
            setSetupData(null);
            setActiveTab('create_instance');
            toast({
              title: 'Instância deletada',
              description: 'A instância que você estava configurando foi removida.',
              variant: 'destructive',
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE', // Apenas UPDATE para não duplicar reloads
          schema: 'public',
          table: 'mod_comercial_atendimento_whatsapp_n8n_setup',
          filter: `company_id=eq.${companyId}`,
        },
        (payload) => {
          console.log('[EvolutionN8nSetup] 🔴 REALTIME - Mudança na tabela de setup:', payload);
          
          // Se for o setup que estamos visualizando, recarregar
          if (payload.new?.instance_id === selectedInstanceId) {
            console.log('[EvolutionN8nSetup] ✅ Setup da instância atual foi atualizado, recarregando...');
            loadSetupData();
          }
        }
      )
      .subscribe((status) => {
        console.log('[EvolutionN8nSetup] 🔴 REALTIME Status:', status);
      });

    return () => {
      console.log('[EvolutionN8nSetup] 🔴 Removendo subscription realtime...');
      supabase.removeChannel(channel);
    };
  }, [companyId, selectedInstanceId]);

  // Carregar instâncias em andamento do banco
  useEffect(() => {
    if (!companyId) return;

    const loadInProgressSetups = async () => {
      const result = await getInProgressSetups(companyId);
      if (result.success && result.data) {
        setAvailableInstances(result.data);
        
        // 1. Tentar carregar do localStorage primeiro
        const savedInstanceId = localStorage.getItem(`n8n_setup_instance_${companyId}`);
        
        if (savedInstanceId && result.data.some((s: any) => s.instance_id === savedInstanceId)) {
          console.log('[EvolutionN8nSetup] Retomando setup do localStorage:', savedInstanceId);
          setSelectedInstanceId(savedInstanceId);
          return;
        }

        // 2. Se não houver no localStorage ou não for válido, usar a primeira em andamento
        if (result.data.length > 0) {
          const latestSetup = result.data[0];
          const instanceId = latestSetup.instance_id;
          
          console.log('[EvolutionN8nSetup] Setup em andamento encontrado no banco:', {
            instance_id: instanceId,
            instance_name: latestSetup.instance?.instance_name,
            progress: calculateSetupProgress(latestSetup),
            total_instances: result.data.length,
          });

          setSelectedInstanceId(instanceId);
          
          if (result.data.length > 1) {
            toast({
              title: `${result.data.length} setups em andamento`,
              description: `Use o seletor no topo para escolher qual instância configurar.`,
            });
          } else {
            toast({
              title: 'Setup retomado',
              description: `Continuando setup da instância "${latestSetup.instance?.instance_name || 'sem nome'}"`,
            });
          }
        }
      }
    };

    loadInProgressSetups();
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
      console.log('[EvolutionN8nSetup] 🔍 Carregando setup para instância:', selectedInstanceId);
      const result = await getSetupProcess(selectedInstanceId);
      
      console.log('[EvolutionN8nSetup] 📬 Resultado do getSetupProcess:', {
        success: result.success,
        hasData: !!result.data,
        data_keys: result.data ? Object.keys(result.data) : [],
        step_create_data_exists: !!result.data?.step_create_data,
        step_create_data_type: typeof result.data?.step_create_data,
        step_create_data: result.data?.step_create_data,
      });
      
      if (result.success && result.data) {
        setSetupData(result.data);
        
        console.log('[EvolutionN8nSetup] ✅ setupData definido:', {
          id: result.data.id,
          instance_id: result.data.instance_id,
          overall_status: result.data.overall_status,
          has_step_create_data: !!result.data.step_create_data,
          step_create_status: result.data.step_create_status,
        });
        
        // Se o setup foi concluído, limpar do localStorage
        if (result.data.overall_status === 'completed') {
          console.log('[EvolutionN8nSetup] Setup concluído! Limpando localStorage.');
          localStorage.removeItem(`n8n_setup_instance_${companyId}`);
        }
      } else {
        console.error('[EvolutionN8nSetup] ❌ Falha ao carregar setup:', result.error);
      }
    } catch (error) {
      console.error('[EvolutionN8nSetup] ❌ Exceção ao carregar setup data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStepStatus = (stepId: SetupStep): StepStatus => {
    if (!setupData) return 'pending';
    
    // Mapear IDs de etapas para nomes de campos no banco
    const stepIdToDbField: Record<SetupStep, string> = {
      'create_instance': 'create',
      'settings': 'settings',
      'webhooks': 'webhooks',
      'connect': 'connect',
      'find_contacts': 'contacts', // IMPORTANTE: No banco é step_contacts_status
      'import_messages': 'messages', // IMPORTANTE: No banco é step_messages_status
    };
    
    const dbStepKey = stepIdToDbField[stepId] || stepId;
    const statusValue = setupData[`step_${dbStepKey}_status`] || 'pending';
    
    console.log('[EvolutionN8nSetup] getStepStatus:', {
      stepId,
      dbStepKey,
      fieldName: `step_${dbStepKey}_status`,
      statusValue,
    });
    
    return statusValue;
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
    const isOptionalStep = stepId === 'settings' || stepId === 'webhooks';
    
    switch (status) {
      case 'completed':
        return 'text-green-500';
      case 'processing':
        return 'text-blue-500 animate-spin';
      case 'failed':
        return 'text-red-500';
      default:
        // Etapas opcionais têm cor diferente quando pendentes
        return isOptionalStep ? 'text-gray-300 dark:text-gray-600' : 'text-gray-400';
    }
  };

  const getNextPendingStep = (): SetupStep | null => {
    if (!setupData) return 'create_instance';

    // Fluxo principal: create → connect → contacts → messages
    // Settings e webhooks são OPCIONAIS (não bloqueiam o fluxo)
    const mainSteps: SetupStep[] = ['create_instance', 'connect', 'find_contacts', 'import_messages'];

    // Encontrar primeira etapa principal não concluída
    for (const step of mainSteps) {
      const status = getStepStatus(step);
      if (status !== 'completed') {
        return step;
      }
    }

    // Se todas as principais concluídas, retornar a última
    return 'import_messages';
  };

  const completeSetup = async () => {
    if (!setupData?.id || !companyId) return;

    setIsCompleting(true);
    try {
      const { error } = await supabase
        .from('mod_comercial_atendimento_whatsapp_n8n_setup')
        .update({
          overall_status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', setupData.id)
        .eq('company_id', companyId);

      if (error) throw error;

      toast({
        title: '✅ Setup concluído!',
        description: 'A instância está pronta para uso.',
      });

      // Recarregar dados
      await loadSetupData();
      
      // Invalidar cache para atualizar lista de instâncias
      queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
      
    } catch (error: any) {
      console.error('[EvolutionN8nSetup] Erro ao concluir setup:', error);
      toast({
        title: 'Erro ao concluir',
        description: error.message || 'Não foi possível concluir o setup.',
        variant: 'destructive',
      });
    } finally {
      setIsCompleting(false);
    }
  };

  const handleGoToNextStep = () => {
    const nextStep = getNextPendingStep();
    if (nextStep && nextStep !== activeTab) {
      setActiveTab(nextStep);
      toast({
        title: 'Próxima etapa',
        description: `Avançando para: ${SETUP_STEPS.find(s => s.id === nextStep)?.label}`,
      });
    }
  };

  // Calcular progresso apenas das etapas obrigatórias
  const calculateMainProgress = (): number => {
    if (!setupData) return 0;
    
    const mainSteps: SetupStep[] = ['create_instance', 'connect', 'find_contacts', 'import_messages'];
    const completedMain = mainSteps.filter(step => getStepStatus(step) === 'completed').length;
    
    return Math.round((completedMain / mainSteps.length) * 100);
  };
  
  // Calcular quantas opcionais foram concluídas
  const getOptionalCompleted = (): { completed: number; total: number } => {
    if (!setupData) return { completed: 0, total: 2 };
    
    const optionalSteps: SetupStep[] = ['settings', 'webhooks'];
    const completedOptional = optionalSteps.filter(step => getStepStatus(step) === 'completed').length;
    
    return { completed: completedOptional, total: optionalSteps.length };
  };
  
  const progress = calculateMainProgress();
  const optionalProgress = getOptionalCompleted();
  
  // LOG TEMPORÁRIO - Verificar setupData completo
  if (setupData) {
    console.log('[EvolutionN8nSetup] 🔍 RENDER - setupData:', {
      hasSetupData: !!setupData,
      setupData_keys: Object.keys(setupData),
      step_create_data: setupData.step_create_data,
      step_create_data_type: typeof setupData.step_create_data,
      is_array: Array.isArray(setupData.step_create_data),
      has_step_create_data: !!setupData.step_create_data,
      step_create_status: setupData.step_create_status,
    });
  } else {
    console.log('[EvolutionN8nSetup] 🔍 RENDER - setupData é NULL');
  }
  
  // Extrair nome da instância (considerando que pode vir como array ou objeto)
  // IMPORTANTE: O nome pode estar em vários lugares devido ao processamento
  let currentInstanceName = null;
  if (setupData?.step_create_data) {
    if (Array.isArray(setupData.step_create_data)) {
      const firstElement = setupData.step_create_data[0] || {};
      // Tentar várias possibilidades
      currentInstanceName = firstElement.instance_name 
                         || firstElement.ev_instance?.ev_instanceName
                         || firstElement.ev_instance?.instanceName
                         || null;
      console.log('[EvolutionN8nSetup] 📝 Extraindo de ARRAY:', {
        first_element_keys: Object.keys(firstElement),
        instance_name: currentInstanceName,
        has_ev_instance: !!firstElement.ev_instance,
        ev_instanceName: firstElement.ev_instance?.ev_instanceName,
      });
    } else {
      // Tentar várias possibilidades
      currentInstanceName = setupData.step_create_data.instance_name 
                         || setupData.step_create_data.ev_instance?.ev_instanceName
                         || setupData.step_create_data.ev_instance?.instanceName
                         || null;
      console.log('[EvolutionN8nSetup] 📝 Extraindo de OBJETO:', {
        step_create_data_keys: Object.keys(setupData.step_create_data),
        instance_name: currentInstanceName,
        has_ev_instance: !!setupData.step_create_data.ev_instance,
        ev_instanceName: setupData.step_create_data.ev_instance?.ev_instanceName,
      });
    }
    
    console.log('[EvolutionN8nSetup] 📝 Nome da instância FINAL extraído:', {
      currentInstanceName,
      will_show: !!currentInstanceName,
    });
  } else {
    console.log('[EvolutionN8nSetup] ⚠️ step_create_data não existe em setupData');
  }

  return (
    <div className="space-y-4">
      {/* Header com progresso */}
      <Card className="border-border/60 dark:border-border/40 shadow-sm">
        <CardHeader className={isHeaderExpanded ? "px-6 pt-4 pb-3 space-y-3" : "px-6 py-2.5"}>
          <div className="flex items-center justify-between gap-4">
            {/* Título com botão de expandir/colapsar */}
            <button 
              className="flex items-center gap-2.5 hover:opacity-80 transition-opacity text-left flex-1"
              onClick={() => setIsHeaderExpanded(!isHeaderExpanded)}
            >
              <div className="p-1.5 bg-primary/10 rounded-lg flex-shrink-0">
                <Zap className="h-4 w-4 text-primary" />
              </div>
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="text-base font-semibold">Setup Evolution</span>
                {currentInstanceName && (
                  <Badge variant="outline" className="font-normal text-xs flex-shrink-0">
                    {currentInstanceName}
                  </Badge>
                )}
                {!isHeaderExpanded && (
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <div className="relative w-12 h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div 
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary to-primary-gradient transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-primary dark:text-primary min-w-[28px]">
                      {progress}%
                    </span>
                  </div>
                )}
                <ChevronDown 
                  className={`h-3.5 w-3.5 text-muted-foreground transition-transform flex-shrink-0 ml-auto ${
                    isHeaderExpanded ? 'rotate-180' : ''
                  }`} 
                />
              </div>
            </button>

            {/* Botões de Ação */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Botão Concluir Setup - aparece quando a conexão foi estabelecida */}
              {setupData && 
               setupData.overall_status !== 'completed' && 
               getStepStatus('connect') === 'completed' && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs text-green-600 dark:text-green-500 hover:bg-green-600 hover:text-white dark:hover:text-white gap-1 font-medium"
                  onClick={completeSetup}
                  disabled={isCompleting}
                >
                  {isCompleting ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Concluindo...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-3 w-3" />
                      <span>Concluir</span>
                    </>
                  )}
                </Button>
              )}
              
              {setupData && setupData.overall_status !== 'completed' && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2.5 text-xs text-destructive hover:bg-destructive hover:text-destructive-foreground gap-1"
                  onClick={async () => {
                    if (!confirm('Deseja realmente cancelar este setup? Esta ação não pode ser desfeita e deletará a instância do Evolution API.')) {
                      return;
                    }

                    setIsCanceling(true);
                    try {
                      let createData = setupData.step_create_data || {};
                      if (Array.isArray(createData)) {
                        createData = createData[0] || {};
                      }
                      const evInstanceObj = createData.ev_instance || {};
                      
                      const instanceName = createData.instance_name 
                                         || evInstanceObj.ev_instanceName 
                                         || evInstanceObj.instanceName
                                         || null;
                      
                      const result = await cancelSetup(
                        setupData.id,
                        setupData.n8n_webhook_url,
                        selectedInstanceId,
                        instanceName,
                        companyId!,
                        companyData?.userId || ''
                      );

                      if (result.success) {
                        localStorage.removeItem(`n8n_setup_instance_${companyId}`);
                        setSelectedInstanceId(null);
                        setSetupData(null);
                        setActiveTab('create_instance');
                        
                        queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
                        
                        const reloadResult = await getInProgressSetups(companyId);
                        if (reloadResult.success && reloadResult.data) {
                          setAvailableInstances(reloadResult.data);
                        }
                        
                        toast({
                          title: 'Setup cancelado',
                          description: 'Instância deletada e setup cancelado com sucesso.',
                        });
                      } else {
                        const isPermissionError = result.error?.includes('PERMISSÃO NEGADA') || 
                                                 result.error?.includes('permission denied');
                        
                        toast({
                          title: isPermissionError ? 'Permissão negada' : 'Erro ao cancelar',
                          description: isPermissionError 
                            ? 'Você precisa ser administrador para deletar instâncias.'
                            : (result.error || 'Erro ao cancelar setup.'),
                          variant: 'destructive',
                        });
                      }
                    } catch (error: any) {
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
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Cancelando...</span>
                    </>
                  ) : (
                    <>
                      <X className="h-3 w-3" />
                      <span>Cancelar</span>
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>

          {/* Detalhes expandíveis */}
          {isHeaderExpanded && (
            <>
              {/* Barra de Progresso */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground text-[11px]">
                      Progresso das etapas essenciais
                    </span>
                    {optionalProgress.completed > 0 && (
                      <Badge variant="secondary" className="text-[9px] px-1 py-0 h-3.5">
                        +{optionalProgress.completed} opcional{optionalProgress.completed > 1 ? 'is' : ''}
                      </Badge>
                    )}
                  </div>
                  <span className="text-muted-foreground font-medium text-[11px]">
                    {progress === 100 
                      ? '✓ Completo' 
                      : `${progress}%`}
                  </span>
                </div>
                <Progress value={progress} className="h-1.5" />
                
                {/* Indicador visual de opcionais */}
                {optionalProgress.completed < optionalProgress.total && progress === 100 && (
                  <p className="text-[10px] text-muted-foreground/60 text-center">
                    Você pode configurar {optionalProgress.total - optionalProgress.completed} etapa{optionalProgress.total - optionalProgress.completed > 1 ? 's' : ''} opcional{optionalProgress.total - optionalProgress.completed > 1 ? 'is' : ''} adicional{optionalProgress.total - optionalProgress.completed > 1 ? 'is' : ''}
                  </p>
                )}
              </div>
              
              {/* Mensagens de Status - Com controle de espaçamento */}
              <div className="space-y-1 mt-3">
                {/* Indicador de conclusão rápida disponível */}
                {setupData && 
                 setupData.overall_status !== 'completed' && 
                 getStepStatus('connect') === 'completed' && 
                 progress < 100 && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50/50 dark:bg-green-950/10 border border-green-200/50 dark:border-green-900/50 rounded-md">
                    <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                    <p className="text-[11px] text-green-800 dark:text-green-200">
                      <strong>Instância conectada!</strong> Você pode concluir o setup agora ou continuar para importar contatos e mensagens.
                    </p>
                  </div>
                )}

                {/* Alerta de Setup em andamento */}
                {setupData && setupData.overall_status !== 'completed' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-50/50 dark:bg-blue-950/10 border border-blue-200/50 dark:border-blue-900/50 rounded-md">
                    <Clock className="h-3 w-3 text-blue-600" />
                    <p className="text-[11px] text-blue-900 dark:text-blue-100">
                      <strong>Setup em andamento</strong> • Continue na próxima etapa ou configure as opcionais
                    </p>
                  </div>
                )}
                
                {/* Setup concluído */}
                {setupData?.overall_status === 'completed' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50/50 dark:bg-green-950/10 border border-green-200/50 dark:border-green-900/50 rounded-md">
                    <CheckCircle className="h-3 w-3 text-green-600" />
                    <p className="text-[11px] text-green-900 dark:text-green-100">
                      <strong>Setup concluído!</strong> • Instância {currentInstanceName || 'configurada'} pronta para uso
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </CardHeader>
      </Card>

      {/* Abas do setup */}
      <Card className="border-border/60 dark:border-border/40">
        <CardContent className="pt-4 pb-4">
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as SetupStep)}>
            <TabsList className="grid w-full grid-cols-6 h-auto p-0.5 gap-0.5 bg-muted/50">
              {SETUP_STEPS.map((step) => {
                const StepIcon = step.icon;
                const StatusIcon = getStepIcon(step.id);
                const status = getStepStatus(step.id);
                const isOptional = step.id === 'settings' || step.id === 'webhooks';

                return (
                  <TabsTrigger
                    key={step.id}
                    value={step.id}
                    className={`flex flex-col items-center p-2 h-auto data-[state=active]:bg-primary data-[state=active]:text-primary-foreground relative ${
                      isOptional ? 'gap-1.5' : 'gap-0.5'
                    } ${isOptional && status === 'pending' ? 'opacity-50' : ''}`}
                  >
                    {isOptional ? (
                      <Badge 
                        variant="outline" 
                        className="text-[8px] px-1 py-0 h-4 bg-muted text-muted-foreground border-muted-foreground/20"
                      >
                        Opcional
                      </Badge>
                    ) : (
                      // Espaçador invisível para alinhamento
                      <div className="h-4" />
                    )}
                    <div className="relative">
                      <StepIcon className="h-4 w-4" />
                      <StatusIcon 
                        className={`h-2.5 w-2.5 absolute -top-0.5 -right-0.5 ${getStepIconColor(step.id)}`} 
                      />
                    </div>
                    <span className="text-[11px] font-medium line-clamp-1">{step.label}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {/* Mensagem de sucesso da etapa atual */}
            {setupData && (
              <div className="mt-3">
                {getStepStatus('create_instance') === 'completed' && activeTab === 'create_instance' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50/50 dark:bg-green-950/10 border border-green-200/50 dark:border-green-900/50 rounded-md">
                    <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                    <p className="text-[11px] text-green-900 dark:text-green-100">
                      <span className="font-medium">Instância criada com sucesso!</span>
                    </p>
                  </div>
                )}
                
                {getStepStatus('connect') === 'completed' && activeTab === 'connect' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50/50 dark:bg-green-950/10 border border-green-200/50 dark:border-green-900/50 rounded-md">
                    <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                    <p className="text-[11px] text-green-900 dark:text-green-100">
                      <span className="font-medium">Instância conectada com sucesso!</span>
                    </p>
                  </div>
                )}
                
                {getStepStatus('find_contacts') === 'completed' && activeTab === 'find_contacts' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50/50 dark:bg-green-950/10 border border-green-200/50 dark:border-green-900/50 rounded-md">
                    <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                    <p className="text-[11px] text-green-900 dark:text-green-100">
                      <span className="font-medium">Contatos importados com sucesso!</span>
                      {' '}
                      <span className="text-green-700 dark:text-green-300">
                        ({setupData.step_contacts_imported} contatos)
                      </span>
                    </p>
                  </div>
                )}
                
                {getStepStatus('import_messages') === 'completed' && activeTab === 'import_messages' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50/50 dark:bg-green-950/10 border border-green-200/50 dark:border-green-900/50 rounded-md">
                    <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                    <p className="text-[11px] text-green-900 dark:text-green-100">
                      <span className="font-medium">Mensagens importadas com sucesso!</span>
                      {' '}
                      <span className="text-green-700 dark:text-green-300">
                        ({setupData.step_messages_imported} mensagens)
                      </span>
                    </p>
                  </div>
                )}
                
                {getStepStatus('settings') === 'completed' && activeTab === 'settings' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50/50 dark:bg-green-950/10 border border-green-200/50 dark:border-green-900/50 rounded-md">
                    <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                    <p className="text-[11px] text-green-900 dark:text-green-100">
                      <span className="font-medium">Configurações aplicadas com sucesso!</span>
                    </p>
                  </div>
                )}
                
                {getStepStatus('webhooks') === 'completed' && activeTab === 'webhooks' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-green-50/50 dark:bg-green-950/10 border border-green-200/50 dark:border-green-900/50 rounded-md">
                    <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                    <p className="text-[11px] text-green-900 dark:text-green-100">
                      <span className="font-medium">Webhooks configurados com sucesso!</span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Conteúdo das abas */}
            <TabsContent value="create_instance" className="mt-4">
              <StepCreateInstance
                setupData={setupData}
                onRefresh={loadSetupData}
                onInstanceCreated={async (instanceId) => {
                  setSelectedInstanceId(instanceId);
                  
                  // Invalidar cache do React Query para atualizar lista de instâncias
                  queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
                  console.log('[EvolutionN8nSetup] ✅ Cache do React Query invalidado após criação');
                  
                  // Aguardar refresh dos dados antes de mudar de aba
                  await loadSetupData();
                  
                  // Após criar, ir para conectar
                  setTimeout(() => {
                    setActiveTab('connect');
                    toast({
                      title: 'Próxima etapa',
                      description: 'Agora conecte sua instância com o WhatsApp',
                    });
                  }, 500);
                }}
              />
            </TabsContent>

            <TabsContent value="connect" className="mt-4">
              <StepConnectInstance
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
                onConnected={() => {
                  // Invalidar cache do React Query para atualizar status da instância
                  queryClient.invalidateQueries({ queryKey: ['whatsapp-instances'] });
                  console.log('[EvolutionN8nSetup] ✅ Cache do React Query invalidado após conectar');
                  
                  // Após conectar, ir para contatos
                  setTimeout(() => {
                    setActiveTab('find_contacts');
                    toast({
                      title: 'Próxima etapa',
                      description: 'Importe os contatos do WhatsApp',
                    });
                  }, 1500);
                }}
              />
            </TabsContent>

            <TabsContent value="settings" className="mt-4">
              <StepConfigureSettings
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
              />
            </TabsContent>

            <TabsContent value="webhooks" className="mt-4">
              <StepConfigureWebhooks
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
              />
            </TabsContent>

            <TabsContent value="find_contacts" className="mt-4">
              <StepImportContacts
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
                onCompleted={() => {
                  // Após contatos, ir para mensagens
                  setTimeout(() => {
                    setActiveTab('import_messages');
                    toast({
                      title: 'Última etapa',
                      description: 'Importe o histórico de mensagens',
                    });
                  }, 1500);
                }}
              />
            </TabsContent>

            <TabsContent value="import_messages" className="mt-4">
              <StepImportMessages
                setupData={setupData}
                onRefresh={loadSetupData}
                instanceId={selectedInstanceId}
                onCompleted={() => {
                  toast({
                    title: '🎉 Setup concluído!',
                    description: 'Sua instância está pronta para uso',
                  });
                }}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default EvolutionN8nSetup;


