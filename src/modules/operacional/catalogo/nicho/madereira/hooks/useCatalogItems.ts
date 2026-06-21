import { useQuery } from '@tanstack/react-query';
import { StockFilters, stockRepository } from '@/modules/operacional/estoque/nicho/madereira/repositories/StockRepository';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';

// Re-export interface for compatibility if needed, or use the one from repository
interface UseCatalogItemsOptions extends StockFilters {
  qrCode?: string;
}

// ---------------------------------------------------------------------------
// Lookup hooks (Etapa 2 - Opção 2a): resolvem IDs retornados pela view
// vw_mod_stock_catalog_items para nomes esperados pelo CatalogList.tsx.
// Cacheados longamente porque mudam raramente. Aditivos — não tocam MADEIRAS.
// ---------------------------------------------------------------------------

interface CategoryRow { id: string; name: string; parent_id: string | null }
interface MaterialRow { id: string; name: string }
interface SpeciesRow { id: string; popular_name: string | null; scientific_name: string | null }

const useCategoriesLookup = (companyId: string | null) => {
  return useQuery({
    queryKey: ['catalog-lookup-categories', companyId],
    queryFn: async (): Promise<Map<string, string>> => {
      if (!companyId) return new Map();
      const { data, error } = await supabase
        .from(TABLES.CATEGORIES)
        .select('id, name, parent_id')
        .eq('hub_company_id', companyId);
      if (error) throw error;
      const rows = (data || []) as CategoryRow[];
      const byId = new Map<string, CategoryRow>();
      rows.forEach(r => byId.set(r.id, r));
      // Monta path "Pai > Filho" para compatibilidade com split(' > ') do CatalogList
      const pathMap = new Map<string, string>();
      const buildPath = (id: string): string => {
        const parts: string[] = [];
        let cur: string | null = id;
        let safety = 0;
        while (cur && safety < 10) {
          const node = byId.get(cur);
          if (!node) break;
          parts.unshift(node.name);
          cur = node.parent_id;
          safety++;
        }
        return parts.join(' > ');
      };
      rows.forEach(r => pathMap.set(r.id, buildPath(r.id)));
      return pathMap;
    },
    enabled: !!companyId,
    staleTime: Infinity,
    gcTime: 60 * 60 * 1000,
  });
};

const useMaterialsLookup = (companyId: string | null) => {
  return useQuery({
    queryKey: ['catalog-lookup-materials', companyId],
    queryFn: async (): Promise<Map<string, string>> => {
      if (!companyId) return new Map();
      const { data, error } = await supabase
        .from(TABLES.STOCK_MATERIALS)
        .select('id, name')
        .eq('hub_company_id', companyId);
      if (error) throw error;
      const m = new Map<string, string>();
      ((data || []) as MaterialRow[]).forEach(r => m.set(r.id, r.name));
      return m;
    },
    enabled: !!companyId,
    staleTime: Infinity,
    gcTime: 60 * 60 * 1000,
  });
};

const useSpeciesLookup = (companyId: string | null) => {
  return useQuery({
    queryKey: ['catalog-lookup-species', companyId],
    queryFn: async (): Promise<Map<string, string>> => {
      if (!companyId) return new Map();
      const { data, error } = await supabase
        .from(TABLES.SPECIES_CATALOG)
        .select('id, popular_name, scientific_name')
        .or(`hub_company_id.eq.${companyId},is_global.eq.true`);
      if (error) {
        // Fallback silencioso: se filtro falhar, tenta sem o is_global
        const retry = await supabase
          .from(TABLES.SPECIES_CATALOG)
          .select('id, popular_name, scientific_name')
          .eq('hub_company_id', companyId);
        if (retry.error) return new Map();
        const m = new Map<string, string>();
        ((retry.data || []) as SpeciesRow[]).forEach(r => {
          if (r.id) m.set(r.id, r.popular_name || r.scientific_name || '');
        });
        return m;
      }
      const m = new Map<string, string>();
      ((data || []) as SpeciesRow[]).forEach(r => {
        if (r.id) m.set(r.id, r.popular_name || r.scientific_name || '');
      });
      return m;
    },
    enabled: !!companyId,
    staleTime: Infinity,
    gcTime: 60 * 60 * 1000,
  });
};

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
    qrCode = '',
    onlyOperational = false,
    onlySellable = false,
  } = options;

  const { data: catMap } = useCategoriesLookup(companyId);
  const { data: matMap } = useMaterialsLookup(companyId);
  const { data: speciesMap } = useSpeciesLookup(companyId);

  return useQuery({
    queryKey: ['catalog-items', companyId, page, pageSize, search, essence, caliber, categoryId, unit, onlyDof, tags, qrCode, onlyOperational, onlySellable, !!catMap, !!matMap, !!speciesMap],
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
            tags,
            onlyOperational,
            onlySellable,
        });

        // Adapter aditivo: enriquece cada item com os campos esperados pelo CatalogList.
        // Nunca sobrescreve valor não-nulo já presente (proteção MADEIRAS).
        const items = (result?.items || []).map((raw: Record<string, unknown>) => {
          const out: Record<string, unknown> = { ...raw };

          if (out.category_name == null && catMap && raw.category_id) {
            const path = catMap.get(String(raw.category_id));
            if (path) out.category_name = path;
          }
          if (out.material == null && matMap && raw.base_material_id) {
            const name = matMap.get(String(raw.base_material_id));
            if (name) out.material = name;
          }
          if (out.essence_name == null && speciesMap && raw.species_id) {
            const name = speciesMap.get(String(raw.species_id));
            if (name) out.essence_name = name;
          }
          if (out.sellPrice == null && raw.sale_price != null) {
            out.sellPrice = Number(raw.sale_price);
          }
          if (out.costPrice == null && raw.cost_price != null) {
            out.costPrice = Number(raw.cost_price);
          }
          if (out.current_quantity == null) {
            const q = raw.effective_stock_quantity ?? raw.stock_quantity;
            out.current_quantity = q != null ? Number(q) : 0;
          }
          if (out.unit_of_measure == null) {
            out.unit_of_measure = raw.commercial_unit ?? raw.uom_code ?? raw.uom;
          }
          return out;
        });

        return { ...result, items };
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
