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
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        debug.authState('Auth state changed:', { event, email: session?.user?.email });
        
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);

        // Handle specific auth events (evitar toast em refresh/initial)
        if (event === 'SIGNED_IN') {
          const justSignedIn = sessionStorage.getItem('justSignedIn') === '1';
          if (justSignedIn) {
            toast({
              title: "Login realizado com sucesso!",
              description: `Bem-vindo, ${session?.user?.email}`,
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

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      const mockUser = { id: 'c1401aa1-718c-4cd3-99ba-019fbc41caf3', email: 'adriano.medina.martinez@gmail.com' }; // Adriano
      setSession({ user: mockUser });
      setUser(mockUser);
      // setSession(session);
      // setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [toast]);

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
