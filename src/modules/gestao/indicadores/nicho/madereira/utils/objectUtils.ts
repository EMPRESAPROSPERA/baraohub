/**
 * Object utilities
 */
export const safeGet = (obj: unknown, path: string, defaultValue: unknown = undefined) => {
  return path.split('.').reduce((acc, part) => acc?.[part], obj) ?? defaultValue;
};

export const deepMerge = (target: unknown, source: unknown) => ({ ...target, ...source });

export const logWithTimestamp = (message: string, data?: unknown) => {
  console.log(`[${new Date().toISOString()}] ${message}`, data || '');
};
