import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type SystemHealth, systemMonitor } from '@/core/utils/monitoring';
import { useToast } from "@/core/ui/hooks/useToast";

/**
 * Hook para gerenciar health checks e monitoramento do sistema
 */
export const useSystemHealth = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Query para health check do sistema
  const {
    data: systemHealth,
    isLoading: isHealthLoading,
    error: healthError,
    refetch: refreshHealth
  } = useQuery({
    queryKey: ['system-health'],
    queryFn: () => systemMonitor.performHealthCheck(),
    refetchInterval: 5 * 60 * 1000, // Refetch a cada 5 minutos
    retry: 3,
    staleTime: 2 * 60 * 1000, // Dados ficam frescos por 2 minutos
  });

  // Query para métricas de performance
  const {
    data: performanceMetrics,
    isLoading: isPerformanceLoading
  } = useQuery({
    queryKey: ['performance-metrics'],
    queryFn: () => systemMonitor.collectPerformanceMetrics(),
    refetchInterval: 10 * 60 * 1000, // Refetch a cada 10 minutos
    staleTime: 5 * 60 * 1000,
  });

  // Query para conectividade do Supabase
  const {
    data: isSupabaseConnected,
    isLoading: isConnectivityLoading
  } = useQuery({
    queryKey: ['supabase-connectivity'],
    queryFn: () => systemMonitor.checkSupabaseConnectivity(),
    refetchInterval: 2 * 60 * 1000, // Refetch a cada 2 minutos
    retry: 5,
  });

  // Mutation para backup de configurações
  const backupConfigMutation = useMutation({
    mutationFn: () => systemMonitor.backupCriticalConfig(),
    onSuccess: () => {
      toast({
        title: "Backup Criado",
        description: "Backup das configurações críticas foi criado com sucesso.",
      });
      queryClient.invalidateQueries({ queryKey: ['system-health'] });
    },
    onError: (error) => {
      console.error('Erro ao criar backup:', error);
      toast({
        title: "Erro no Backup",
        description: "Não foi possível criar o backup das configurações.",
        variant: "destructive",
      });
    },
  });

  // Mutation para forçar health check
  const forceHealthCheckMutation = useMutation({
    mutationFn: () => systemMonitor.performHealthCheck(),
    onSuccess: (data) => {
      queryClient.setQueryData(['system-health'], data);
      toast({
        title: "Health Check Concluído",
        description: "Verificação de saúde do sistema atualizada.",
      });
    },
    onError: (error) => {
      console.error('Erro no health check:', error);
      toast({
        title: "Erro no Health Check",
        description: "Não foi possível verificar a saúde do sistema.",
        variant: "destructive",
      });
    },
  });

  // Função para iniciar monitoramento
  const startMonitoring = () => {
    systemMonitor.startMonitoring();
    toast({
      title: "Monitoramento Iniciado",
      description: "Sistema de monitoramento automático ativado.",
    });
  };

  // Função para parar monitoramento
  const stopMonitoring = () => {
    systemMonitor.stopMonitoring();
    toast({
      title: "Monitoramento Parado",
      description: "Sistema de monitoramento automático desativado.",
    });
  };

  // Calcular status geral do sistema
  const getSystemStatus = (): 'healthy' | 'warning' | 'critical' => {
    if (!systemHealth || !isSupabaseConnected) return 'critical';
    
    if (systemHealth.system_alerts > 10 || systemHealth.active_integrations === 0) {
      return 'warning';
    }
    
    return 'healthy';
  };

  // Calcular score de performance
  const getPerformanceScore = (): number => {
    if (!performanceMetrics) return 0;
    
    let score = 100;
    
    // Penalizar por tempo de carregamento alto
    if (performanceMetrics.pageLoadTime > 3000) score -= 20;
    if (performanceMetrics.pageLoadTime > 5000) score -= 30;
    
    // Penalizar por tempo de resposta da API alto
    if (performanceMetrics.apiResponseTime > 1000) score -= 15;
    if (performanceMetrics.apiResponseTime > 2000) score -= 25;
    
    // Penalizar por taxa de erro alta
    if (performanceMetrics.errorRate > 5) score -= 20;
    if (performanceMetrics.errorRate > 10) score -= 40;
    
    return Math.max(0, score);
  };

  return {
    // Dados
    systemHealth,
    performanceMetrics,
    isSupabaseConnected,
    
    // Status calculados
    systemStatus: getSystemStatus(),
    performanceScore: getPerformanceScore(),
    
    // Estados de loading
    isHealthLoading,
    isPerformanceLoading,
    isConnectivityLoading,
    
    // Erros
    healthError,
    
    // Ações
    refreshHealth,
    createBackup: backupConfigMutation.mutate,
    forceHealthCheck: forceHealthCheckMutation.mutate,
    startMonitoring,
    stopMonitoring,
    
    // Estados das mutations
    isCreatingBackup: backupConfigMutation.isPending,
    isForcingHealthCheck: forceHealthCheckMutation.isPending,
  };
};