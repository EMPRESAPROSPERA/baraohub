
import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';
import { supabase } from '@/core/lib/supabase';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    let mounted = true;
    const timeout = setTimeout(() => {
      if (mounted && checkingProfile) {
        console.warn('Profile check taking longer than expected. Keeping user on page.');
        setCheckingProfile(false);
      }
    }, 15000); // 15s timeout

    const checkProfile = async () => {
      if (!user) {
        setCheckingProfile(false);
        setIsAuthorized(false);
        return;
      }

      try {
        // Verificar perfil do usuário
        const { data: profile, error } = await supabase
          .from('vw_core_profiles')
          .select('status, role')
          .eq('user_id', user.id)
          .single();

        if (error) {
          console.error('Profile fetch error:', error);
          throw error;
        }

        // Verificação simplificada
        if (!profile) {
          console.log('Profile not found');
          await supabase.auth.signOut();
          if (mounted) {
            setIsAuthorized(false);
            setCheckingProfile(false);
          }
          return;
        }
        
        // Superadmin sempre tem acesso, outros precisam estar aprovados
        if (profile.role !== 'superadmin' && profile.status !== 'approved') {
          console.log('User not approved yet:', profile.status);
          await supabase.auth.signOut();
          if (mounted) {
            setIsAuthorized(false);
            setCheckingProfile(false);
          }
          return;
        }

        if (mounted) {
          setIsAuthorized(true);
          setCheckingProfile(false);
        }
      } catch (err: unknown) {
        console.error('Profile check error:', err);
        const isNetworkIssue = (err && (err.message?.includes('Failed to fetch') || String(err).includes('ERR_NAME_NOT_RESOLVED')));
        if (isNetworkIssue) {
          console.warn('Network issue during profile check. Preserving current session and staying on page.');
          if (mounted) {
            setIsAuthorized(true);
            setCheckingProfile(false);
          }
        } else {
          await supabase.auth.signOut();
          if (mounted) {
            setIsAuthorized(false);
            setCheckingProfile(false);
          }
        }
      } finally {
        if (mounted) {
          clearTimeout(timeout);
        }
      }
    };

    if (!authLoading && user) {
      checkProfile();
    } else if (!authLoading && !user) {
      setCheckingProfile(false);
      setIsAuthorized(false);
    }

    return () => {
      mounted = false;
      clearTimeout(timeout);
    };
  }, [user, authLoading]);

  // Loading state
  if (authLoading || checkingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Verificando autenticação...</p>
        </div>
      </div>
    );
  }

  // Não autenticado ou não autorizado
  if (!user || !isAuthorized) {
    // Tentar preservar a empresa na URL de retorno
    const path = location.pathname.toLowerCase();
    let redirectPath = '/auth';
    
    if (path.includes('moveis')) redirectPath = '/auth/moveis';
    else if (path.includes('madeiras')) redirectPath = '/auth/madeiras';

    return <Navigate to={redirectPath} state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
