/**
 * Object utilities
 */
export const safeGet = (obj: any, path: string, defaultValue: any = undefined) => {
  return path.split('.').reduce((acc, part) => acc?.[part], obj) ?? defaultValue;
};

export const deepMerge = (target: any, source: any) => ({ ...target, ...source });

export const logWithTimestamp = (message: string, data?: any) => {
  console.log(`[${new Date().toISOString()}] ${message}`, data || '');
};
