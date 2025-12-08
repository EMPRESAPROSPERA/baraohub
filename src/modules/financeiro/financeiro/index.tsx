import React from 'react';
import { FinancialModule as LumberFinancial } from '@/modules/financeiro/financeiro/financeiro/nicho/madereira';
import { FinancialModule as BrokerFinancial } from '@/modules/financeiro/financeiro/financeiro/nicho/corretora';
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

/**
 * Facade Module for Financeiro (Financial)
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
    console.log('[FinancialModuleFactory] Configuration Context:', {
      businessType,
      selectedModule: isBroker ? 'Broker (Comissões)' : 'Lumber (Padrão)'
    });
  }, [businessType, isBroker]);

  if (isBroker) {
    return <BrokerFinancial />;
  }

  return <LumberFinancial />;
};

// Re-export everything else from the original financeiro module for backward compatibility
export * from './pages';
export * from './components';
export * from './hooks';
export * from './types';
export * from './utils';
