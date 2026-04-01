import { lazy, Suspense } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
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
import { Pages, ROUTES } from './routes';
import { queryClient } from './queryClient';

const LazyAppShell = lazy(() => import('./AppShell').then((module) => ({ default: module.AppShell })));
const PUBLIC_AUTH_ROUTE_PATTERN = /^\/(auth(?:\/[^/]+)?|login|reset-password)\/?$/i;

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

const BootMark = ({ label }: { label: string }) => {
  console.log(label);
  return null;
};

/**
 * AppProviders - Componente que envolve todos os providers da aplicação
 * Responsabilidades:
 * - Composição de todos os context providers
 * - Estrutura de routing (BrowserRouter)
 * - Wrapping da aplicação
 */

export function AppProviders() {
  console.log('[BOOT 08] AppProviders start');

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
  const isPublicAuthRoute = PUBLIC_AUTH_ROUTE_PATTERN.test(currentPath);

  return (
    <ErrorBoundary>
      <BootMark label="[BOOT 09] providers.tsx before QueryClientProvider" />
      <QueryClientProvider client={queryClient}>
        <>
          <BootMark label="[BOOT 10] providers.tsx before QueryCacheProvider" />
          <QueryCacheProvider>
            <>
              <BootMark label="[BOOT 11] providers.tsx before AuthProvider" />
              <AuthProvider>
                <>
                  <BootMark label="[BOOT 12] providers.tsx before ActiveInstanceProvider" />
                  {isPublicAuthRoute ? (
                    <>
                      <BootMark label="[BOOT 13A] providers.tsx public auth route mode" />
                      <ThemeProvider
                        defaultTheme="system"
                        storageKey="vite-ui-theme"
                      >
                        <BrowserRouter
                          future={{
                            v7_startTransition: true,
                            v7_relativeSplatPath: true,
                          }}
                        >
                          <PublicAuthShell />
                        </BrowserRouter>
                      </ThemeProvider>
                    </>
                  ) : (
                    <ActiveInstanceProvider>
                      <>
                        <BootMark label="[BOOT 13] providers.tsx before ThemeEngine" />
                        <ThemeEngine />
                        <BootMark label="[BOOT 14] providers.tsx before SidebarPreferenceProvider" />
                        <SidebarPreferenceProvider>
                          <>
                            <BootMark label="[BOOT 15] providers.tsx before BackendHealthPreferenceProvider" />
                            <BackendHealthPreferenceProvider>
                              <>
                                <BootMark label="[BOOT 16] providers.tsx before ImpersonationPreferenceProvider" />
                                <ImpersonationPreferenceProvider>
                                  <>
                                    <BootMark label="[BOOT 17] providers.tsx before ThemeProvider" />
                                    <ThemeProvider
                                      defaultTheme="system"
                                      storageKey="vite-ui-theme"
                                    >
                                      <>
                                        <BootMark label="[BOOT 18] providers.tsx before BrowserRouter" />
                                        <BrowserRouter
                                          future={{
                                            v7_startTransition: true,
                                            v7_relativeSplatPath: true,
                                          }}
                                        >
                                          <>
                                            <BootMark label="[BOOT 19] providers.tsx before AppShell" />
                                            <Suspense fallback={<PublicRouteLoader />}>
                                              <LazyAppShell />
                                            </Suspense>
                                          </>
                                        </BrowserRouter>
                                      </>
                                    </ThemeProvider>
                                  </>
                                </ImpersonationPreferenceProvider>
                              </>
                            </BackendHealthPreferenceProvider>
                          </>
                        </SidebarPreferenceProvider>
                      </>
                    </ActiveInstanceProvider>
                  )}
                </>
              </AuthProvider>
            </>
          </QueryCacheProvider>
        </>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
