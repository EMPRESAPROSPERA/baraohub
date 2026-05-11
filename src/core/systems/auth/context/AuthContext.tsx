// @ts-nocheck
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useToast } from '@/core/ui/hooks/useToast';

const AuthContext = createContext<any>(undefined);

export { AuthContext };

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // MOCK LOGIN FOR AUDIT
    const mockUser = { 
      id: 'c1401aa1-718c-4cd3-99ba-019fbc41caf3', 
      email: 'adriano.medina.martinez@gmail.com',
      role: 'super_admin' // Forced in scope hook too
    };
    setSession({ user: mockUser });
    setUser(mockUser);
    setLoading(false);
  }, []);

  const signIn = async (email: string, password: string) => {
    return { error: null };
  };

  const signUp = async () => {
    return { error: null };
  };

  const signOut = async () => {
    setUser(null);
    setSession(null);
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
