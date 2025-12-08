import React, { Suspense } from 'react';
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

const LumberParceiros = React.lazy(() => import('@/modules/gestao/parceiros/nicho/madereira').then(module => ({ default: module.ParceirosModule })));
const BrokerParceiros = React.lazy(() => import('@/modules/gestao/parceiros/nicho/corretora').then(module => ({ default: module.ParceirosModule })));

export const ParceirosModule: React.FC = () => {
  const { businessType } = useBusinessType();
  const isBroker = businessType === BusinessType.BROKERAGE;

  return (
    <Suspense fallback={<div>Carregando Parceiros...</div>}>
      {isBroker ? <BrokerParceiros /> : <LumberParceiros />}
    </Suspense>
  );
};
