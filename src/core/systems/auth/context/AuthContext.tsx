// @ts-nocheck

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/core/lib/supabase';
import { useToast } from '@/core/ui/hooks/useToast';
import { debug } from '@/core/modules/debug-control';
import { notifyCompanyChange } from '@/core/utils/companySync';
import {
  isTransientAuthError,
  withTimeout,
  withTransientRetry,
} from '@/core/systems/auth/utils/authRequest';
import { getLoginErrorMessage, signInWithDeadline } from '@/core/systems/auth/utils/loginFeedback';
import { requiresPasswordChange } from '@/core/systems/auth/utils/authPasswordPolicy';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  companyReady: boolean;
  isAuthorized: boolean;
  mustChangePassword: boolean;
  profile: any | null;
  accessibleCompanies: any[];
  currentCompany: any | null;
  signIn: (email: string, password: string) => Promise<{ error: unknown }>;
  signUp: (email: string, password: string, userData?: { first_name?: string; last_name?: string }) => Promise<{ error: unknown }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export { AuthContext };

const AUTH_TIMEOUT = 18000;
const STEP_TIMEOUT = 5000;

async function withRpcRetry<T>(operation: () => PromiseLike<T>, label: string): Promise<T> {
  return withTransientRetry(
    async (attempt) => {
      const result = await withTimeout(operation(), STEP_TIMEOUT, `${label} tentativa ${attempt}`);
      const rpcError = (result as { error?: unknown } | null)?.error;
      if (rpcError && isTransientAuthError(rpcError)) throw rpcError;
      return result;
    },
    {
      attempts: 2,
      delayMs: 250,
      onRetry: (error, nextAttempt) => {
        console.warn(`[AUTH] Falha transitória em ${label}; repetindo (tentativa ${nextAttempt}/2)`, error);
      },
    },
  );
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  console.log('[AUTH] AuthProvider initializing');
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
  const loadingRef = React.useRef(loading);
  const [companyReady, setCompanyReady] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [accessibleCompanies, setAccessibleCompanies] = useState<any[]>([]);
  const [currentCompany, setCurrentCompany] = useState<any | null>(null);
  const { toast } = useToast();

  React.useEffect(() => { loadingRef.current = loading; }, [loading]);

  const validateAccess = async (
    userId: string,
    isBackground = false,
    authUser?: User | null,
  ) => {
    console.log(`[AUTH] [1/3] Validating profile for ${userId} (${isBackground ? 'background' : 'foreground'})`);
    try {
      // 1. Fetch Profile via RPC security-definer (substitui vw_core_profiles que estava travando)
      const t1 = performance.now();
      let profileData: { status: string; role: string; must_change_password?: boolean } | null = null;
      let profileError: any = null;
      try {
        const res = await withRpcRetry(
          () => supabase.rpc('get_my_profile_status'),
          '[1/3] get_my_profile_status'
        );
        profileError = res.error;
        const rows = res.data as any[] | null;
        profileData = rows && rows.length > 0 ? rows[0] : null;
      } catch (timeoutErr) {
        profileError = timeoutErr;
      }
      console.log(`[AUTH] [1/3] done in ${Math.round(performance.now() - t1)}ms`, { hasData: !!profileData, error: profileError?.message });

      if (profileError || !profileData) {
        console.error('[AUTH] Profile fetch failed:', profileError);
        if (!isBackground) {
          setProfile(null);
          setMustChangePassword(false);
          setIsAuthorized(false);
          setLoading(false);
        }
        return false;
      }

      setProfile(profileData);
      setMustChangePassword(profileData.must_change_password === true);
      const authorized = profileData.role === 'superadmin' || profileData.status === 'approved';
      setIsAuthorized(authorized);
      localStorage.setItem('auth_profile_cache', JSON.stringify(profileData));
      localStorage.setItem('auth_is_authorized_cache', String(authorized));

      if (!authorized) {
        console.warn('[AUTH] User not approved or not superadmin');
        setLoading(false);
        return false;
      }

      // Verifica se o usuário precisa trocar a senha temporária definida pelo admin
      // ou pelo fluxo legado de recuperação por e-mail.
      // Se sim, força redirecionamento para /reset-password e não libera o app.
      let mustChangePassword = requiresPasswordChange(authUser?.user_metadata, false);
      try {
        const mustChangeRes = await withTimeout(
          supabase.rpc('get_my_must_change_password'),
          STEP_TIMEOUT,
          '[1.5/3] get_my_must_change_password'
        );
        if (mustChangeRes.error) {
          console.warn(
            '[AUTH] must_change_password RPC failed; using auth metadata fallback:',
            mustChangeRes.error,
          );
        } else {
          mustChangePassword = requiresPasswordChange(
            authUser?.user_metadata,
            mustChangeRes.data,
          );
        }
      } catch (mcpErr) {
        console.warn('[AUTH] must_change_password check failed (continuing):', mcpErr);
      }
      if (mustChangePassword) {
        console.warn('[AUTH] must_change_password=true, redirecting to /reset-password');
        setLoading(false);
        if (typeof window !== 'undefined' && window.location.pathname !== '/reset-password') {
          window.location.replace('/reset-password?forced=1');
        }
        return 'password_change_required';
      }


      // 2. Fetch Companies
      console.log('[AUTH] [2/3] Fetching accessible companies');
      const t2 = performance.now();
      let companies: any[] | null = null;
      let companiesError: any = null;
      try {
        const res = await withRpcRetry(
          () => supabase.rpc('get_user_accessible_companies'),
          '[2/3] get_user_accessible_companies'
        );
        companies = res.data as any[] | null;
        companiesError = res.error;
      } catch (timeoutErr) {
        companiesError = timeoutErr;
      }
      console.log(`[AUTH] [2/3] done in ${Math.round(performance.now() - t2)}ms`, { count: companies?.length ?? 0, error: companiesError?.message });

      if (companiesError) {
        console.error('[AUTH] RPC get_user_accessible_companies failed:', companiesError);
        if (!isBackground) setLoading(false);
        return false;
      }

      const formattedCompanies = (companies || []).map((c: any) => ({
        company_id: c.id,
        is_default: c.is_default,
        core_companies: {
          id: c.id,
          trade_name: c.trade_name,
          code: c.code
        }
      }));

      setAccessibleCompanies(formattedCompanies);

      // 3. Resolve Company
      console.log('[AUTH] [3/3] Resolving company context');
      const selectedCompanyCode = localStorage.getItem('selected_company');
      const currentCompanyId = localStorage.getItem('currentCompanyId');
      
      let resolved = null;

      if (selectedCompanyCode) {
        // Prefer context set by Auth.tsx (URL based)
        resolved = formattedCompanies.find(c => c.core_companies?.code === selectedCompanyCode);
        if (!resolved && selectedCompanyCode === 'MOVEIS') {
          toast({
            title: "Acesso negado",
            description: "Seu usuário não tem permissão para acessar o Barão dos Móveis.",
            variant: "destructive",
          });
          // Do not sign out automatically, just stop loading and stay on auth
          setLoading(false);
          return false;
        }
      }

      if (!resolved && currentCompanyId) {
        // Fallback to last used company
        resolved = formattedCompanies.find(c => c.company_id === currentCompanyId);
      }

      if (!resolved) {
        // Final fallback to default or first
        resolved = formattedCompanies.find(c => c.is_default) || formattedCompanies[0];
      }

      if (!resolved) {
        console.error('[AUTH] No accessible company could be resolved for the authenticated user');
        setCurrentCompany(null);
        setCompanyReady(false);
        localStorage.removeItem('currentCompanyId');
        localStorage.removeItem('currentCompanyCode');
        document.documentElement.removeAttribute('data-company');
        if (!isBackground) setLoading(false);
        return false;
      }

      console.log('[AUTH] Context resolved to:', resolved.core_companies?.trade_name);
      setCurrentCompany(resolved);
      localStorage.setItem('currentCompanyId', resolved.company_id);
      if (resolved.core_companies?.code) {
        localStorage.setItem('currentCompanyCode', resolved.core_companies.code);
        document.documentElement.setAttribute('data-company', resolved.core_companies.code);
      }
      notifyCompanyChange(resolved.company_id, resolved.core_companies?.code);
      setCompanyReady(true);

      setLoading(false);
      return true;
    } catch (err) {
      console.error('[AUTH] Validation logic error:', err);
      if (!isBackground) setLoading(false);
      return false;
    }
  };

  const isAuthorizedRef = React.useRef(isAuthorized);
  React.useEffect(() => { isAuthorizedRef.current = isAuthorized; }, [isAuthorized]);

  const lastCheckedUserRef = React.useRef('');

  useEffect(() => {
    let mounted = true;
    const lastCheckedUser = lastCheckedUserRef;

    const safetyTimeout = setTimeout(() => {
      if (mounted && loadingRef.current) {
        console.warn(`[AUTH] Safety timeout reached (${AUTH_TIMEOUT}ms), forcing loading=false`);
        setLoading(false);
      }
    }, AUTH_TIMEOUT);

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, currentSession) => {
        if (!mounted) return;

        console.log(`[AUTH] Auth Event: ${event}`, { email: currentSession?.user?.email });

        const currentUser = currentSession?.user ?? null;
        setSession(currentSession);
        setUser(currentUser);

        // Defer toda chamada Supabase para o próximo tick (padrão oficial v2).
        // Evita race do JWT não anexado ainda quando o callback dispara.
        setTimeout(() => {
          if (!mounted) return;

          if (currentUser) {
            if (lastCheckedUser.current !== currentUser.id || !isAuthorizedRef.current) {
              lastCheckedUser.current = currentUser.id;

              const cachedProfile = localStorage.getItem('auth_profile_cache');
              const selectedCompanyCode = localStorage.getItem('selected_company');
              const currentCompanyCode = localStorage.getItem('currentCompanyCode');

              // Se a empresa intencionada (selected_company) diverge da última resolvida,
              // invalidar cache de autorização e forçar revalidação foreground.
              const companyDiverges = !!selectedCompanyCode && !!currentCompanyCode && selectedCompanyCode !== currentCompanyCode;
              if (companyDiverges) {
                console.warn('[AUTH] selected_company diverge de currentCompanyCode, invalidando cache');
                localStorage.removeItem('auth_is_authorized_cache');
              }

              if (cachedProfile && !companyDiverges && event !== 'SIGNED_IN' && event !== 'USER_UPDATED') {
                console.log('[AUTH] Using cached profile (loading stays true until companyReady)');
                validateAccess(currentUser.id, false, currentUser);
              } else {
                console.log('[AUTH] Fresh login or no cache, full validation start');
                validateAccess(currentUser.id, false, currentUser);
              }
            } else {
              setLoading(false);
            }
          } else {
            lastCheckedUser.current = '';
            setProfile(null);
            setMustChangePassword(false);
            setIsAuthorized(false);
            setAccessibleCompanies([]);
            setCurrentCompany(null);
            setCompanyReady(false);
            localStorage.removeItem('auth_profile_cache');
            localStorage.removeItem('auth_is_authorized_cache');
            setLoading(false);
          }

          if (event === 'SIGNED_IN') {
            const justSignedIn = sessionStorage.getItem('justSignedIn') === '1';
            if (justSignedIn) {
              sessionStorage.removeItem('justSignedIn');
            }
          }
        }, 0);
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
    sessionStorage.setItem('justSignedIn', '1');
    let result;

    try {
      result = await signInWithDeadline(
        () => supabase.auth.signInWithPassword({ email, password }),
      );
    } catch (error) {
      const friendly = getLoginErrorMessage(error);
      console.error('[AUTH] signIn request failed:', error);
      sessionStorage.removeItem('justSignedIn');
      toast({
        title: 'Erro no login',
        description: friendly,
        variant: 'destructive',
        duration: 8000,
      });
      setLoading(false);
      return { error };
    }

    if (result.error) {
      const friendly = getLoginErrorMessage(result.error);
      sessionStorage.removeItem('justSignedIn');
      toast({
        title: "Erro no login",
        description: friendly,
        variant: "destructive",
        duration: 8000,
      });
      setLoading(false);
      return result;
    }

    // Validação foreground direta: JWT já está anexado ao cliente via result.data.session.
    // Independe do timing do callback onAuthStateChange e de re-mounts do StrictMode.
    const signedInUser = result.data?.session?.user ?? result.data?.user ?? null;
    if (signedInUser) {
      lastCheckedUserRef.current = signedInUser.id;
      try {
        const accessResult = await validateAccess(signedInUser.id, false, signedInUser);
        if (accessResult === 'password_change_required') {
          return result;
        }
        if (!accessResult) {
          const accessError = new Error('Usuário autenticado, mas sem acesso aprovado para a empresa selecionada.');
          toast({
            title: "Acesso não liberado",
            description: accessError.message,
            variant: "destructive",
          });
          await supabase.auth.signOut();
          setUser(null);
          setSession(null);
          setCompanyReady(false);
          setLoading(false);
          return { ...result, error: accessError };
        }
      } catch (e) {
        console.error('[AUTH] signIn validateAccess error:', e);
        setLoading(false);
        return { ...result, error: e };
      }
    }
    return result;
  };

  const signUp = async (email: string, password: string, userData?: { first_name?: string; last_name?: string }) => {
    setLoading(true);
    const result = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: userData || {}
      }
    });

    if (result.error) {
      toast({
        title: "Erro no registro",
        description: result.error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Conta criada!",
        description: "Verifique seu email para confirmar a conta.",
      });
    }

    setLoading(false);
    return result;
  };

  const signOut = async () => {
    setLoading(true);
    try {
      // Limpar contexto de empresa e caches de autorização ANTES de derrubar a sessão
      localStorage.removeItem('selected_company');
      localStorage.removeItem('currentCompanyId');
      localStorage.removeItem('currentCompanyCode');
      localStorage.removeItem('auth_profile_cache');
      localStorage.removeItem('auth_is_authorized_cache');
      document.documentElement.removeAttribute('data-company');
    } catch (e) {
      console.warn('[AUTH] signOut cleanup error:', e);
    }
    setCurrentCompany(null);
    setAccessibleCompanies([]);
    setCompanyReady(false);
    setMustChangePassword(false);
    await supabase.auth.signOut();
    setLoading(false);
  };

  const value = {
    user,
    session,
    profile,
    isAuthorized,
    loading,
    companyReady,
    mustChangePassword,
    accessibleCompanies,
    currentCompany,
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
