import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProductVariation, CreateProductVariationDTO, CreateProductVariationLengthDTO } from "../types/product-variations.types";

export const useProductVariations = (productId: string | undefined) => {
  const queryClient = useQueryClient();

  const queryKey = ["product-variations", productId];

  const fetchVariations = async (): Promise<ProductVariation[]> => {
    if (!productId) return [];

    const { data: variations, error: varError } = await supabase
      .from("mod_stock.product_variations") // Need to use full table name if not in search path? Or just 'product_variations' if aliased? Table name is actually just 'product_variations' if we use schema? Supabase usually exposes via public or we use schema.
      // Wait, Supabase client infers public usually. But our table is in mod_stock schema.
      // We might need to select from "product_variations" and ensure schema is set or use "mod_stock.product_variations" if text mode?
      // Actually standard Supabase JS client usually targets 'public' unless .schema() is used.
      // Let's check how other hooks utilize schemas.
      .select(`
        *,
        lengths:product_variation_lengths(*)
      `)
      .eq("product_id", productId)
      .order("width", { ascending: true })
      .order("thickness", { ascending: true });

    // Supabase JS client with schema:
    // .schema('mod_stock').from('product_variations')...
    // But previous code used SQL or views.
    // Let's assume we need to use .from('product_variations') if it's exposed, but since it's in mod_stock, we definitely need .schema('mod_stock').
    
    // HOWEVER, referencing previous code:
    // const { data, error } = await supabase.from('vw_mod_stock_catalog_items')... uses views.
    // Explicit schema usage: supabase.schema('mod_stock').from(...)
    
    // Let's double check how to use schema with supabase client.
    // Usually: supabase.schema('mod_stock').from('product_variations') 
    
    // Wait, let's verify if 'product_variations' is accessible via API. RLS is on.
    
    // Let's adhere to using the schema explicitly to be safe.
    
    if (varError) throw varError;
    return variations as any as ProductVariation[];
  };

  // We need to use schema('mod_stock')
  const getTable = (table: string) => supabase.schema('mod_stock').from(table);

  const { data: variations = [], isLoading, error } = useQuery({
    queryKey,
    queryFn: async () => {
         if (!productId) return [];
         const { data, error } = await getTable('product_variations')
             .select('*, lengths:product_variation_lengths(*)')
             .eq('product_id', productId)
             .order('width', { ascending: true });
         
         if (error) throw error;
         return data as ProductVariation[];
    },
    enabled: !!productId,
  });

  const createVariation = useMutation({
    mutationFn: async (variation: CreateProductVariationDTO) => {
      const { data, error } = await getTable('product_variations')
        .insert(variation)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  const deleteVariation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await getTable('product_variations')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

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
    
  const updateVariation = useMutation({
      mutationFn: async ({ id, updates }: { id: string, updates: Partial<ProductVariation> }) => {
          const { error } = await getTable('product_variations')
              .update(updates)
              .eq('id', id);
          if (error) throw error;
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
