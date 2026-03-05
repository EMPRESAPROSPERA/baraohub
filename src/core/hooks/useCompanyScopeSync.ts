/**
 * useCompanyScopeSync - Real-time Synchronization
 *
 * Responsabilidade única:
 * - Sincronizar estado com localStorage
 * - Atualizar DOM (theme attribute)
 * - Disparar eventos globais de mudança
 * - Listeners de mudanças externas
 */

import { useCallback, useEffect, useState } from 'react';
import { notifyCompanyChange } from '@/core/utils/companySync';

interface UseCompanyScopeSyncProps {
  effectiveCompanyId: string | null;
  effectiveCompanyCode: string | null;
  companiesList: Array<{ id: string; code?: string | null }>;
  onExternalCompanyChange?: (companyId: string) => void;
}

interface UseCompanyScopeSyncReturn {
  overrideCompanyCode: string | null;
  setOverrideCompanyCode: (code: string | null) => void;
}

/**
 * Hook para sincronizar estado com localStorage e DOM
 * Gerencia listeners de mudanças externas (cross-tab/cross-component)
 */
export const useCompanyScopeSync = ({
  effectiveCompanyId,
  effectiveCompanyCode,
  companiesList,
  onExternalCompanyChange
}: UseCompanyScopeSyncProps): UseCompanyScopeSyncReturn => {
  // Local state for override code (derived from localStorage)
  const [overrideCompanyCode, setOverrideCompanyCode] = useState<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem('currentCompanyCode') : null
  );

  // Aplicar tema IMEDIATAMENTE ao montar
  useEffect(() => {
    if (typeof window !== 'undefined' && overrideCompanyCode) {
      document.documentElement.setAttribute('data-company', overrideCompanyCode);
    }
  }, []);

  // Listener para mudanças externas (cross-component communication)
  useEffect(() => {
    const handleCompanyChange = (e: CustomEvent<{ companyId: string }>) => {
      console.log('[useCompanyScopeSync] 🔄 Received external company switch:', e.detail.companyId);
      const code = localStorage.getItem('currentCompanyCode');
      if (code) setOverrideCompanyCode(code);
      onExternalCompanyChange?.(e.detail.companyId);
    };

    window.addEventListener('companyChanged', handleCompanyChange as EventListener);

    return () => {
      window.removeEventListener('companyChanged', handleCompanyChange as EventListener);
    };
  }, [onExternalCompanyChange]);

  // Sincronizar estado com localStorage e DOM quando effectiveCompanyId muda
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (effectiveCompanyId) {
      // Only update if changed
      if (localStorage.getItem('currentCompanyId') !== effectiveCompanyId) {
        localStorage.setItem('currentCompanyId', effectiveCompanyId);

        const comp = companiesList.find(c => c.id === effectiveCompanyId);
        if (comp?.code) {
          localStorage.setItem('currentCompanyCode', comp.code);
          document.documentElement.setAttribute('data-company', comp.code);
          setOverrideCompanyCode(comp.code);
        }

        window.dispatchEvent(
          new CustomEvent('companyChanged', {
            detail: { companyId: effectiveCompanyId }
          })
        );
      }
    }
  }, [effectiveCompanyId, companiesList]);

  return {
    overrideCompanyCode,
    setOverrideCompanyCode
  };
};
