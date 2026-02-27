import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

export interface CatalogProduct {
  id: string;
  name: string;
  sku: string | null;
  sku_hash: string | null;
  unit_of_measure: string | null;
  dof_required: boolean;
  is_wood: boolean;
  stock_quantity: number | null;
  is_active: boolean;
}

/**
 * Hook de busca de produtos do catálogo para contexto de estoque.
 * Busca diretamente na view `vw_mod_stock_catalog_items` com filtro por texto.
 *
 * Story 2.1 — Conectar seletor de produto ao catalog_items
 */
export const useStockProductSearch = (companyId: string | null, searchTerm: string = '') => {
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['stock-product-search', companyId],
    queryFn: async () => {
      if (!companyId) return [];

      const { data, error } = await supabase
        .from(TABLES.CATALOG_ITEMS as unknown)
        .select('id, name, sku, sku_hash, unit_of_measure, dof_required, is_wood, stock_quantity, is_active')
        .eq('hub_company_id', companyId)
        .eq('is_active', true)
        .order('name');

      if (error) {
        console.error('[useStockProductSearch] Error:', error);
        return [];
      }

      return (data || []) as CatalogProduct[];
    },
    enabled: !!companyId,
    staleTime: 2 * 60 * 1000,
  });

  // Client-side filter for instant search (data already loaded)
  const filteredProducts = useMemo(() => {
    if (!searchTerm.trim()) return products;
    const term = searchTerm.toLowerCase();
    return products.filter(p =>
      p.name?.toLowerCase().includes(term) ||
      p.sku?.toLowerCase().includes(term) ||
      p.sku_hash?.toLowerCase().includes(term)
    );
  }, [products, searchTerm]);

  return { products: filteredProducts, allProducts: products, isLoading };
};
