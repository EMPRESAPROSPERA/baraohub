import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { HAS_BACKEND, api } from "@/services/api";
import { useCompanyScope } from "@/core/hooks/useCompanyScope";
import { CreateProductVariationDTO, CreateProductVariationLengthDTO, ProductVariation } from "../types/product-variations.types";

export const useProductVariations = (productId: string | undefined) => {
  const queryClient = useQueryClient();
  const { data: companyData } = useCompanyScope();
  const currentCompanyId = companyData?.companyId;

  const queryKey = ["product-variations", currentCompanyId, productId];

  // Helper to access Supabase schema for length operations
  const getTable = (table: string) => supabase.schema('mod_stock').from(table);

  // Fetch variations: backend quando disponível, fallback Supabase caso contrário
  const { data: variations = [], isLoading, error } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!productId) return [];
      try {
        if (HAS_BACKEND) {
          const response = await api.get(`/products/${productId}/variations`);
          return response.data as ProductVariation[];
        }
        let query = getTable('product_variations')
          .select('*, lengths:product_variation_lengths(*)')
          .eq('product_id', productId);
        if (currentCompanyId) {
          query = query.eq('hub_company_id', currentCompanyId);
        }
        const { data, error } = await query;
        if (error) throw error;
        return (data || []) as ProductVariation[];
      } catch (err) {
        console.error('Failed to fetch variations:', err);
        return [];
      }
    },
    enabled: !!productId,
  });

  // Create variation
  const createVariation = useMutation({
    mutationFn: async (variation: CreateProductVariationDTO) => {
      if (!productId) throw new Error('Product ID is required');
      if (!HAS_BACKEND && !currentCompanyId) throw new Error('Company ID is required');
      const { product_id: _product_id, ...payload } = variation;
      if (HAS_BACKEND) {
        const response = await api.post(`/products/${productId}/variations`, payload);
        return response.data;
      }
      const { data, error } = await getTable('product_variations')
        .insert({ ...payload, product_id: productId, hub_company_id: currentCompanyId })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  // Delete variation
  const deleteVariation = useMutation({
    mutationFn: async (id: string) => {
      if (!productId) throw new Error('Product ID is required');
      if (HAS_BACKEND) {
        await api.delete(`/products/${productId}/variations/${id}`);
        return;
      }
      const { error } = await getTable('product_variations').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  // Add length via Supabase (kept as-is for now)
  const addLength = useMutation({
    mutationFn: async (lengthData: CreateProductVariationLengthDTO) => {
      if (!productId) throw new Error('Product ID is required');
      const { data, error } = await getTable('product_variation_lengths')
        .insert({ ...lengthData, product_id: lengthData.product_id ?? productId })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  // Remove length via Supabase (kept as-is for now)
  const removeLength = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await getTable('product_variation_lengths')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  // Update variation
  const updateVariation = useMutation({
    mutationFn: async ({ id, updates }: { id: string, updates: Partial<ProductVariation> }) => {
      if (!productId) throw new Error('Product ID is required');
      if (HAS_BACKEND) {
        const response = await api.patch(`/products/${productId}/variations/${id}`, updates);
        return response.data;
      }
      const { data, error } = await getTable('product_variations')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey })
  });

  return {
    variations,
    isLoading,
    error,
    createVariation,
    deleteVariation,
    addLength,
    removeLength,
    updateVariation
  };
};
