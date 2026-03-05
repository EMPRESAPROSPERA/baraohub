/**
 * useImpersonation - Unit Tests
 *
 * Tests the impersonation hook in isolation
 * Validates: state management, localStorage persistence, permission validation
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useImpersonation } from './useImpersonation';
import { ReactNode } from 'react';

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

describe('useImpersonation', () => {
  const queryClient = new QueryClient();

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('Initial State', () => {
    it('should initialize with null impersonation states', () => {
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: false }), { wrapper });

      expect(result.current.impersonatedRole).toBeNull();
      expect(result.current.impersonatedUserId).toBeNull();
    });

    it('should load impersonation states from localStorage', () => {
      localStorage.setItem('impersonatedRole', 'admin');
      localStorage.setItem('impersonatedUserId', '');

      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: false }), { wrapper });

      expect(result.current.impersonatedRole).toBe('admin');
    });
  });

  describe('setImpersonation - Permission Validation', () => {
    it('should NOT allow impersonation if not superadmin', () => {
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: false }), { wrapper });

      act(() => {
        result.current.setImpersonation('role', 'vendor');
      });

      expect(result.current.impersonatedRole).toBeNull();
      expect(localStorage.getItem('impersonatedRole')).toBeNull();
    });

    it('should allow impersonation if superadmin', () => {
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('role', 'vendor');
      });

      expect(result.current.impersonatedRole).toBe('vendor');
      expect(localStorage.getItem('impersonatedRole')).toBe('vendor');
    });
  });

  describe('setImpersonation - Role Mode', () => {
    it('should set impersonated role', () => {
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('role', 'manager');
      });

      expect(result.current.impersonatedRole).toBe('manager');
      expect(result.current.impersonatedUserId).toBeNull();
    });

    it('should persist impersonated role to localStorage', () => {
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('role', 'sales_rep');
      });

      expect(localStorage.getItem('impersonatedRole')).toBe('sales_rep');
    });

    it('should clear userId when setting role (mutual exclusive)', () => {
      localStorage.setItem('impersonatedUserId', 'user-123');

      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('role', 'director');
      });

      expect(result.current.impersonatedUserId).toBeNull();
      expect(localStorage.getItem('impersonatedUserId')).toBeNull();
    });
  });

  describe('setImpersonation - User Mode', () => {
    it('should set impersonated userId', () => {
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('user', 'user-456');
      });

      expect(result.current.impersonatedUserId).toBe('user-456');
      expect(result.current.impersonatedRole).toBeNull();
    });

    it('should persist impersonated userId to localStorage', () => {
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('user', 'user-789');
      });

      expect(localStorage.getItem('impersonatedUserId')).toBe('user-789');
    });

    it('should clear role when setting userId (mutual exclusive)', () => {
      localStorage.setItem('impersonatedRole', 'admin');

      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('user', 'user-999');
      });

      expect(result.current.impersonatedRole).toBeNull();
      expect(localStorage.getItem('impersonatedRole')).toBeNull();
    });
  });

  describe('setImpersonation - Clear Mode', () => {
    it('should clear both impersonation states', () => {
      localStorage.setItem('impersonatedRole', 'admin');
      localStorage.setItem('impersonatedUserId', 'user-123');

      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('clear');
      });

      expect(result.current.impersonatedRole).toBeNull();
      expect(result.current.impersonatedUserId).toBeNull();
      expect(localStorage.getItem('impersonatedRole')).toBeNull();
      expect(localStorage.getItem('impersonatedUserId')).toBeNull();
    });
  });

  describe('queryClient invalidation', () => {
    it('should invalidate context-profile queries on role change', () => {
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('role', 'admin');
      });

      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['context-profile'] });
    });

    it('should invalidate context-profile queries on user change', () => {
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('user', 'user-123');
      });

      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['context-profile'] });
    });

    it('should invalidate context-profile queries on clear', () => {
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
      const { result } = renderHook(() => useImpersonation({ isRealSuperAdmin: true }), { wrapper });

      act(() => {
        result.current.setImpersonation('clear');
      });

      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['context-profile'] });
    });
  });
});
