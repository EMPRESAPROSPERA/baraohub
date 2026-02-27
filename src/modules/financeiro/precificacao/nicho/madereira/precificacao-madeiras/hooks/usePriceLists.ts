import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { TABLES } from '@/core/utils/supabase-tables';
import { toast } from 'sonner';

export interface PriceList {
  id: string;
  company_id: string;
  name: string;
  channel: string;
  rounding_rule: string;
  created_at: string;
  updated_at: string;
}

export interface PriceListItem {
  id: string;
  price_list_id: string;
  product_id: string;
  sell_unit: string;
  suggested_price: number;
  calc_snapshot: unknown;
  created_at: string;
  updated_at: string;
  products?: {
    name: string;
    sku: string;
    cost: number;
  };
}

export const usePriceLists = (companyId: string | null) => {
  const queryClient = useQueryClient();

  const { data: priceLists, isLoading } = useQuery({
    queryKey: ['price_lists', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      
      // ✅ CORRIGIDO: price_lists ainda usa company_id (não migrada para multi-tenant)
      const { data, error } = await supabase
        .from(TABLES.PRICE_LISTS)
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!companyId
  });

  const createPriceList = useMutation({
    mutationFn: async (priceList: Omit<PriceList, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from(TABLES.PRICE_LISTS)
        .insert([priceList])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price_lists', companyId] });
      toast.success('Lista de preços criada');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao criar lista: ${error.message}`);
    }
  });

  const updatePriceList = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<PriceList> & { id: string }) => {
      const { data, error } = await supabase
        .from(TABLES.PRICE_LISTS)
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price_lists', companyId] });
      toast.success('Lista atualizada');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao atualizar: ${error.message}`);
    }
  });

  const deletePriceList = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from(TABLES.PRICE_LISTS)
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price_lists', companyId] });
      toast.success('Lista excluída');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao excluir: ${error.message}`);
    }
  });

  return {
    priceLists,
    isLoading,
    createPriceList,
    updatePriceList,
    deletePriceList
  };
};

export const usePriceListItems = (priceListId: string | null) => {
  const queryClient = useQueryClient();

  const { data: items, isLoading } = useQuery({
    queryKey: ['price_list_items', priceListId],
    queryFn: async () => {
      if (!priceListId) return [];
      
      const { data, error } = await supabase
        .from(TABLES.PRICE_LIST_ITEMS)
        .select('*, products:vw_mod_stock_catalog_items(name, sku, cost, unit_of_measure:uom)')
        .eq('price_list_id', priceListId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!priceListId
  });

  const savePriceSnapshot = useMutation({
    mutationFn: async ({
      priceListId,
      productId,
      sellUnit,
      snapshot
    }: {
      priceListId: string;
      productId: string;
      sellUnit: string;
      snapshot: unknown;
    }) => {
      const { data, error } = await supabase.rpc('fn_save_price_snapshot', {
        p_price_list: priceListId,
        p_product: productId,
        p_sell_unit: sellUnit,
        p_snapshot: snapshot
      });
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price_list_items', priceListId] });
      toast.success('Preço calculado e salvo');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao salvar preço: ${error.message}`);
    }
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from(TABLES.PRICE_LIST_ITEMS)
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['price_list_items', priceListId] });
      toast.success('Item removido');
    },
    onError: (error: unknown) => {
      toast.error(`Erro ao remover: ${error.message}`);
    }
  });

  return {
    items,
    isLoading,
    savePriceSnapshot,
    deleteItem
  };
};
