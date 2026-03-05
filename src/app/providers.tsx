import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/core/systems/auth/context/AuthContext';
import { ThemeProvider } from '@/core/ui/context/ThemeProvider';
import { ActiveInstanceProvider } from '@/integrations/evolution';
import { ErrorBoundary } from '@/core/ui/components/ErrorBoundary';
import { QueryCacheProvider } from '@/core/contexts/QueryCacheContext';
import { SidebarPreferenceProvider } from '@/core/hooks/useSidebarPreference';
import { BackendHealthPreferenceProvider } from '@/core/hooks/useBackendHealthPreference';
import { ImpersonationPreferenceProvider } from '@/core/hooks/useImpersonationPreference';
import { ThemeEngine } from '@/core/systems/theme/ThemeEngine';
import { AppShell } from './AppShell';
import { queryClient } from './queryClient';

/**
 * AppProviders - Componente que envolve todos os providers da aplicação
 * Responsabilidades:
 * - Composição de todos os context providers
 * - Estrutura de routing (BrowserRouter)
 * - Wrapping da aplicação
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
                        <AppShell />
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
