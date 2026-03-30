/**
 * Test Utilities - Helper functions for testing
 */

import { vi } from 'vitest';
import type { User } from '../types/auth';

/**
 * Creates a mock user for testing
 * @param overrides - User properties to override
 * @returns Mock user object
 */
export function createMockUser(overrides: Partial<User> = {}): User {
  return {
    id: '123e4567-e89b-12d3-a456-426614174000',
    email: 'test@example.com',
    name: 'Test User',
    role: 'colaborador',
    status: 'approved',
    company_id: '987fcdeb-51a2-43d1-b8c3-654321098765',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

/**
 * Creates mock Supabase client for testing
 * @returns Mock Supabase client
 */
export function createMockSupabaseClient() {
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      lt: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    }),
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: createMockUser() }, error: null }),
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({ data: { user: createMockUser(), session: {} }, error: null }),
      signUp: vi.fn().mockResolvedValue({ data: { user: createMockUser(), session: {} }, error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
  };
}

/**
 * Creates mock React Query client for testing
 * @returns Mock Query client
 */
export function createMockQueryClient() {
  return {
    getQueryData: vi.fn(),
    setQueryData: vi.fn(),
    invalidateQueries: vi.fn(),
    removeQueries: vi.fn(),
    clear: vi.fn(),
  };
}

/**
 * Waits for async operations to complete
 * @param ms - Milliseconds to wait
 * @returns Promise that resolves after timeout
 */
export function waitFor(ms: number = 0): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Creates a mock HTTP response
 * @param data - Response data
 * @param status - HTTP status code
 * @returns Mock Response object
 */
export function createMockResponse(data: unknown, status: number = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    json: vi.fn().mockResolvedValue(data),
    text: vi.fn().mockResolvedValue(JSON.stringify(data)),
  } as unknown as Response;
}

/**
 * Mock fetch implementation for testing
 * @param url - Request URL
 * @param options - Request options
 * @returns Promise with mock response
 */
export function mockFetch(url: string, options?: RequestInit): Promise<Response> {
  // Default successful response
  const mockData = { success: true, data: {} };
  return Promise.resolve(createMockResponse(mockData));
}