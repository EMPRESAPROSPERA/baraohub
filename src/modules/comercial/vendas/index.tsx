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
  const { data: companyScopeData, isCompanyScopeReady } = useCompanyScope();

  if (!isCompanyScopeReady) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // 🎯 Detecção Robusta de Nicho
  // Prioriza o companyCode se disponível (MADEIRAS/MOVEIS), senão usa a feature flag
  const isBroker = React.useMemo(() => {
    const code = companyScopeData?.companyCode || '';
    if (code === 'MADEIRAS' || code === 'MOVEIS') {
      return false;
    }
    return businessType === BusinessType.BROKERAGE;
  }, [businessType, companyScopeData?.companyCode]);

  if (isBroker) {
    return <BrokerSales />;
  }

  return <LumberSales />;
};
