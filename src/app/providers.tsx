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
                                          <AppShell />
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
                </>
              </AuthProvider>
            </>
          </QueryCacheProvider>
        </>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
