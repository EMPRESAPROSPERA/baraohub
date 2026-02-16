
export type ValidateCatalogItemInput = {
  hubCompanyId: string;

  // Identificação do item
  categoryId: string;
  baseMaterialId?: string | null;
  commercialUomCode?: string | null; // unidade comercial escolhida (Code, string)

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

export class CatalogValidationError extends Error {
  constructor(
    public code:
      | 'CATEGORY_NOT_FOUND'
      | 'CATEGORY_TENANT_MISMATCH'
      | 'MATERIAL_NOT_ALLOWED'
      | 'UNIT_NOT_ALLOWED'
      | 'INVALID_COMPOSITION'
      | 'UNKNOWN',
    message: string,
    public meta?: Record<string, any>,
  ) {
    super(message);
    this.name = 'CatalogValidationError';
  }
}
