import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ProductType, CategoryTypeConfig, CATEGORY_TYPE_REGISTRY } from '../config/category-registry';

export interface UseCategoryTypeReturn {
  productType: ProductType;
  config: CategoryTypeConfig;
  category: {
    id: string;
    name: string;
    product_type?: ProductType; // Preparação para o futuro
  } | null;
  isDetected: boolean;
  isLoading: boolean;
  error: Error | null;
}

export function detectProductType(categoryName: string): ProductType {
  const normalized = categoryName.trim().toLowerCase();

  // Priority 1: Explicit constructive + material = MATERIAL
  if (normalized.includes('construção') && normalized.includes('material')) {
    return 'MATERIAL';
  }

  // Priority 2: Wood detection
  if (normalized.includes('madeira') || normalized.includes('essência')) {
    if (normalized.includes('móvel') || normalized.includes('movei')) {
      console.warn(`Ambiguous category: "${categoryName}" — detected WOOD+FURNITURE, chose WOOD`);
    }
    return 'WOOD';
  }

  // Priority 3: Furniture
  if (normalized.includes('móvel') || normalized.includes('movei')) {
    return 'FURNITURE';
  }

  // Priority 4: Material (generic)
  if (normalized.includes('material')) {
    return 'MATERIAL';
  }

  // Fallback: GENERAL
  console.debug(`Category "${categoryName}" matched no specific type, defaulting to GENERAL`);
  return 'GENERAL';
}

export function useCategoryType(categoryIds: string[]): UseCategoryTypeReturn {
  const selectedCategoryId = categoryIds?.[0] || null;

  const { data: category, isLoading, error } = useQuery({
    queryKey: ['category-type', selectedCategoryId],
    queryFn: async () => {
      if (!selectedCategoryId) return null;
      
      // TODO (Future Feature): No futuro, adicionar a coluna "product_type" reais na tabela 
      // "stock_categories" e na respectiva view (vw_mod_stock_categories) 
      // e o sistema de CRUD da CategoryManager para preencher isso.
      const { data, error } = await supabase
        .from('vw_mod_stock_categories')
        .select('id, name') // Futuro: '.select("id, name, product_type")'
        .eq('id', selectedCategoryId)
        .single();
        
      // Casting to any to allow accessing future column without TS errors currently
      const typedData = data as { id: string, name: string, product_type?: ProductType } | null;

      // Supabase .single() can throw an error if not found, we handle it natively in React Query.
      if (error) {
         if (error.code === 'PGRST116') {
             // Not found
             return null;
         }
         throw error;
      }
        
      return typedData;
    },
    staleTime: 5 * 60 * 1000,      // 5 min
    gcTime: 30 * 60 * 1000,        // 30 min (React Query v5 uses gcTime instead of cacheTime)
    enabled: !!selectedCategoryId,
  });

  // Se o Banco de Dados já retornar o tipo da Categoria pronto (Future Feature), respeita. 
  // Caso contrário (Legado), passa na Heurística Léxica (detectProductType).
  const productType = category?.product_type
    ? category.product_type
    : category?.name
      ? detectProductType(category.name)
      : 'GENERAL';

  const config = CATEGORY_TYPE_REGISTRY[productType];

  return {
    productType,
    config,
    category: category || null,
    isDetected: !!category,
    isLoading,
    error: error as Error | null,
  };
}
