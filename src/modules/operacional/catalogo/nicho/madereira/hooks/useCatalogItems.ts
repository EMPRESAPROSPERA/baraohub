import { useQuery } from '@tanstack/react-query';
import { stockRepository, StockFilters } from '@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository';

// Re-export interface for compatibility if needed, or use the one from repository
interface UseCatalogItemsOptions extends StockFilters {}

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
    tags = ''
  } = options;

  return useQuery({
    queryKey: ['catalog-items', companyId, page, pageSize, search, essence, caliber, categoryId, unit, onlyDof, tags],
    queryFn: async () => {
      if (!companyId) return { items: [], count: 0 };
      
      // Connector Pattern Utilized Here due to "Repository Refactoring"
      // Logic is now delegated to the "Stock Module Connector" (StockRepository)
      return await stockRepository.getCatalogItems(companyId, options);
    },
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000, 
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
};

