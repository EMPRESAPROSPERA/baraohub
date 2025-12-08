import React, { Suspense } from 'react';
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

const LumberIndicadores = React.lazy(() => import('@/modules/gestao/indicadores/nicho/madereira').then(module => ({ default: module.IndicadoresModule })));
const BrokerIndicadores = React.lazy(() => import('@/modules/gestao/indicadores/nicho/corretora').then(module => ({ default: module.IndicadoresModule })));

export const IndicadoresModule: React.FC = () => {
  const { businessType } = useBusinessType();
  const isBroker = businessType === BusinessType.BROKERAGE;

  return (
    <Suspense fallback={<div>Carregando Indicadores...</div>}>
      {isBroker ? <BrokerIndicadores /> : <LumberIndicadores />}
    </Suspense>
  );
};
