/**
 * Test Setup - Global test configuration and mocks
 */

import { vi } from 'vitest';
import { createMockSupabaseClient } from '../../../packages/lib/utils/test-utils';

// Mock Supabase client globally
vi.mock('@lib/services/supabase-client', () => ({
  supabase: createMockSupabaseClient(),
}));

// Mock environment variables
Object.assign(process.env, {
  NODE_ENV: 'test',
  VITE_SUPABASE_URL: 'https://test.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'test-anon-key',
});

// Mock window.location
Object.defineProperty(window, 'location', {
  value: {
    href: 'http://localhost:3000',
    origin: 'http://localhost:3000',
    pathname: '/',
    search: '',
    hash: '',
  },
  writable: true,
});

// Mock fetch globally
global.fetch = vi.fn();

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  warn: vi.fn(),
  error: vi.fn(),
};