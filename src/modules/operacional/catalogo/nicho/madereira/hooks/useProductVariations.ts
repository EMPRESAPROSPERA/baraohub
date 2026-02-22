import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { api } from "@/services/api";
import { ProductVariation, CreateProductVariationDTO, CreateProductVariationLengthDTO } from "../types/product-variations.types";

export const useProductVariations = (productId: string | undefined) => {
  const queryClient = useQueryClient();

  const queryKey = ["product-variations", productId];

  // Helper to access Supabase schema for length operations
  const getTable = (table: string) => supabase.schema('mod_stock').from(table);

  // Fetch variations from Backend API instead of Supabase
  const { data: variations = [], isLoading, error } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!productId) return [];
      try {
        const response = await api.get(`/products/${productId}/variations`);
        return response.data as ProductVariation[];
      } catch (err) {
        console.error('Failed to fetch variations:', err);
        throw err;
      }
    },
    enabled: !!productId,
  });

  // Create variation via Backend API
  const createVariation = useMutation({
    mutationFn: async (variation: CreateProductVariationDTO) => {
      if (!productId) throw new Error('Product ID is required');
      
      // Remove product_id from body as it's passed in the URL path
      // this avoids "property product_id should not exist" 400 error from NestJS
      const { product_id, ...payload } = variation;
      
      const response = await api.post(`/products/${productId}/variations`, payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  // Delete variation via Backend API
  const deleteVariation = useMutation({
    mutationFn: async (id: string) => {
      if (!productId) throw new Error('Product ID is required');
      await api.delete(`/products/${productId}/variations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  // Add length via Supabase (kept as-is for now)
  const addLength = useMutation({
    mutationFn: async (lengthData: CreateProductVariationLengthDTO) => {
      const { data, error } = await getTable('product_variation_lengths')
        .insert(lengthData)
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

  // Update variation via Backend API
  const updateVariation = useMutation({
    mutationFn: async ({ id, updates }: { id: string, updates: Partial<ProductVariation> }) => {
      if (!productId) throw new Error('Product ID is required');
      const response = await api.patch(`/products/${productId}/variations/${id}`, updates);
      return response.data;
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
