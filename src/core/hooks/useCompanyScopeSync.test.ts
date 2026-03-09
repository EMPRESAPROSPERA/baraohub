/**
 * useCompanyScopeSync - Unit Tests
 *
 * Tests the real-time synchronization hook in isolation
 * Validates: localStorage sync, DOM updates, event handling
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useCompanyScopeSync } from './useCompanyScopeSync';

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

describe('useCompanyScopeSync', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    // Clear DOM attribute
    document.documentElement.removeAttribute('data-company');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-company');
  });

  describe('Initial State', () => {
    it('should initialize overrideCompanyCode from localStorage', () => {
      localStorage.setItem('currentCompanyCode', 'MOVEIS');

      const { result } = renderHook(() =>
        useCompanyScopeSync({
          effectiveCompanyId: 'comp-1',
          effectiveCompanyCode: 'MOVEIS',
          companiesList: [{ id: 'comp-1', code: 'MOVEIS' }],
          onExternalCompanyChange: undefined
        })
      );

      expect(result.current.overrideCompanyCode).toBe('MOVEIS');
    });

    it('should initialize with null if localStorage empty', () => {
      const { result } = renderHook(() =>
        useCompanyScopeSync({
          effectiveCompanyId: 'comp-1',
          effectiveCompanyCode: 'MADEIRAS',
          companiesList: [{ id: 'comp-1', code: 'MADEIRAS' }],
          onExternalCompanyChange: undefined
        })
      );

      expect(result.current.overrideCompanyCode).toBeNull();
    });
  });

  describe('Theme Application', () => {
    it('should set data-company attribute on DOM on mount', () => {
      localStorage.setItem('currentCompanyCode', 'MOVEIS');

      renderHook(() =>
        useCompanyScopeSync({
          effectiveCompanyId: 'comp-1',
          effectiveCompanyCode: 'MOVEIS',
          companiesList: [{ id: 'comp-1', code: 'MOVEIS' }],
          onExternalCompanyChange: undefined
        })
      );

      expect(document.documentElement.getAttribute('data-company')).toBe('MOVEIS');
    });
  });

  describe('Synchronization on Company Change', () => {
    it('should sync localStorage when effectiveCompanyId changes', () => {
      const { rerender } = renderHook(
        ({ effectiveCompanyId, effectiveCompanyCode, companiesList }) =>
          useCompanyScopeSync({
            effectiveCompanyId,
            effectiveCompanyCode,
            companiesList,
            onExternalCompanyChange: undefined
          }),
        {
          initialProps: {
            effectiveCompanyId: 'comp-1',
            effectiveCompanyCode: 'MOVEIS',
            companiesList: [{ id: 'comp-1', code: 'MOVEIS' }]
          }
        }
      );

      // Simulate company change
      rerender({
        effectiveCompanyId: 'comp-2',
        effectiveCompanyCode: 'MADEIRAS',
        companiesList: [
          { id: 'comp-1', code: 'MOVEIS' },
          { id: 'comp-2', code: 'MADEIRAS' }
        ]
      });

      expect(localStorage.getItem('currentCompanyId')).toBe('comp-2');
      expect(localStorage.getItem('currentCompanyCode')).toBe('MADEIRAS');
    });

    it('should update DOM attribute when effectiveCompanyCode changes', () => {
      const { rerender } = renderHook(
        ({ effectiveCompanyId, effectiveCompanyCode, companiesList }) =>
          useCompanyScopeSync({
            effectiveCompanyId,
            effectiveCompanyCode,
            companiesList,
            onExternalCompanyChange: undefined
          }),
        {
          initialProps: {
            effectiveCompanyId: 'comp-1',
            effectiveCompanyCode: 'MOVEIS',
            companiesList: [{ id: 'comp-1', code: 'MOVEIS' }]
          }
        }
      );

      rerender({
        effectiveCompanyId: 'comp-2',
        effectiveCompanyCode: 'MADEIRAS',
        companiesList: [
          { id: 'comp-1', code: 'MOVEIS' },
          { id: 'comp-2', code: 'MADEIRAS' }
        ]
      });

      expect(document.documentElement.getAttribute('data-company')).toBe('MADEIRAS');
    });

    it('should only update localStorage if value changed', () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
      const initialProps = {
        effectiveCompanyId: 'comp-1',
        effectiveCompanyCode: 'MOVEIS',
        companiesList: [{ id: 'comp-1', code: 'MOVEIS' }]
      };

      const { rerender } = renderHook(
        ({ effectiveCompanyId, effectiveCompanyCode, companiesList }) =>
          useCompanyScopeSync({
            effectiveCompanyId,
            effectiveCompanyCode,
            companiesList,
            onExternalCompanyChange: undefined
          }),
        { initialProps }
      );

      // Set initial value
      act(() => {
        localStorage.setItem('currentCompanyId', 'comp-1');
      });
      setItemSpy.mockClear();

      // Re-render with same value
      rerender(initialProps);

      // Should NOT call setItem since value didn't change
      expect(setItemSpy).not.toHaveBeenCalledWith('currentCompanyId', 'comp-1');
    });
  });

  describe('Global Event Dispatch', () => {
    it('should dispatch companyChanged event when company changes', () => {
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent');

      const { rerender } = renderHook(
        ({ effectiveCompanyId, effectiveCompanyCode, companiesList }) =>
          useCompanyScopeSync({
            effectiveCompanyId,
            effectiveCompanyCode,
            companiesList,
            onExternalCompanyChange: undefined
          }),
        {
          initialProps: {
            effectiveCompanyId: 'comp-1',
            effectiveCompanyCode: 'MOVEIS',
            companiesList: [{ id: 'comp-1', code: 'MOVEIS' }]
          }
        }
      );

      // Ensure initial localStorage is set
      localStorage.setItem('currentCompanyId', null);

      rerender({
        effectiveCompanyId: 'comp-2',
        effectiveCompanyCode: 'MADEIRAS',
        companiesList: [
          { id: 'comp-1', code: 'MOVEIS' },
          { id: 'comp-2', code: 'MADEIRAS' }
        ]
      });

      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'CustomEvent'
        })
      );
    });
  });

  describe('External Company Change Listener', () => {
    it('should listen for companyChanged events', () => {
      const onExternalChange = vi.fn();

      renderHook(() =>
        useCompanyScopeSync({
          effectiveCompanyId: 'comp-1',
          effectiveCompanyCode: 'MOVEIS',
          companiesList: [{ id: 'comp-1', code: 'MOVEIS' }],
          onExternalCompanyChange: onExternalChange
        })
      );

      // Simulate external company change event
      const event = new CustomEvent('companyChanged', {
        detail: { companyId: 'comp-2' }
      });

      act(() => {
        window.dispatchEvent(event);
      });

      expect(onExternalChange).toHaveBeenCalledWith('comp-2');
    });

    it('should update overrideCompanyCode when external event received', () => {
      localStorage.setItem('currentCompanyCode', 'MADEIRAS');

      const { result } = renderHook(() =>
        useCompanyScopeSync({
          effectiveCompanyId: 'comp-1',
          effectiveCompanyCode: 'MOVEIS',
          companiesList: [{ id: 'comp-1', code: 'MOVEIS' }],
          onExternalCompanyChange: undefined
        })
      );

      const event = new CustomEvent('companyChanged', {
        detail: { companyId: 'comp-2' }
      });

      act(() => {
        window.dispatchEvent(event);
      });

      expect(result.current.overrideCompanyCode).toBe('MADEIRAS');
    });

    it('should cleanup listener on unmount', () => {
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

      const { unmount } = renderHook(() =>
        useCompanyScopeSync({
          effectiveCompanyId: 'comp-1',
          effectiveCompanyCode: 'MOVEIS',
          companiesList: [{ id: 'comp-1', code: 'MOVEIS' }],
          onExternalCompanyChange: undefined
        })
      );

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith(
        'companyChanged',
        expect.any(Function)
      );
    });
  });

  describe('setOverrideCompanyCode', () => {
    it('should update the override company code state', () => {
      const { result } = renderHook(() =>
        useCompanyScopeSync({
          effectiveCompanyId: 'comp-1',
          effectiveCompanyCode: 'MOVEIS',
          companiesList: [{ id: 'comp-1', code: 'MOVEIS' }],
          onExternalCompanyChange: undefined
        })
      );

      act(() => {
        result.current.setOverrideCompanyCode('MADEIRAS');
      });

      expect(result.current.overrideCompanyCode).toBe('MADEIRAS');
    });
  });
});
