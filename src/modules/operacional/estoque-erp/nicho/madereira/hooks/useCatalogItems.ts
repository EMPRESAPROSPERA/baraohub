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

      // Base query
      let query = supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select(`
          *,
          ${TABLES.STOCK_BALANCES} (
            quantity
          ),
          category:category_id (
             name
          ),
          ${TABLES.CATALOG_FISCAL} (
             dof_required,
             ncm
          )
        `, { count: 'exact' })
        .eq('hub_company_id', companyId)
        .eq('is_active', true);

      // Filters
      if (search) {
        const term = search.replace(/'/g, "''");
        // Check if search term might be a number/sku or name
        query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
      }

      if (essence && essence !== 'all') {
        // Assuming essence is stored in a generic field or description for now as 'material' was added
        // Or if we need to filter by the related wood name if migrating fully.
        // For now, let's assume 'material' or description search if strictly needed,
        // BUT the old query filtered by 'madeira.nome_popular'.
        // In the new schema, we have 'material' (string). 
        // Let's assume essence maps to 'material' for now if migrated?
        // Or we likely need to handle this differently. 
        // Todo: Check if 'material' column has what we need.
        query = query.ilike('material', `%${essence}%`); 
      }
      
      if (caliber) query = query.ilike('name', `%${caliber}%`); // Fallback searching in name if no specific caliber column yet, OR check if 'legacy_dims' usage?
      // Actually 'wood_caliber' was the old column. In new schema we have dimensions.
      // If user searches "2x2", we might need to search in legacy_dims or rebuild strings.
      // Let's use legacy_dims for now if available/mapped, or just search name.

      if (categoryId) query = query.eq('category_id', categoryId);
      if (unit) query = query.eq('unit_of_measure', unit);
      
      // DOF filter
      if (onlyDof) {
        query = query.not(TABLES.CATALOG_FISCAL, 'is', null).eq(`${TABLES.CATALOG_FISCAL}.dof_required`, true);
      }
      
      // Pagination
      if (pageSize > 0) {
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        query = query.range(from, to);
      }
      
      const { data, error, count } = await query.order('name');

      if (error) throw error;
      
      const items = (data || []).map((item: any) => ({
        ...item,
        current_quantity: item[TABLES.STOCK_BALANCES]?.[0]?.quantity || 0,
        sellPrice: item.sale_price || 0,
        costPrice: item.cost_price || 0,
        category_name: item.category?.name,
        dof_required: item[TABLES.CATALOG_FISCAL]?.dof_required || false,
        ncm: item[TABLES.CATALOG_FISCAL]?.ncm || ''
      }));

      return { items, count: count || 0 };
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};
