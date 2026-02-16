import { useQuery } from '@tanstack/react-query';
import { stockRepository, StockFilters } from '@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository';
import { api } from '@/services/api';

// Re-export interface for compatibility if needed, or use the one from repository
interface UseCatalogItemsOptions extends StockFilters {
  qrCode?: string;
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
    onlyDof = false,
    tags = '',
    qrCode = ''
  } = options;

  return useQuery({
    queryKey: ['catalog-items', companyId, page, pageSize, search, essence, caliber, categoryId, unit, onlyDof, tags, qrCode],
    queryFn: async () => {
      if (!companyId) return { items: [], count: 0 };
      
      try {
        const result = await stockRepository.getCatalogItems(companyId, {
            page,
            pageSize,
            search,
            essence,
            caliber,
            categoryId: categoryId as string,
            unit,
            onlyDof,
            tags
        });
        return result;
      } catch (error) {
        console.error("Erro ao buscar produtos do repositório:", error);
        throw error;
      }
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

