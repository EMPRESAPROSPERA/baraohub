/**
 * Tipos para Processamento de Madeira
 * Baseado no ENUM do banco de dados
 */

export type ProductProcessingType = 
  | 'madeira_beneficiada'
  | 'madeira_serrada'
  | 'produto_acabado';

export const PRODUCT_PROCESSING_TYPES = [
  { value: 'madeira_beneficiada', label: 'Madeira Beneficiada' },
  { value: 'madeira_serrada', label: 'Madeira Serrada' },
  { value: 'produto_acabado', label: 'Produto Acabado' },
] as const;

export const PRODUCT_PROCESSING_TYPE_LABELS: Record<ProductProcessingType, string> = {
  madeira_beneficiada: 'Madeira Beneficiada',
  madeira_serrada: 'Madeira Serrada',
  produto_acabado: 'Produto Acabado',
} as const;

export interface ProductBySpecies {
  product_id: string;
  product_name: string;
  sku: string | null;
  description: string | null;
  unit_of_measure: string;
  price: number;
  processing_type: ProductProcessingType | null;
  hub_company_id: string;
  company_id: string;
  is_active: boolean;
  wood_essence: string | null;
  species_id: string;
  popular_name: string;
  scientific_name: string;
}
