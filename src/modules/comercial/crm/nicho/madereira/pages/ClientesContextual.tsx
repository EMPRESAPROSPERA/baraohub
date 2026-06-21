import React from 'react';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '@/core/ui/library/skeleton';
import { useCompanyScope } from '@/core/hooks/useCompanyScope';
import { COMPANY_CODES } from '@/core/constants/companies';
import Comercial from './Comercial';
import ClientesMoveis from '@/modules/comercial/clientes/nicho/moveis/pages/ClientesMoveis';

const PageLoader = () => (
  <div className="min-h-screen bg-background p-6 space-y-4">
    <Skeleton className="h-12 w-64" />
    <Skeleton className="h-[32rem] w-full" />
  </div>
);

const ClientesContextual: React.FC = () => {
  const { data: companyData, isLoading } = useCompanyScope();
  const companyCode = companyData?.companyCode?.toUpperCase();

  if (isLoading && !companyData?.companyId) {
    return <PageLoader />;
  }

  if (companyCode === COMPANY_CODES.MOVEIS) {
    return <ClientesMoveis />;
  }

  if (companyCode === COMPANY_CODES.MADEIRAS) {
    return <Comercial />;
  }

  return <Navigate to="/comercial" replace />;
};

export default ClientesContextual;
