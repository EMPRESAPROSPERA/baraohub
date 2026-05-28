// @ts-nocheck

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/core/lib/supabase';
import { useToast } from '@/core/ui/hooks/useToast';
import { debug } from '@/core/modules/debug-control';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAuthorized: boolean;
  profile: any | null;
  signIn: (email: string, password: string) => Promise<{ error: unknown }>;
  signUp: (email: string, password: string, userData?: { first_name?: string; last_name?: string }) => Promise<{ error: unknown }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Exportar o contexto para uso em hooks customizados
export { AuthContext };

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  console.log('[BOOT 28] AuthProvider start');
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<any | null>(() => {
    try {
      const cached = localStorage.getItem('auth_profile_cache');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [isAuthorized, setIsAuthorized] = useState(() => {
    return localStorage.getItem('auth_is_authorized_cache') === 'true';
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const checkProfile = async (userId: string, isBackground = false) => {
    try {
      const { data, error } = await supabase
        .from('vw_core_profiles')
        .select('status, role')
        .eq('user_id', userId)
        .single();

      if (error || !data) {
        setProfile(null);
        setIsAuthorized(false);
        localStorage.removeItem('auth_profile_cache');
        localStorage.removeItem('auth_is_authorized_cache');
        return;
      }

      setProfile(data);
      const authorized = data.role === 'superadmin' || data.status === 'approved';
      setIsAuthorized(authorized);
      
      // Cache values for faster next load
      localStorage.setItem('auth_profile_cache', JSON.stringify(data));
      localStorage.setItem('auth_is_authorized_cache', String(authorized));
    } catch (err) {
      console.error('Error checking profile:', err);
      if (!isBackground) setIsAuthorized(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const lastCheckedUser = { current: '' };

    // 🛡️ Safety Timeout: Garante que o loading saia em no máximo 5s, 
    // mesmo que alguma requisição trave.
    const safetyTimeout = setTimeout(() => {
      if (mounted) {
        console.warn('[AUTH] Safety timeout atingido, liberando loading');
        setLoading(false);
      }
    }, 5000);

    // 🔄 Listener Único para Mudanças de Auth
    // O onAuthStateChange do Supabase dispara IMEDIATAMENTE com o estado atual.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        if (!mounted) return;

        debug.authState('Auth event:', { event, email: currentSession?.user?.email });
        
        const currentUser = currentSession?.user ?? null;
        setSession(currentSession);
        setUser(currentUser);
        
        if (currentUser) {
          // Só faz o check do banco se o usuário mudou ou se não temos profile
          if (lastCheckedUser.current !== currentUser.id) {
            lastCheckedUser.current = currentUser.id;
            
            // Check Profile (respeita cache interno se disponível)
            const cachedProfile = localStorage.getItem('auth_profile_cache');
            if (cachedProfile && event !== 'SIGNED_IN' && event !== 'USER_UPDATED') {
              // Se tem cache e não é um evento de login explícito, libera loading e valida em bg
              setLoading(false);
              await checkProfile(currentUser.id, true);
            } else {
              // Se não tem cache ou é login novo, espera a validação
              await checkProfile(currentUser.id);
              setLoading(false);
            }
          } else {
            // Mesmo usuário, apenas garante que loading esteja off
            setLoading(false);
          }
        } else {
          // Sem usuário
          lastCheckedUser.current = '';
          setProfile(null);
          setIsAuthorized(false);
          localStorage.removeItem('auth_profile_cache');
          localStorage.removeItem('auth_is_authorized_cache');
          setLoading(false);
        }

        // Toasts reativos a eventos explícitos
        if (event === 'SIGNED_IN') {
          const justSignedIn = sessionStorage.getItem('justSignedIn') === '1';
          if (justSignedIn) {
            toast({
              title: "Login realizado com sucesso!",
              description: `Bem-vindo, ${currentUser?.email}`,
            });
            sessionStorage.removeItem('justSignedIn');
          }
        } else if (event === 'SIGNED_OUT') {
          toast({
            title: "Logout realizado",
            description: "Você foi desconectado do sistema.",
          });
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    // Marcar que o sign-in foi iniciado pelo usuário para liberar o toast
    sessionStorage.setItem('justSignedIn', '1');
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      toast({
        title: "Erro no login",
        description: error.message,
        variant: "destructive",
      });
    }

    setLoading(false);
    return { error };
  };

  const signUp = async (email: string, password: string, userData?: { first_name?: string; last_name?: string }) => {
    setLoading(true);
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: userData || {}
      }
    });

    if (error) {
      toast({
        title: "Erro no registro",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Conta criada!",
        description: "Verifique seu email para confirmar a conta.",
      });
    }

    setLoading(false);
    return { error };
  };

  const signOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
  };

  const value = {
    user,
    session,
    profile,
    isAuthorized,
    loading,
    signIn,
    signUp,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
