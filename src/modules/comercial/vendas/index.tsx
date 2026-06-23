import React from 'react';
import { SalesModule as LumberSales } from '@/modules/comercial/vendas/nicho/madereira';
import { SalesModule as BrokerSales } from '@/modules/comercial/vendas/nicho/corretora';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";
import { isMadeirasCompany, isMoveisCompanyCode } from '@/core/constants/companies';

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
  const { data: companyScopeData, isLoading } = useCompanyScope();
  const companyCode = companyScopeData?.companyCode || '';
  const isCoreRetailNiche = React.useMemo(() => {
    return isMoveisCompanyCode(companyCode) || isMadeirasCompany(companyCode, companyScopeData?.companyId);
  }, [companyCode, companyScopeData?.companyId]);

  // 🎯 Detecção Robusta de Nicho
  // Prioriza o companyCode/companyId se disponível, sem depender do role do usuário.
  const isBroker = React.useMemo(() => {
    if (isCoreRetailNiche) {
      return false;
    }
    return businessType === BusinessType.BROKERAGE;
  }, [businessType, isCoreRetailNiche]);

  if (isLoading && !companyScopeData?.companyId) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isBroker) {
    return <BrokerSales />;
  }

  return <LumberSales />;
};
