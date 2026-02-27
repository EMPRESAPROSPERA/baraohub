import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ProductListFilters {
  page?: number;
  limit?: number;
  category?: string;
  is_active?: boolean;
  sku?: string;
  search?: string;
  sort_by?: 'name' | 'price' | 'created_at' | 'updated_at' | 'sku';
  sort_order?: 'ASC' | 'DESC';
  min_price?: number;
  max_price?: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  cost_price: number;
  category_name?: string;
  is_active: boolean;
}

export interface ProductListResponse {
  data: Product[];
  meta: {
    total: number;
    page: number;
    limit: number;
    pages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export const useProductList = (companyId: string | null, filters: ProductListFilters = {}) => {
  const {
    page = 1,
    limit = 20,
    category = '',
    is_active,
    sku = '',
    search = '',
    sort_by = 'name',
    sort_order = 'ASC',
    min_price,
    max_price,
  } = filters;

  return useQuery({
    queryKey: [
      'product-list-api',
      companyId,
      page,
      limit,
      category,
      is_active,
      sku,
      search,
      sort_by,
      sort_order,
      min_price,
      max_price,
    ],
    queryFn: async () => {
      if (!companyId) return { data: [], meta: { total: 0, page: 1, limit, pages: 0, hasNextPage: false, hasPreviousPage: false } };

      try {
        // Get authentication token
        const session = await supabase.auth.getSession();
        const token = session.data.session?.access_token;

        if (!token) throw new Error('Not authenticated');

        // Build query parameters
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          sort_by,
          sort_order,
        });

        if (category) params.append('category', category);
        if (typeof is_active === 'boolean') params.append('is_active', String(is_active));
        if (sku) params.append('sku', sku);
        if (search) params.append('search', search);
        if (typeof min_price === 'number') params.append('min_price', String(min_price));
        if (typeof max_price === 'number') params.append('max_price', String(max_price));

        // Fetch from API
        const response = await fetch(`/api/stock/catalog?${params}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error(`API error: ${response.status}`);
        }

        const result: ProductListResponse = await response.json();
        return result;
      } catch (error) {
        console.error('Error fetching products from API:', error);
        throw error;
      }
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
