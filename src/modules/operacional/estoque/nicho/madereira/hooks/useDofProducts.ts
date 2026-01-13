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

      // Buscar produtos diretamente vinculados (dof_lote_id)
      const { data: directProducts, error: directError } = await supabase
        
        .from(TABLES.CATALOG_ITEMS)
        .select(`
          id,
          name,
          sku,
          stock_quantity,
          dof_number,
          dof_color_tag
        `)
        .eq('hub_company_id', companyId)
        .eq('dof_lote_id', dofId)
        .eq('is_active', true)
        .order('name');

      if (directError) {
        console.error('[useDofProducts] ❌ Erro ao buscar produtos diretos:', directError);
        throw directError;
      }

      // Buscar produtos através de cargas DOF (incluindo saídas)
      const { data: cargaProducts, error: cargaError } = await supabase
        .from(TABLES.DOF_CARGAS)
        .select(`
          id,
          quantity,
          volume_m3,
          remaining_quantity,
          entry_date,
          unit_price,
          total_price,
          product_id,
          product:mod_stock_produtos!product_id(
            id,
            name,
            sku,
            stock_quantity,
            dof_number,
            dof_color_tag
          ),
          saidas:mod_erp_stock_dof_saidas(
            id,
            quantity,
            volume_m3,
            exit_type,
            exit_date
          )
        `)
        .eq('hub_company_id', companyId)
        .eq('dof_lote_id', dofId)
        .order('entry_date', { ascending: false });

      if (cargaError) {
        console.error('[useDofProducts] ❌ Erro ao buscar produtos via cargas:', cargaError);
        throw cargaError;
      }

      // Combinar resultados
      const productsMap = new Map<string, DofProduct>();

      // Adicionar produtos diretos
      (directProducts || []).forEach((product: any) => {
        productsMap.set(product.id, {
          id: product.id,
          name: product.name,
          sku: product.sku,
          stock_quantity: product.stock_quantity,
          dof_number: product.dof_number,
          dof_color_tag: product.dof_color_tag,
        });
      });

      // Adicionar/atualizar produtos via cargas
      (cargaProducts || []).forEach((carga: any) => {
        if (carga.product) {
          const existing = productsMap.get(carga.product.id);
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
                saidas: carga.saidas || [],
              };
            }
          } else {
            // Novo produto via carga
            productsMap.set(carga.product.id, {
              id: carga.product.id,
              name: carga.product.name,
              sku: carga.product.sku,
              stock_quantity: carga.product.stock_quantity,
              dof_number: carga.product.dof_number,
              dof_color_tag: carga.product.dof_color_tag,
              carga: {
                id: carga.id,
                quantity: carga.quantity,
                volume_m3: carga.volume_m3,
                remaining_quantity: carga.remaining_quantity,
                entry_date: carga.entry_date,
                unit_price: carga.unit_price,
                total_price: carga.total_price,
                saidas: carga.saidas || [],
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
        const saidasVolume = (p.carga?.saidas || []).reduce((s: number, saida: any) => s + (saida.volume_m3 || 0), 0);
        return sum + saidasVolume;
      }, 0);
    
    // Saldo = Cargas - Saídas
    return Math.max(0, totalVolumeCargas - totalVolumeSaidas);
  }, [products]);

  return currentQuantity;
}

