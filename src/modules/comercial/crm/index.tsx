import React, { Suspense } from 'react';
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

// Lazy load implementations to avoid circular dependencies and improve performance
const LumberCRM = React.lazy(() => import('@/modules/comercial/crm/nicho/madereira').then(module => ({ default: module.CRMModule })));
const BrokerCRM = React.lazy(() => import('@/modules/comercial/crm/nicho/corretora').then(module => ({ default: module.CRMModule })));

/**
 * Facade Module for CRM
 */
export const CRMModule: React.FC = () => {
  const { businessType } = useBusinessType();
  const isBroker = businessType === BusinessType.BROKERAGE;

  return (
    <Suspense fallback={<div>Carregando CRM...</div>}>
      {isBroker ? <BrokerCRM /> : <LumberCRM />}
    </Suspense>
  );
};

// Re-export common types/hooks if any (initially empty)
// export * from '@/modules/comercial/crm/_base';
