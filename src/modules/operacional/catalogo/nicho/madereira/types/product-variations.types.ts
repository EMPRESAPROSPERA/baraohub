export interface ProductVariationLength {
  id: string;
  variation_id: string;
  length: number;
  created_at: string;
}

export interface ProductVariation {
  id: string;
  product_id: string;
  width: number;
  thickness: number;
  species_id?: string | null;
  sale_price?: number | null;
  cost_price?: number | null;
  stock: number;
  min_stock?: number | null;
  allow_dynamic_lengths: boolean;
  created_at: string;
  updated_at: string;
  lengths?: ProductVariationLength[]; // For UI convenience
}

export interface CreateProductVariationDTO {
  product_id?: string;
  width: number;
  thickness: number;
  species_id?: string | null;
  sale_price?: number | null;
  cost_price?: number | null;
  stock?: number;
  min_stock?: number | null;
  allow_dynamic_lengths?: boolean;
}

export interface CreateProductVariationLengthDTO {
  variation_id: string;
  length: number;
}
