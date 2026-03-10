import React from 'react';
import { ContasModule as LumberConta } from '@/modules/financeiro/contas/nicho/madereira';
import { FinancialModule as BrokerConta } from '@/modules/financeiro/contas/nicho/corretora';
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

/**
 * Facade Module for Financeiro/Contas (Financial - Accounts)
 * 
 * Selects the appropriate implementation (Lumber or Broker) based on the 
 * current company's niche/configuration.
 */
export const FinancialModule: React.FC = () => {
  const { businessType } = useBusinessType();

  // Detecção de Nicho via Configuração do Sistema
  const isBroker = businessType === BusinessType.BROKERAGE;
  
  // Log para debug
  React.useEffect(() => {
    console.log('[ContasModuleFactory] Configuration Context:', {
      businessType,
      selectedModule: isBroker ? 'Broker (Comissões)' : 'Lumber (Padrão)'
    });
  }, [businessType, isBroker]);

  if (isBroker) {
    return <BrokerConta />;
  }

  return <LumberConta />;
};

// Re-export everything else for backward compatibility
export * from './comum';
export * from './nicho/madereira';
export * from './nicho/corretora';
