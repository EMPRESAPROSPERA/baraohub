import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter as Router } from 'react-router-dom';
import { AuthProvider } from '@/core/systems/auth/context/AuthContext';
import { ThemeProvider } from '@/core/ui/context/ThemeProvider';
import { ActiveInstanceProvider } from '@/integrations/evolution';
import { ErrorBoundary } from '@/core/ui/components/ErrorBoundary';
import { Toaster } from '@/core/ui/library/toaster';
import { queryClient } from './queryClient';
import { router } from './router';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
          <AuthProvider>
            <ActiveInstanceProvider>
              <Router>
                {children}
                <Toaster />
              </Router>
            </ActiveInstanceProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
