import React from 'react';
import { SalesModule as LumberSales } from '@/modules/comercial/vendas/nicho/madereira';
import { SalesModule as BrokerSales } from '@/modules/comercial/vendas/nicho/corretora';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

// Tipos comuns
export * from '@/modules/comercial/vendas/_base/types';

/**
 * Facade Module for Vendas (Sales)
 * 
 * Selects the appropriate implementation (Lumber or Broker) based on the 
 * current company's niche/configuration.
 */
export const SalesModule: React.FC = () => {
  const { businessType } = useBusinessType();
  const { data: companyScopeData } = useCompanyScope();

  // Detecção de Nicho via Configuração do Sistema (Feature Flag / Local Storage)
  const isBroker = businessType === BusinessType.BROKERAGE;
  
  // Log para debug
  React.useEffect(() => {
    console.log('[ModuleFactory] Configuration Context:', {
      businessType,
      companyCode: companyScopeData?.companyCode,
      selectedModule: isBroker ? 'Broker (Seguros)' : 'Lumber (Madeiras)'
    });
  }, [businessType, companyScopeData, isBroker]);

  if (isBroker) {
    return <BrokerSales />;
  }

  return <LumberSales />;
};
