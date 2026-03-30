// Contexto de Instância Ativa do WhatsApp
// Este contexto gerencia a instância ativa de integração com o WhatsApp
// e garante que a mesma instância seja compartilhada entre os componentes da aplicação.

import React, {
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

import {
  type WhatsAppIntegration,
  useWhatsAppIntegration
} from '../hooks/useWhatsAppIntegration';
import { debug } from '@/core/modules/debug-control';

/**
 * Tipagem do contexto que será fornecido globalmente pela aplicação.
 */
interface ActiveInstanceContextType {
  activeInstance: WhatsAppIntegration | null;
  setActiveInstance: (instance: WhatsAppIntegration | null) => void;
  isLoading: boolean;
}

/**
 * Cria o contexto da instância ativa.
 * Inicia como `undefined` para garantir que o hook seja usado apenas dentro do provider.
 */
const ActiveInstanceContext = createContext<ActiveInstanceContextType | undefined>(undefined);

/**
 * Tipagem para o componente Provider, que envolve a aplicação ou parte dela.
 */
interface ActiveInstanceProviderProps {
  children: ReactNode;
}

/**
 * Componente Provider responsável por:
 * - Inicializar e manter o estado da instância ativa do WhatsApp
 * - Compartilhar o estado com toda a árvore de componentes via Context API
 * - Selecionar automaticamente uma instância conectada ao iniciar
 */
export const ActiveInstanceProvider: React.FC<ActiveInstanceProviderProps> = ({ children }) => {
  console.log('[BOOT 32] ActiveInstanceProvider start');
  const [activeInstance, setActiveInstanceState] = useState<WhatsAppIntegration | null>(null);
  const { integrations, isLoading } = useWhatsAppIntegration();

  /**
   * Efeito para inicializar automaticamente a instância ativa com a primeira instância conectada
   * Executado apenas uma vez quando as integrações são carregadas.
   */
  useEffect(() => {
    if (integrations && integrations.length > 0 && !activeInstance) {
      // Priorizar instâncias conectadas
      const connectedInstance = integrations.find(i => i.is_connected);
      const firstInstance = connectedInstance || integrations[0];
      
      setActiveInstanceState(firstInstance);
      debug.api('ActiveInstanceProvider: Instância ativa selecionada:', {
        instance_name: firstInstance.instance_name,
        is_connected: firstInstance.is_connected,
        total_integrations: integrations.length
      });
    } else if (!integrations || integrations.length === 0) {
      debug.api('ActiveInstanceProvider: Nenhuma integração disponível');
    }
  }, [integrations, activeInstance]);

  /**
   * Função para atualizar manualmente a instância ativa.
   * Também dispara um evento global para que outros componentes possam reagir.
   */
  const setActiveInstance = (instance: WhatsAppIntegration | null) => {
    setActiveInstanceState(instance);
    debug.api('🔄 Instância ativa alterada:', { 
      instanceName: instance?.instance_name || 'nenhuma',
      isConnected: instance?.is_connected || false
    });
    
    // Disparar evento customizado para componentes que precisam reagir
    window.dispatchEvent(new CustomEvent('active-instance-changed', {
      detail: instance
    }));
  };

  /**
   * Valor do contexto disponibilizado para os consumidores.
   */
  const value: ActiveInstanceContextType = {
    activeInstance,
    setActiveInstance,
    isLoading
  };

  return (
    <ActiveInstanceContext.Provider value={value}>
      {children}
    </ActiveInstanceContext.Provider>
  );
};

/**
 * Hook customizado para consumir o contexto de instância ativa.
 * Garante que o hook seja utilizado apenas dentro de um ActiveInstanceProvider.
 * @throws Error se usado fora do Provider
 */
export const useActiveInstance = (): ActiveInstanceContextType => {
  const context = useContext(ActiveInstanceContext);
  if (context === undefined) {
    throw new Error('useActiveInstance deve ser usado dentro de um ActiveInstanceProvider');
  }
  return context;
};

/**
 * Hook simplificado para obter apenas a instância ativa atual.
 * Útil em componentes que não precisam do contexto completo.
 */
export const useCurrentInstance = (): WhatsAppIntegration | null => {
  const { activeInstance } = useActiveInstance();
  return activeInstance;
};
