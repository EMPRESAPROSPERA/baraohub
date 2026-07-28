// @ts-nocheck
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

const AccessDenied = () => (
  <div className="min-h-screen flex items-center justify-center bg-background p-6">
    <div className="max-w-md rounded-lg border border-border bg-card p-6 text-center shadow-sm">
      <h1 className="text-xl font-semibold text-foreground">Acesso negado</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Seu usuário não possui permissão para acessar esta área.
      </p>
    </div>
  </div>
);

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isAuthorized, loading, companyReady, currentCompany, profile, mustChangePassword } = useAuth();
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

  if (mustChangePassword && location.pathname !== '/reset-password') {
    return <Navigate to="/reset-password" replace state={{ forced: true, from: location }} />;
  }

  if (allowedRoles?.length) {
    const role = String(profile?.role || '').toLowerCase();
    const allowed = allowedRoles.map((item) => item.toLowerCase());

    if (!allowed.includes(role)) {
      console.warn('[ProtectedRoute] Acesso negado por role', {
        path: location.pathname,
        role,
        allowedRoles: allowed,
      });
      return <AccessDenied />;
    }
  }

  return <>{children}</>;
};
