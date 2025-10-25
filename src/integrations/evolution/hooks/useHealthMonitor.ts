import { useEffect, useState } from 'react';
import { healthManager } from '../services/legacy/HealthManager';
import { loggingService } from '../services/legacy/LoggingService';
import { useToast } from "@/core/ui/hooks/useToast";

/**
 * 🏥 Hook para monitoramento de saúde da instância WhatsApp
 * 
 * FUNCIONALIDADES:
 * - Inicia/para monitoramento automático
 * - Mostra status atual da saúde
 * - Exibe alertas para problemas críticos
 * - Permite execução manual de health check
 */
export const useHealthMonitor = () => {
  const { toast } = useToast();
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastCheck, setLastCheck] = useState<string | null>(null);
  const [healthStatus, setHealthStatus] = useState<'healthy' | 'warning' | 'critical' | 'unknown'>('unknown');

  // Iniciar monitoramento automático quando o hook é montado
  useEffect(() => {
    startMonitoring();
    
    // Cleanup: parar monitoramento quando componente é desmontado
    return () => {
      stopMonitoring();
    };
  }, []);

  /**
   * 🚀 Iniciar monitoramento
   */
  const startMonitoring = () => {
    try {
      healthManager.start();
      setIsMonitoring(true);
      setLastCheck(new Date().toISOString());
      
      loggingService.logActivity({
        type: 'info',
        message: '🚀 Monitoramento de saúde iniciado via useHealthMonitor'
      });
      
      console.log('✅ Health monitor iniciado');
    } catch (error) {
      console.error('❌ Erro ao iniciar health monitor:', error);
      toast({
        title: "Erro",
        description: "Não foi possível iniciar o monitoramento de saúde",
        variant: "destructive",
      });
    }
  };

  /**
   * ⏹️ Parar monitoramento
   */
  const stopMonitoring = () => {
    try {
      healthManager.stop();
      setIsMonitoring(false);
      
      console.log('⏹️ Health monitor parado');
    } catch (error) {
      console.error('❌ Erro ao parar health monitor:', error);
    }
  };

  /**
   * 🩺 Executar health check manual
   */
  const runManualCheck = async () => {
    try {
      console.log('🩺 Executando health check manual...');
      
      // Fazer health check do sistema de logging
      const loggingHealth = await loggingService.healthCheck();
      
      // Atualizar status
      setHealthStatus(loggingHealth.status);
      setLastCheck(new Date().toISOString());
      
      // Mostrar resultado no toast
      const message = loggingHealth.status === 'healthy' 
        ? 'Sistema funcionando corretamente' 
        : loggingHealth.details;
        
      toast({
        title: "Health Check Concluído",
        description: message,
        variant: loggingHealth.status === 'critical' ? "destructive" : "default",
      });
      
      return loggingHealth;
      
    } catch (error) {
      console.error('❌ Erro no health check manual:', error);
      
      setHealthStatus('critical');
      toast({
        title: "Erro no Health Check",
        description: "Não foi possível executar verificação de saúde",
        variant: "destructive",
      });
      
      throw error;
    }
  };

  /**
   * 🔄 Reiniciar monitoramento
   */
  const restartMonitoring = () => {
    stopMonitoring();
    setTimeout(() => {
      startMonitoring();
    }, 1000);
  };

  /**
   * 📊 Obter status detalhado
   */
  const getDetailedStatus = () => {
    const managerStatus = healthManager.getStatus();
    
    return {
      isMonitoring: managerStatus.isRunning,
      lastCheck: lastCheck || managerStatus.lastCheck,
      healthStatus,
      uptime: isMonitoring ? Date.now() - new Date(lastCheck || Date.now()).getTime() : 0
    };
  };

  return {
    // Estado
    isMonitoring,
    lastCheck,
    healthStatus,
    
    // Ações
    startMonitoring,
    stopMonitoring,
    restartMonitoring,
    runManualCheck,
    
    // Utilitários
    getDetailedStatus
  };
};