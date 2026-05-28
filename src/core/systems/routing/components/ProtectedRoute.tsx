// @ts-nocheck
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, isAuthorized, loading, companyReady, currentCompany } = useAuth();
  const location = useLocation();

  // Aguardar contexto de empresa resolvido antes de qualquer decisão.
  // Sem isso, cache antigo liberava /home com empresa errada (race condition Cintia/MOVEIS).
  const companyResolved = companyReady || !!currentCompany;

  if (loading || (user && isAuthorized && !companyResolved)) {
    console.log('[ProtectedRoute] ⏳ Verificando autenticação/empresa...', {
      loading, companyResolved
    });
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAuthorized) {
    const path = location.pathname.toLowerCase();
    let redirectPath = '/auth';

    if (path.includes('moveis')) redirectPath = '/auth/moveis';
    else if (path.includes('madeiras')) redirectPath = '/auth/madeiras';

    return <Navigate to={redirectPath} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};