import { BadRequestException } from '@nestjs/common';

export type MeasurementItemDto = {
  role: 'PRICING' | 'STOCK' | 'LOGISTICS';
  metric: 'DEFAULT' | 'WEIGHT' | 'VOLUME' | 'OTHER';
  schemaId?: string | null;
  uomCode: string; // Unit code
  dim1?: number | null;
  dim2?: number | null;
  dim3?: number | null;
};

export type ValidateCatalogItemInput = {
  hubCompanyId: string;

  // Identificação do item
  categoryId: string;
  status?: string; // draft | published
  baseMaterialId?: string | null;
  commercialUomCode?: string | null; // LEGADO: usado para retrocompatibilidade ou validação simples

  // NOVO: Lista de medições por papel
  measurements?: MeasurementItemDto[];

  is_wood?: boolean;

  // Opcional: composição futura (SKU Materials)
  composition?: Array<{
    materialId: string;
    role: 'primary' | 'structure' | 'finish' | 'upholstery' | 'component';
    percentage?: number | null;
    quantity?: number | null;
  }>;
};

export type CatalogValidationResult = {
  ok: true;
  effectiveAllowedMaterialIds: string[]; // para UX / debug
  effectiveAllowedUnitIds: string[]; // Codes
};

export class CatalogValidationError extends BadRequestException {
  constructor(
    public code:
      | 'CATEGORY_NOT_FOUND'
      | 'CATEGORY_TENANT_MISMATCH'
      | 'MATERIAL_NOT_ALLOWED'
      | 'UNIT_NOT_ALLOWED'
      | 'INVALID_COMPOSITION'
      | 'MISSING_PRICING_ROLE'
      | 'DUPLICATE_ROLE'
      | 'INVALID_DIMENSIONS'
      | 'SCHEMA_NOT_FOUND'
      | 'METRIC_REQUIRED'
      | 'UNIT_NOT_ALLOWED_BY_SCHEMA'
      | 'UNKNOWN',
    message: string,
    public meta?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'CatalogValidationError';
  }
}
