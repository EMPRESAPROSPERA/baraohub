import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";

interface UseCatalogItemsOptions {
  page?: number;
  pageSize?: number;
  search?: string;
  essence?: string;
  caliber?: string;
  categoryId?: string;
  unit?: string;
  onlyDof?: boolean;
}

export const useCatalogItems = (companyId: string | null, options: UseCatalogItemsOptions = {}) => {
  const { 
    page = 1, 
    pageSize = 50, 
    search = '', 
    essence = '',
    caliber = '',
    categoryId = '',
    unit = '',
    onlyDof = false
  } = options;

  return useQuery({
    queryKey: ['catalog-items', companyId, page, pageSize, search, essence, caliber, categoryId, unit, onlyDof],
    queryFn: async () => {
      if (!companyId) return { items: [], count: 0 };

      // 1. Fetch Items
      let query = supabase
        .from(TABLES.CATALOG_ITEMS)
        .select('*', { count: 'exact' })
        .eq('hub_company_id', companyId)
        .eq('is_active', true);

      // Filters
      if (search) {
        const term = search.replace(/'/g, "''");
        // Check if search term might be a number/sku or name
        query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
      }

      if (essence && essence !== 'all') {
         query = query.ilike('material', `%${essence}%`); 
      }
      
      if (caliber) query = query.ilike('name', `%${caliber}%`); 

      if (categoryId) query = query.eq('category_id', categoryId);
      if (unit) query = query.eq('unit_of_measure', unit);
      
      // Note: onlyDof requires filtering by related table, which we can't do easily without embedding.
      // We will handle it after fetch if needed or ignore for main list.
      // If strict pagination with onlyDof is needed, we'd need a different approach.
      
      // Pagination
      if (pageSize > 0) {
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        query = query.range(from, to);
      }
      
      const { data: items, error, count } = await query.order('name');

      if (error) throw error;
      if (!items || items.length === 0) return { items: [], count: count || 0 };

      const itemIds = items.map(i => i.id);
      const categoryIds = [...new Set(items.map(i => i.category_id).filter(Boolean))];

      // 2. Fetch Related Data in Parallel
      const [stockBalancesRes, fiscalDataRes, categoriesRes] = await Promise.all([
        supabase
          .from(TABLES.STOCK_BALANCES)
          .select('product_id, quantity')
          .in('product_id', itemIds),
        supabase
          .from(TABLES.CATALOG_FISCAL)
          .select('product_id, dof_required, ncm')
          .in('product_id', itemIds),
        // For categories, we need to fetch them if we want the name
        categoryIds.length > 0 
          ? supabase.from(TABLES.CATEGORIES).select('id, name').in('id', categoryIds as string[])
          : Promise.resolve({ data: [] })
      ]);

      // 3. Map Data
      const stockMap = new Map((stockBalancesRes.data || []).map(s => [s.product_id, s]));
      const fiscalMap = new Map((fiscalDataRes.data || []).map(f => [f.product_id, f]));
      const categoryMap = new Map((categoriesRes.data || []).map(c => [c.id, c]));

      // 4. Merge
      const populatedItems = items.map((item: any) => {
        const fiscal = fiscalMap.get(item.id);
        if (onlyDof && !fiscal?.dof_required) return null; 

        return {
          ...item,
          current_quantity: stockMap.get(item.id)?.quantity || 0,
          sellPrice: item.sale_price || 0,
          costPrice: item.cost_price || 0,
          category_name: categoryMap.get(item.category_id)?.name,
          dof_required: fiscal?.dof_required || false,
          ncm: fiscal?.ncm || ''
        };
      }).filter(Boolean);

      return { items: populatedItems, count: count || 0 };
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
