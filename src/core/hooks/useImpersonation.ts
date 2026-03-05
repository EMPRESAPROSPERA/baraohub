/**
 * useImpersonation - Impersonation Control
 *
 * Responsabilidade única:
 * - Gerenciar estados de impersonação (role e userId)
 * - Fornecer função setImpersonation para controlar modo de simulação
 * - Validar se usuário pode impersonar (apenas superadmin)
 */

import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface UseImpersonationProps {
  isRealSuperAdmin: boolean;
}

interface UseImpersonationReturn {
  impersonatedRole: string | null;
  impersonatedUserId: string | null;
  setImpersonation: (type: 'role' | 'user' | 'clear', value?: string) => void;
}

/**
 * Hook para gerenciar impersonação (simulação de roles ou usuários)
 * Apenas superadmin pode impersonar
 */
export const useImpersonation = ({
  isRealSuperAdmin
}: UseImpersonationProps): UseImpersonationReturn => {
  const queryClient = useQueryClient();

  // 🎭 Impersonation states (persisted in localStorage)
  const [impersonatedRole, setImpersonatedRole] = useState<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem('impersonatedRole') : null
  );

  const [impersonatedUserId, setImpersonatedUserId] = useState<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem('impersonatedUserId') : null
  );

  /**
   * Controla impersonação
   * @param type - 'role' para simular role, 'user' para simular usuário, 'clear' para limpar
   * @param value - Valor do role ou userId a simular
   */
  const setImpersonation = useCallback(
    (type: 'role' | 'user' | 'clear', value?: string) => {
      // Only allow if is real superadmin
      if (!isRealSuperAdmin) return;

      if (type === 'clear') {
        localStorage.removeItem('impersonatedRole');
        localStorage.removeItem('impersonatedUserId');
        setImpersonatedRole(null);
        setImpersonatedUserId(null);
        queryClient.invalidateQueries({ queryKey: ['context-profile'] });
        return;
      }

      if (type === 'role' && value) {
        localStorage.setItem('impersonatedRole', value);
        localStorage.removeItem('impersonatedUserId');
        setImpersonatedRole(value);
        setImpersonatedUserId(null);
      }

      if (type === 'user' && value) {
        localStorage.setItem('impersonatedUserId', value);
        localStorage.removeItem('impersonatedRole');
        setImpersonatedUserId(value);
        setImpersonatedRole(null);
      }

      // Force refresh
      queryClient.invalidateQueries({ queryKey: ['context-profile'] });
      // Reload to ensure clean slate for hooks
      setTimeout(() => window.location.reload(), 100);
    },
    [isRealSuperAdmin, queryClient]
  );

  return {
    impersonatedRole,
    impersonatedUserId,
    setImpersonation
  };
};
