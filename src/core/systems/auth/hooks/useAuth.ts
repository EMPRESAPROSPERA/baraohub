// @ts-nocheck

import { useAuth as useAuthContext } from '../context/AuthContext';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

/**
 * Hook para usar autenticação
 * Retorna null se AuthProvider não estiver disponível (ao invés de lançar erro)
 */
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    // Retornar valores padrão ao invés de lançar erro
    console.warn('[useAuth] AuthProvider não disponível, retornando valores padrão');
    return {
      user: null,
      session: null,
      loading: true,
      companyReady: false,
      isAuthorized: false,
      mustChangePassword: false,
      profile: null,
      accessibleCompanies: [],
      currentCompany: null,
      signIn: async () => ({ error: new Error('AuthProvider não disponível') }),
      signUp: async () => ({ error: new Error('AuthProvider não disponível') }),
      signOut: async () => {},
    };
  }
  return context;
};

export default useAuth;
