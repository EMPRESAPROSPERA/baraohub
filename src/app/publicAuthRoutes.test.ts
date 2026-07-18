import { describe, expect, it } from 'vitest';
import { PUBLIC_AUTH_PATHS, isPublicAuthPath } from './publicAuthRoutes';

describe('public auth routes', () => {
  it('keeps one canonical list for every public authentication route', () => {
    expect(new Set(PUBLIC_AUTH_PATHS).size).toBe(PUBLIC_AUTH_PATHS.length);
    expect(PUBLIC_AUTH_PATHS).toEqual([
      '/',
      '/auth',
      '/auth/moveis',
      '/auth/madeiras',
      '/login',
      '/reset-password',
    ]);
  });

  it('recognizes company routes without accepting arbitrary auth destinations', () => {
    expect(isPublicAuthPath('/auth/moveis')).toBe(true);
    expect(isPublicAuthPath('/AUTH/MADEIRAS/')).toBe(true);
    expect(isPublicAuthPath('/auth/outro')).toBe(false);
    expect(isPublicAuthPath('/home')).toBe(false);
  });
});
