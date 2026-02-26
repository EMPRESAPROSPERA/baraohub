/**
 * Units of Measurement Configuration Types
 * Para gerenciar unidades de medida por tipo de material
 */

export interface UnitsConfig {
  id: string;
  material_type: string;
  name: string;
  default_unit: string;
  allowed_units: string[];
  conversion_factors: Record<string, number>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  hub_company_id: string;
}

export interface CreateUnitsConfigDTO {
  material_type: string;
  name: string;
  default_unit: string;
  allowed_units: string[];
  conversion_factors: Record<string, number>;
  is_active?: boolean;
}

export interface UpdateUnitsConfigDTO {
  name?: string;
  default_unit?: string;
  allowed_units?: string[];
  conversion_factors?: Record<string, number>;
  is_active?: boolean;
}

export interface UnitsConfigResponse {
  data: UnitsConfig[];
  meta: {
    total: number;
    company: string;
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  config?: UnitsConfig;
}

export interface ConversionResult {
  success: boolean;
  value?: number;
  error?: string;
}
