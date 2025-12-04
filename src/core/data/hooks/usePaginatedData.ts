/**
 * Hook genérico para paginação reativa com React Query
 * Implementa infinite scrolling e carregamento incremental
 */

import { useInfiniteQuery, UseInfiniteQueryOptions } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';

export interface PaginationParams {
  page: number;
  pageSize: number;
  search?: string;
  filters?: Record<string, any>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface UsePaginatedDataOptions<T> {
  queryKey: string[];
  tableName: string;
  select?: string;
  filters?: Record<string, any>;
  search?: string;
  searchColumns?: string[];
  orderBy?: { column: string; ascending?: boolean };
  pageSize?: number;
  enabled?: boolean;
}

export const usePaginatedData = <T = any>({
  queryKey,
  tableName,
  select = '*',
  filters = {},
  search,
  searchColumns = [],
  orderBy = { column: 'created_at', ascending: false },
  pageSize = 20,
  enabled = true,
}: UsePaginatedDataOptions<T>) => {
  const query = useInfiniteQuery({
    queryKey: [...queryKey, filters, search, orderBy, pageSize],
    initialPageParam: 0,
    queryFn: async ({ pageParam = 0 }) => {
      const start = (pageParam as number) * pageSize;
      const end = start + pageSize - 1;

      let supabaseQuery = supabase
        .from(tableName as any)
        .select(select, { count: 'exact' })
        .range(start, end)
        .order(orderBy.column, { ascending: orderBy.ascending });

      // Aplicar filtros
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          supabaseQuery = supabaseQuery.eq(key, value);
        }
      });

      // Aplicar busca
      if (search && searchColumns.length > 0) {
        const searchConditions = searchColumns
          .map(column => `${column}.ilike.%${search}%`)
          .join(',');
        supabaseQuery = supabaseQuery.or(searchConditions);
      }

      const { data, error, count } = await supabaseQuery;

      if (error) {
        console.error(`Erro ao buscar dados de ${tableName}:`, error);
        throw error;
      }

      const total = count || 0;
      const hasMore = start + pageSize < total;

      return {
        data: data || [],
        total,
        page: pageParam as number,
        pageSize,
        hasMore,
      } as PaginatedResponse<T>;
    },
    getNextPageParam: (lastPage) => {
      return lastPage.hasMore ? lastPage.page + 1 : undefined;
    },
    enabled,
    staleTime: 30000, // 30 segundos
    refetchOnWindowFocus: false,
  });

  // Flatten all pages data
  const allData = query.data?.pages.flatMap(page => page.data) || [];
  const total = query.data?.pages[0]?.total || 0;
  const hasMore = query.hasNextPage;

  return {
    ...query,
    data: allData,
    total,
    hasMore,
    loadMore: query.fetchNextPage,
    isLoadingMore: query.isFetchingNextPage,
  };
};