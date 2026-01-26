import React, { lazy, Suspense } from 'react';
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { Skeleton } from "@/core/ui/library/skeleton";

// Lazy load niche-specific commercial layouts
const MadereiraComercial = lazy(() => import("@/modules/comercial/crm/nicho/madereira/comercial/pages/Comercial.tsx"));
const GeneralComercial = lazy(() => import("@/modules/comercial/crm/nicho/madereira/comercial/pages/ComercialAlt.tsx")); // Temporariamente usando Alt como "General"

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
 */
export const CommercialModuleFacade: React.FC = () => {
  const { data: companyData, isLoading } = useCompanyScope();

  if (isLoading) {
    return <PageLoader />;
  }

  // Lógica de Roteamento por Nicho
  const businessType = companyData?.companyCode || 'GENERAL';

  console.log(`[CommercialFacade] 🚀 Roteando para nicho: ${businessType}`);

  return (
    <Suspense fallback={<PageLoader />}>
      {businessType === 'MADEIRAS' ? (
        <MadereiraComercial />
      ) : (
        <GeneralComercial />
      )}
    </Suspense>
  );
};

export default CommercialModuleFacade;
