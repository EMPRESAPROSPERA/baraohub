import React, { Suspense } from 'react';
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

// Lazy load
const LumberGestao = React.lazy(() => import('@/modules/gestao/gestao/gestao/nicho/madereira').then(module => ({ default: module.GestaoModule })));
const BrokerGestao = React.lazy(() => import('@/modules/gestao/gestao/gestao/nicho/corretora').then(module => ({ default: module.GestaoModule })));

const LumberGestaoInterna = React.lazy(() => import('@/modules/gestao/gestao/gestao/nicho/madereira').then(module => ({ default: module.GestaoInternaModule })));
const BrokerGestaoInterna = React.lazy(() => import('@/modules/gestao/gestao/gestao/nicho/corretora').then(module => ({ default: module.GestaoInternaModule })));

export const GestaoModule: React.FC = () => {
  const { businessType } = useBusinessType();
  const isBroker = businessType === BusinessType.BROKERAGE;
  return (
    <Suspense fallback={<div>Carregando Gestão...</div>}>
      {isBroker ? <BrokerGestao /> : <LumberGestao />}
    </Suspense>
  );
};

export const GestaoInternaModule: React.FC = () => {
  const { businessType } = useBusinessType();
  const isBroker = businessType === BusinessType.BROKERAGE;
  return (
    <Suspense fallback={<div>Carregando Gestão Interna...</div>}>
      {isBroker ? <BrokerGestaoInterna /> : <LumberGestaoInterna />}
    </Suspense>
  );
};
