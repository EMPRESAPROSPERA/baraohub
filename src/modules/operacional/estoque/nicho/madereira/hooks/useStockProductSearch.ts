import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { stockRepository } from '../repositories/StockRepository';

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
  status?: string | null;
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

      const result = await stockRepository.getCatalogItems(companyId, {
        pageSize: 500,
        onlyOperational: true,
      });

      return (result.items || []).map((item: Record<string, unknown>) => ({
        id: String(item.id),
        name: String(item.name || ''),
        sku: (item.sku as string | null) ?? null,
        sku_hash: (item.sku_hash as string | null) ?? null,
        unit_of_measure: (item.unit_of_measure || item.commercial_unit || item.uom_code || item.uom || null) as string | null,
        dof_required: Boolean(item.dof_required),
        is_wood: Boolean(item.is_wood),
        stock_quantity: Number(item.stock_quantity ?? item.effective_stock_quantity ?? item.current_quantity ?? 0),
        is_active: item.is_active !== false,
        status: (item.status as string | null) ?? null,
      })) as CatalogProduct[];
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
