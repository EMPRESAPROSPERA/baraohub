import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from "@/core/utils/supabase-tables";
import { useCompanyScope } from '@/core/hooks/useCompanyScope';

export interface DofProduct {
  id: string;
  name: string;
  sku: string;
  stock_quantity: number;
  dof_number: string | null;
  dof_color_tag: string | null;
  // Dados da carga DOF
  carga?: {
    id: string;
    quantity: number;
    volume_m3: number;
    remaining_quantity: number;
    entry_date: string;
    unit_price: number | null;
    total_price: number | null;
    saidas?: Array<{
      id: string;
      quantity: number;
      volume_m3: number;
      exit_type: string;
      exit_date: string;
    }>;
  };
}

/**
 * Hook para buscar produtos vinculados a um DOF
 * Busca produtos que têm dof_lote_id = dofId OU que têm cargas vinculadas ao DOF
 */
export function useDofProducts(dofId: string) {
  const { data: companyScope } = useCompanyScope();
  const companyId = companyScope?.companyId;

  return useQuery({
    queryKey: ['dof-products', dofId, companyId],
    queryFn: async () => {
      if (!companyId || !dofId) {
        throw new Error('Company ID ou DOF ID não encontrado');
      }

      console.log('[useDofProducts] 🔍 Buscando produtos vinculados ao DOF:', { dofId, companyId });

      // Buscar produtos através de cargas DOF (incluindo saídas via movimentos)
      const { data: cargaProducts, error: cargaError } = await supabase
        .from(TABLES.DOF_CARGAS_ERP)
        .select(`
          id,
          quantity,
          volume_m3,
          remaining_quantity,
          entry_date,
          unit_price,
          total_price,
          product_id
        `)
        .eq('hub_company_id', companyId)
        .eq('dof_lote_id', dofId)
        .order('entry_date', { ascending: false });

      if (cargaError) {
        console.error('[useDofProducts] ❌ Erro ao buscar produtos via cargas:', cargaError);
        throw cargaError;
      }

      const productIds = Array.from(new Set((cargaProducts || []).map((c: unknown) => c.product_id).filter(Boolean)));
      const cargaIds = (cargaProducts || []).map((c: unknown) => c.id).filter(Boolean);

      const { data: productsData, error: productsError } = productIds.length > 0
        ? await supabase
          .from(TABLES.CATALOG_ITEMS)
          .select('id, name, sku')
          .in('id', productIds)
          .eq('hub_company_id', companyId)
        : { data: [], error: null };

      if (productsError) {
        console.error('[useDofProducts] ❌ Erro ao buscar produtos do catálogo:', productsError);
        throw productsError;
      }

      const { data: movementsData, error: movementsError } = cargaIds.length > 0
        ? await supabase
          .from(TABLES.STOCK_MOVEMENTS)
          .select('id, dof_carga_id, quantity, movement_type, reason, created_at, length, width, thickness')
          .in('dof_carga_id', cargaIds)
        : { data: [], error: null };

      if (movementsError) {
        console.error('[useDofProducts] ❌ Erro ao buscar movimentações DOF:', movementsError);
        throw movementsError;
      }

      const catalogById = new Map((productsData || []).map((product: unknown) => [product.id, product]));
      const movementsByCargaId = new Map<string, unknown[]>();
      (movementsData || []).forEach((movement: unknown) => {
        const cargaId = movement.dof_carga_id;
        if (!cargaId) return;
        const current = movementsByCargaId.get(cargaId) || [];
        current.push(movement);
        movementsByCargaId.set(cargaId, current);
      });

      // Combinar resultados
      const productsMap = new Map<string, DofProduct>();

      // Adicionar/atualizar produtos via cargas
      (cargaProducts || []).forEach((carga: unknown) => {
        const product = catalogById.get(carga.product_id);
        if (product) {
          // Filtrar movimentos que são saídas
          const saidas = (movementsByCargaId.get(carga.id) || [])
            .filter((m: unknown) => m.movement_type === 'saida')
            .map((m: unknown) => {
              // Calcular volume se não existir explícito (assumindo dimensões em cm -> m3)
              // Volume = (L * W * T) * Qty / 1000000
              const vol = (m.length || 0) * (m.width || 0) * (m.thickness || 0) * (m.quantity || 0) / 1000000;
              return {
                id: m.id,
                quantity: m.quantity,
                volume_m3: vol, // Aproximação baseada nas dimensões do movimento
                exit_type: m.reason || 'saida', // Mapping reason to exit_type
                exit_date: m.created_at
              };
            });

          const existing = productsMap.get(product.id);
          if (existing) {
            // Se já existe, adicionar a carga à lista (pode ter múltiplas cargas)
            if (!existing.carga) {
              existing.carga = {
                id: carga.id,
                quantity: carga.quantity,
                volume_m3: carga.volume_m3,
                remaining_quantity: carga.remaining_quantity,
                entry_date: carga.entry_date,
                unit_price: carga.unit_price,
                total_price: carga.total_price,
                saidas: saidas,
              };
            }
          } else {
            // Novo produto via carga
            productsMap.set(product.id, {
              id: product.id,
              name: product.name,
              sku: product.sku,
              stock_quantity: 0, // Campo não disponível na view
              dof_number: null, // dof_number removido de catalog_items
              dof_color_tag: null, // dof_color_tag removido de catalog_items
              carga: {
                id: carga.id,
                quantity: carga.quantity,
                volume_m3: carga.volume_m3,
                remaining_quantity: carga.remaining_quantity,
                entry_date: carga.entry_date,
                unit_price: carga.unit_price,
                total_price: carga.total_price,
                saidas: saidas,
              },
            });
          }
        }
      });

      const products = Array.from(productsMap.values());

      console.log('[useDofProducts] ✅ Produtos encontrados:', {
        dofId,
        total: products.length,
        produtos: products.map(p => ({
          id: p.id,
          name: p.name,
          temCarga: !!p.carga,
        })),
      });

      return products;
    },
    enabled: !!companyId && !!dofId,
  });
}

/**
 * Hook para calcular o saldo atual de um lote DOF
 * Calcula baseado nas cargas (entradas) menos as saídas
 */
export function useDofLoteCurrentQuantity(dofId: string) {
  const { data: products } = useDofProducts(dofId);

  const currentQuantity = useMemo(() => {
    if (!products || products.length === 0) {
      return 0;
    }

    // Calcular volume total das cargas (entradas)
    const totalVolumeCargas = products
      .filter(p => p.carga)
      .reduce((sum, p) => sum + (p.carga?.volume_m3 || 0), 0);
    
    // Calcular volume total das saídas
    const totalVolumeSaidas = products
      .filter(p => p.carga?.saidas && p.carga.saidas.length > 0)
      .reduce((sum, p) => {
        const saidasVolume = (p.carga?.saidas || []).reduce((s: number, saida: unknown) => s + (saida.volume_m3 || 0), 0);
        return sum + saidasVolume;
      }, 0);
    
    // Saldo = Cargas - Saídas
    return Math.max(0, totalVolumeCargas - totalVolumeSaidas);
  }, [products]);

  return currentQuantity;
}
