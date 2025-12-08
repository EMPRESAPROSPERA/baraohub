import React, { Suspense } from 'react';
import { useBusinessType } from "@/core/feature-flags/hooks/useBusinessType";
import { BusinessType } from "@/core/feature-flags/types";

const LumberPosVenda = React.lazy(() => import('@/modules/comercial/pos-venda/nicho/madereira').then(module => ({ default: module.PosVendaModule })));
const BrokerPosVenda = React.lazy(() => import('@/modules/comercial/pos-venda/nicho/corretora').then(module => ({ default: module.PosVendaModule })));

export const PosVendaModule: React.FC = () => {
  const { businessType } = useBusinessType();
  const isBroker = businessType === BusinessType.BROKERAGE;

  return (
    <Suspense fallback={<div>Carregando Pós-Venda...</div>}>
      {isBroker ? <BrokerPosVenda /> : <LumberPosVenda />}
    </Suspense>
  );
};
