/**
 * useCompanyScope - Integration Tests
 *
 * Tests the composition of Cache + Sync + Impersonation hooks
 * Validates: full hook functionality, interaction between sub-hooks
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCompanyScope } from './useCompanyScope';
import { ReactNode } from 'react';

// Mock Supabase
vi.mock('@/core/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn()
    },
    from: vi.fn(),
    rpc: vi.fn()
  }
}));

// Mock utilities
vi.mock('@/core/utils/companySync', () => ({
  ensureCompanySync: vi.fn().mockResolvedValue(undefined),
  notifyCompanyChange: vi.fn(),
  syncUserCompany: vi.fn()
}));

import { supabase } from '@/core/lib/supabase';
import { ensureCompanySync, notifyCompanyChange } from '@/core/utils/companySync';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

describe('useCompanyScope - Integration Tests', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false }
      }
    });
    localStorage.clear();
    vi.clearAllMocks();
    document.documentElement.removeAttribute('data-company');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-company');
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );

  const mockSuperAdminUser = { user: { id: 'superadmin-1' } };
  const mockSuperAdminProfile = { data: { role: 'superadmin' }, error: null };
  const mockCompanies = {
    data: [
      { id: 'comp-1', trade_name: 'Barão dos Móveis', code: 'MOVEIS', is_default: true },
      { id: 'comp-2', trade_name: 'Barão das Madeiras', code: 'MADEIRAS', is_default: false }
    ],
    error: null
  };

  describe('Complete User Flow', () => {
    it('should manage complete user company selection flow', async () => {
      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockSuperAdminUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockSuperAdminProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(() => useCompanyScope(), { wrapper });

      // Wait for data to load
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Should have loaded data
      expect(result.current.data.userId).toBe('superadmin-1');
      expect(result.current.companies).toHaveLength(2);
      expect(result.current.isRealSuperAdmin).toBe(true);
    });

    it('should select default company on initial load', async () => {
      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockSuperAdminUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockSuperAdminProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(() => useCompanyScope(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Should select default company
      expect(result.current.data.companyId).toBe('comp-1');
      expect(result.current.data.companyCode).toBe('MOVEIS');
    });

    it('should sync company selection to localStorage and DOM', async () => {
      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockSuperAdminUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockSuperAdminProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      renderHook(() => useCompanyScope(), { wrapper });

      await waitFor(() => {
        expect(localStorage.getItem('currentCompanyId')).toBe('comp-1');
      });

      expect(localStorage.getItem('currentCompanyCode')).toBe('MOVEIS');
      expect(document.documentElement.getAttribute('data-company')).toBe('MOVEIS');
    });
  });

  describe('Company Switching', () => {
    it('should switch company and update all state', async () => {
      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockSuperAdminUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockSuperAdminProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(() => useCompanyScope(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Switch company
      act(() => {
        result.current.setCompanyId('comp-2');
      });

      // Should update all state
      expect(result.current.data.companyId).toBe('comp-2');
      expect(result.current.data.companyCode).toBe('MADEIRAS');
      expect(localStorage.getItem('currentCompanyId')).toBe('comp-2');
      expect(localStorage.getItem('currentCompanyCode')).toBe('MADEIRAS');
      expect(document.documentElement.getAttribute('data-company')).toBe('MADEIRAS');

      // Should notify change
      expect(notifyCompanyChange).toHaveBeenCalledWith('comp-2', 'MADEIRAS');
    });
  });

  describe('Impersonation Flow', () => {
    it('should allow superadmin to impersonate role', async () => {
      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockSuperAdminUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockSuperAdminProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(() => useCompanyScope(), { wrapper });

      await waitFor(() => {
        expect(result.current.isRealSuperAdmin).toBe(true);
      });

      // Impersonate vendor role
      act(() => {
        result.current.setImpersonation('role', 'vendor');
      });

      // Should be marked as impersonating
      expect(result.current.data.isImpersonating).toBe(true);

      // Role should be effective role
      expect(result.current.data.role).toBe('vendor');

      // Should NOT be admin when impersonating as vendor
      expect(result.current.isAdmin).toBe(false);
    });

    it('should NOT allow non-superadmin to impersonate', async () => {
      const mockRegularUser = { user: { id: 'user-1' } };
      const mockRegularProfile = { data: { role: 'vendor' }, error: null };

      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockRegularUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockRegularProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(() => useCompanyScope(), { wrapper });

      await waitFor(() => {
        expect(result.current.isRealSuperAdmin).toBe(false);
      });

      // Try to impersonate
      act(() => {
        result.current.setImpersonation('role', 'admin');
      });

      // Should NOT be impersonating
      expect(result.current.data.isImpersonating).toBe(false);
      expect(result.current.data.role).toBe('vendor'); // Original role
    });

    it('should clear impersonation when requested', async () => {
      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockSuperAdminUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockSuperAdminProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(() => useCompanyScope(), { wrapper });

      await waitFor(() => {
        expect(result.current.isRealSuperAdmin).toBe(true);
      });

      // Set impersonation
      act(() => {
        result.current.setImpersonation('role', 'manager');
      });

      expect(result.current.data.isImpersonating).toBe(true);

      // Clear impersonation
      act(() => {
        result.current.setImpersonation('clear');
      });

      // Should clear impersonation
      expect(localStorage.getItem('impersonatedRole')).toBeNull();
      expect(localStorage.getItem('impersonatedUserId')).toBeNull();
    });
  });

  describe('Public API Compatibility', () => {
    it('should maintain stable public API return value', async () => {
      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockSuperAdminUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockSuperAdminProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(() => useCompanyScope(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Check all public API properties exist
      expect(result.current).toHaveProperty('data');
      expect(result.current).toHaveProperty('isLoading');
      expect(result.current).toHaveProperty('isCompanyScopeReady');
      expect(result.current).toHaveProperty('isAdmin');
      expect(result.current).toHaveProperty('isRealAdmin');
      expect(result.current).toHaveProperty('isRealSuperAdmin');
      expect(result.current).toHaveProperty('companies');
      expect(result.current).toHaveProperty('setCompanyId');
      expect(result.current).toHaveProperty('setImpersonation');

      // Check data structure
      expect(result.current.data).toHaveProperty('userId');
      expect(result.current.data).toHaveProperty('companyId');
      expect(result.current.data).toHaveProperty('companyCode');
      expect(result.current.data).toHaveProperty('role');
      expect(result.current.data).toHaveProperty('status');
      expect(result.current.data).toHaveProperty('isImpersonating');
    });
  });

  describe('Loading and Ready States', () => {
    it('should indicate isCompanyScopeReady when data loaded and role available', async () => {
      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockSuperAdminUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockSuperAdminProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(() => useCompanyScope(), { wrapper });

      // Initially not ready
      expect(result.current.isCompanyScopeReady).toBe(false);

      // After loading
      await waitFor(() => {
        expect(result.current.isCompanyScopeReady).toBe(true);
      });
    });
  });
});
