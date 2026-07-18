import { Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/core/systems/auth/context/AuthContext';
import { ThemeProvider } from '@/core/ui/context/ThemeProvider';
import { ActiveInstanceProvider } from '@/integrations/evolution/contexts/ActiveInstanceContext';
import { ErrorBoundary } from '@/core/ui/components/ErrorBoundary';
import { QueryCacheProvider } from '@/core/contexts/QueryCacheContext';
import { SidebarPreferenceProvider } from '@/core/hooks/useSidebarPreference';
import { BackendHealthPreferenceProvider } from '@/core/hooks/useBackendHealthPreference';
import { ImpersonationPreferenceProvider } from '@/core/hooks/useImpersonationPreference';
import { ThemeEngine } from '@/core/systems/theme/ThemeEngine';
import { Skeleton } from '@/core/ui/library/skeleton';
import { Toaster } from '@/core/ui/library/toaster';
import { Toaster as Sonner } from '@/core/ui/library/sonner';
import { Pages, ROUTES } from './routes';
import { queryClient } from './queryClient';
import { isPublicAuthPath } from './publicAuthRoutes';

import { AppShell } from './AppShell';

const PublicRouteLoader = () => (
  <div className="min-h-screen bg-background p-6 space-y-4">
    <Skeleton className="h-12 w-64" />
    <Skeleton className="h-[32rem] w-full max-w-md mx-auto" />
  </div>
);

const PublicAuthShell = () => (
  <Suspense fallback={<PublicRouteLoader />}>
    <Routes>
      <Route path={ROUTES.HOME} element={<Pages.Index />} />
      <Route path="/auth" element={<Pages.Auth />} />
      <Route path="/auth/moveis" element={<Pages.Auth />} />
      <Route path="/auth/madeiras" element={<Pages.Auth />} />
      <Route path="/login" element={<Pages.Auth />} />
      <Route path="/reset-password" element={<Pages.ResetPassword />} />
    </Routes>
  </Suspense>
);

/**
 * RouteAwareShell - escolhe reativamente entre o shell público de auth
 * e o AppShell completo, baseado na URL atual (com useLocation).
 * Isso evita o "tela branca" quando o usuário sai de /auth para /home
 * dentro do mesmo BrowserRouter.
 */
const RouteAwareShell = () => {
  const location = useLocation();
  const isPublicAuthRoute = isPublicAuthPath(location.pathname);

  if (isPublicAuthRoute) {
    return <PublicAuthShell />;
  }

  return (
    <Suspense fallback={<PublicRouteLoader />}>
      <AppShell />
    </Suspense>
  );
};

/**
 * AppProviders - Componente que envolve todos os providers da aplicação
 */
export function AppProviders() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <QueryCacheProvider>
          <AuthProvider>
            <ActiveInstanceProvider>
              <ThemeEngine />
              <SidebarPreferenceProvider>
                <BackendHealthPreferenceProvider>
                  <ImpersonationPreferenceProvider>
                    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
                      <BrowserRouter
                        future={{
                          v7_startTransition: true,
                          v7_relativeSplatPath: true,
                        }}
                      >
                        <Toaster />
                        <Sonner />
                        <RouteAwareShell />
                      </BrowserRouter>
                    </ThemeProvider>
                  </ImpersonationPreferenceProvider>
                </BackendHealthPreferenceProvider>
              </SidebarPreferenceProvider>
            </ActiveInstanceProvider>
          </AuthProvider>
        </QueryCacheProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
