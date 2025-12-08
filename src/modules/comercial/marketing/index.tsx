import React, { Suspense } from 'react';
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

// Lazy load implementations
const LumberMarketing = React.lazy(() => import('@/modules/comercial/marketing/nicho/madereira').then(module => ({ default: module.MarketingModule })));
const BrokerMarketing = React.lazy(() => import('@/modules/comercial/marketing/nicho/corretora').then(module => ({ default: module.MarketingModule })));

/**
 * Facade Module for Marketing
 */
export const MarketingModule: React.FC = () => {
  const { businessType } = useBusinessType();
  const isBroker = businessType === BusinessType.BROKERAGE;

  return (
    <Suspense fallback={<div>Carregando Marketing...</div>}>
      {isBroker ? <BrokerMarketing /> : <LumberMarketing />}
    </Suspense>
  );
};
