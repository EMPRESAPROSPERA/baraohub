export const PUBLIC_AUTH_PATHS = [
  '/',
  '/auth',
  '/auth/moveis',
  '/auth/madeiras',
  '/login',
  '/reset-password',
] as const;

const normalizePath = (pathname: string) => {
  if (pathname === '/') return pathname;
  return pathname.replace(/\/+$/, '').toLowerCase();
};

export const isPublicAuthPath = (pathname: string): boolean => {
  const normalizedPath = normalizePath(pathname);
  return PUBLIC_AUTH_PATHS.some((path) => path === normalizedPath);
};
