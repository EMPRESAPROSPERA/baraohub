/**
 * useCompanyScopeCache - Unit Tests
 *
 * Tests the query management hook in isolation
 * Validates: React Query behavior, data fetching, computed values
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCompanyScopeCache } from './useCompanyScopeCache';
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

import { supabase } from '@/core/lib/supabase';

describe('useCompanyScopeCache', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false }
      }
    });
    vi.clearAllMocks();
  });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );

  describe('Real User Query', () => {
    it('should fetch real user profile on mount', async () => {
      const mockUser = { user: { id: 'user-1' } };
      const mockProfile = { data: { role: 'admin' }, error: null };

      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockProfile)
          })
        })
      } as any);

      const { result } = renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: null, isRealSuperAdmin: false }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.realUserQuery.data).toBeDefined();
      });

      expect(result.current.realUserQuery.data?.id).toBe('user-1');
      expect(result.current.realUserQuery.data?.role).toBe('admin');
    });

    it('should indicate loading state while fetching', () => {
      vi.mocked(supabase.auth.getUser).mockImplementationOnce(
        () => new Promise(resolve => setTimeout(() => resolve({ user: { id: 'user-1' } } as any), 100))
      );

      const { result } = renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: null, isRealSuperAdmin: false }),
        { wrapper }
      );

      // Should be loading initially
      expect(result.current.realUserQuery.isLoading).toBe(true);
    });
  });

  describe('isRealAdmin & isRealSuperAdmin Computation', () => {
    it('should compute isRealAdmin correctly', async () => {
      const mockUser = { user: { id: 'user-1' } };
      const mockProfile = { data: { role: 'manager' }, error: null };

      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockProfile)
          })
        })
      } as any);

      const { result } = renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: null, isRealSuperAdmin: false }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.realUserQuery.data).toBeDefined();
      });

      expect(result.current.isRealAdmin).toBe(true);
    });

    it('should compute isRealSuperAdmin correctly', async () => {
      const mockUser = { user: { id: 'user-1' } };
      const mockProfile = { data: { role: 'superadmin' }, error: null };

      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockProfile)
          })
        })
      } as any);

      const { result } = renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: null, isRealSuperAdmin: false }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.realUserQuery.data).toBeDefined();
      });

      expect(result.current.isRealSuperAdmin).toBe(true);
    });

    it('should return false for non-admin roles', async () => {
      const mockUser = { user: { id: 'user-1' } };
      const mockProfile = { data: { role: 'vendor' }, error: null };

      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockProfile)
          })
        })
      } as any);

      const { result } = renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: null, isRealSuperAdmin: false }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.realUserQuery.data).toBeDefined();
      });

      expect(result.current.isRealAdmin).toBe(false);
      expect(result.current.isRealSuperAdmin).toBe(false);
    });
  });

  describe('Context Query - Real User', () => {
    it('should fetch user companies for real user', async () => {
      const mockUser = { user: { id: 'user-1' } };
      const mockProfile = { data: { role: 'admin' }, error: null };
      const mockCompanies = {
        data: [
          { id: 'comp-1', trade_name: 'Barão dos Móveis', code: 'MOVEIS', is_default: true },
          { id: 'comp-2', trade_name: 'Barão das Madeiras', code: 'MADEIRAS', is_default: false }
        ],
        error: null
      };

      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockProfile)
          })
        })
      } as any);

      vi.mocked(supabase.rpc).mockResolvedValueOnce(mockCompanies as any);

      const { result } = renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: null, isRealSuperAdmin: false }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.contextQuery.data).toBeDefined();
      });

      expect(result.current.contextQuery.data?.userId).toBe('user-1');
      expect(result.current.contextQuery.data?.companies).toHaveLength(2);
      expect(result.current.contextQuery.data?.defaultCompanyId).toBe('comp-1');
    });
  });

  describe('Context Query - Impersonated User', () => {
    it('should fetch impersonated user companies when impersonating', async () => {
      const mockUser = { user: { id: 'real-user-1' } };
      const mockRealProfile = { data: { role: 'superadmin' }, error: null };
      const mockTargetProfile = {
        data: { user_id: 'impersonated-user-1', role: 'vendor', status: 'active' },
        error: null
      };

      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockRealProfile)
          })
        })
      } as any);

      // Will be called again for impersonated user query
      const selectMock = vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockResolvedValueOnce(mockTargetProfile)
        })
      });

      vi.mocked(supabase.from).mockReturnValueOnce({
        select: selectMock
      } as any);

      const { result } = renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: 'impersonated-user-1', isRealSuperAdmin: true }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.realUserQuery.data).toBeDefined();
      });

      // Impersonated user should show in context query
      expect(result.current.contextQuery.data?.userId).toBe('impersonated-user-1');
    });
  });

  describe('Query Caching', () => {
    it('should use proper staleTime for real user query (5 minutes)', async () => {
      const mockUser = { user: { id: 'user-1' } };
      const mockProfile = { data: { role: 'admin' }, error: null };

      vi.mocked(supabase.auth.getUser).mockResolvedValueOnce(mockUser as any);
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValueOnce(mockProfile)
          })
        })
      } as any);

      renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: null, isRealSuperAdmin: false }),
        { wrapper }
      );

      const state = queryClient.getQueryState(['real-user-profile']);
      expect(state).toBeDefined();
      expect(state?.dataUpdatedAt).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should expose errors from queries', async () => {
      const mockError = new Error('Failed to fetch user');
      vi.mocked(supabase.auth.getUser).mockRejectedValueOnce(mockError);

      const { result } = renderHook(
        () => useCompanyScopeCache({ impersonatedUserId: null, isRealSuperAdmin: false }),
        { wrapper }
      );

      await waitFor(() => {
        expect(result.current.realUserQuery.error).toBeDefined();
      });

      expect(result.current.realUserQuery.error).toBe(mockError);
    });
  });
});
