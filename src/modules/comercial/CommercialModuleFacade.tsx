import React, { Suspense, lazy, useEffect } from 'react';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Skeleton } from "@/core/ui/library/skeleton";

// Lazy load unified commercial layout
const MadereiraComercial = lazy(() => import("@/modules/comercial/crm/nicho/madereira/pages/Comercial.tsx"));

const PageLoader = () => (
  <div className="min-h-screen bg-background p-6 space-y-4">
    <Skeleton className="h-12 w-64" />
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
    </div>
    <Skeleton className="h-96" />
  </div>
);

/**
 * CommercialModuleFacade
 *
 * Componente "Cérebro" que decide qual interface comercial carregar
 * baseado no contexto da empresa ativa (nicho).
 *
 * Estabilização anti-flash: só mostra PageLoader no boot inicial (sem companyId).
 * Refetches silenciosos posteriores não repintam o skeleton.
 */
export const CommercialModuleFacade: React.FC = () => {
  const { data: companyData, isLoading } = useCompanyScope();
  const businessType = companyData?.companyCode || 'GENERAL';

  useEffect(() => {
    if (companyData?.companyId) {
      console.log(`[CommercialFacade] 🚀 Roteando para nicho: ${businessType} usando Layout Unificado`);
    }
  }, [businessType, companyData?.companyId]);

  // Skeleton apenas no boot inicial (ainda sem companyId resolvido)
  if (isLoading && !companyData?.companyId) {
    return <PageLoader />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <MadereiraComercial />
    </Suspense>
  );
};

export default CommercialModuleFacade;
