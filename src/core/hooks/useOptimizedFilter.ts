import { useMemo } from 'react';

/**
 * Hook otimizado para filtrar arrays com memoização
 * Evita re-computação desnecessária em cada render
 */
export function useOptimizedFilter<T>(
  data: T[] | undefined,
  filterFn: (item: T) => boolean,
  deps: unknown[] = []
) {
  return useMemo(() => {
    if (!data) return [];
    return data.filter(filterFn);
  }, [data, ...deps]);
}

/**
 * Hook para múltiplos filtros sobre o mesmo array
 */
export function useMultipleFilters<T>(
  data: T[] | undefined,
  filters: Record<string, (item: T) => boolean>,
  deps: unknown[] = []
) {
  return useMemo(() => {
    if (!data) return {} as Record<string, T[]>;
    
    return Object.entries(filters).reduce((acc, [key, filterFn]) => {
      acc[key] = data.filter(filterFn);
      return acc;
    }, {} as Record<string, T[]>);
  }, [data, ...deps]);
}
