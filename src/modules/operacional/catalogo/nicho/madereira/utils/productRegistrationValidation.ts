export const BARAO_MADEIRAS_HUB_COMPANY_ID = 'ca5a72d0-55af-4367-bb99-255b2c43c580';
export const DEFAULT_DECK_THICKNESS_CM = 2;

export type ProductRegistrationStatus = 'draft' | 'published' | string;

export interface ProductRegistrationContext {
  hubCompanyId?: string | null;
  companyCode?: string | null;
}

export interface ProductRegistrationValidationIssue {
  code: string;
  message: string;
}

export interface ProductRegistrationValidationResult {
  canPublish: boolean;
  errors: ProductRegistrationValidationIssue[];
  warnings: ProductRegistrationValidationIssue[];
  detectedKind: string;
}

type ProductPayload = Record<string, unknown>;

const MADEIRAS_COMPANY_CODES = new Set(['MADEIRAS', 'MAD']);
const M3_UNITS = new Set(['m3', 'm³', 'metro_cubico', 'metros_cubicos']);
const SHEET_UNITS = new Set(['chapa', 'chapas', 'sheet', 'pc', 'pç', 'peca', 'peça', 'un', 'und']);
const WOOD_OPERATIONAL_TYPES = [
  'VIGA',
  'CAIBRO',
  'PRANCHA',
  'TABUA',
  'TÁBUA',
  'SARRAFO',
  'RIPA',
  'RIPAO',
  'RIPÃO',
  'COLUNA',
  'POSTE',
  'TORA',
  'BATENTE',
  'FOLHA DE PORTA',
  'FOLHA PORTA',
];

export function isMadeirasGuardrailsEnabled(context?: ProductRegistrationContext): boolean {
  const hubCompanyId = normalizeString(context?.hubCompanyId);
  if (hubCompanyId === BARAO_MADEIRAS_HUB_COMPANY_ID) return true;

  const companyCode = normalizeString(context?.companyCode).toUpperCase();
  return MADEIRAS_COMPANY_CODES.has(companyCode);
}

export function validateMadeirasProductRegistration(
  input: ProductPayload,
  context?: ProductRegistrationContext
): ProductRegistrationValidationResult {
  const status = normalizeString(input.status) || 'published';
  const detectedKind = detectProductKind(input);
  const errors: ProductRegistrationValidationIssue[] = [];
  const warnings: ProductRegistrationValidationIssue[] = [];

  if (!isMadeirasGuardrailsEnabled(context) || status !== 'published') {
    return { canPublish: true, errors, warnings, detectedKind };
  }

  const isWood = input.is_wood === true || input.requires_dof === true;
  const dofRequired = input.dof_required === true || input.requires_dof === true;
  const unit = getPrimaryUnit(input);
  const usesM3 = isM3Unit(unit);
  const hasSpecies = hasValue(input.species_id) || hasValue(input.madeira_id);
  const hasDimensions = hasValidDimensions(input);
  const hasDirectLength = toNumber(input.length) > 0;
  const hasOperationalWoodType = hasWoodOperationalType(input);
  const hasPositiveStockQuantity = toNumber(input.stock_quantity ?? input.currentStock) > 0;
  const salePrice = toNumber(input.sale_price ?? input.sellPrice ?? input.price);

  if (!isWood && dofRequired) {
    errors.push(issue(
      'COMMON_WITH_DOF',
      'Produto comum não pode exigir DOF. Marque como madeira ou remova a exigência de DOF.'
    ));
  }

  if (!isWood && usesM3) {
    errors.push(issue(
      'COMMON_WITH_M3',
      'Produto comum não pode usar m³. Use uma unidade simples ou cadastre como madeira dimensional.'
    ));
  }

  if (detectedKind === 'wood_with_dof') {
    if (!isWood) {
      errors.push(issue('WOOD_DOF_NOT_WOOD', 'Madeira com DOF deve estar marcada como madeira.'));
    }
    if (!dofRequired) {
      errors.push(issue('WOOD_DOF_MISSING_FLAG', 'Madeira com DOF deve exigir DOF.'));
    }
    if (!hasSpecies) {
      errors.push(issue('WOOD_DOF_MISSING_SPECIES', 'Madeira com DOF exige espécie/essência.'));
    }
  }

  if (detectedKind === 'wood_without_dof') {
    if (!isWood) {
      errors.push(issue('WOOD_NO_DOF_NOT_WOOD', 'Madeira sem DOF deve estar marcada como madeira.'));
    }
    if (dofRequired) {
      errors.push(issue('WOOD_NO_DOF_WITH_DOF_FLAG', 'Madeira sem DOF não deve exigir DOF.'));
    }
    if (!hasSpecies) {
      errors.push(issue('WOOD_NO_DOF_MISSING_SPECIES', 'Madeira sem DOF exige espécie/essência para estoque dimensional.'));
    }
  }

  if (isWood && detectedKind !== 'deck' && detectedKind !== 'sheet_whole' && detectedKind !== 'sheet_fractional') {
    if (!hasOperationalWoodType) {
      errors.push(issue(
        'WOOD_MISSING_OPERATIONAL_TYPE',
        'Madeira dimensional exige tipo no nome: VIGA, CAIBRO, PRANCHA, TABUA, SARRAFO, RIPA, RIPAO, COLUNA, POSTE, TORA, BATENTE ou FOLHA DE PORTA.'
      ));
    }

    if (hasDirectLength) {
      errors.push(issue(
        'WOOD_MASTER_WITH_LENGTH',
        'Produto-mestre de madeira não deve ter comprimento fixo no cadastro. Informe comprimento apenas na entrada/saldo dimensional.'
      ));
    }
  }

  if (detectedKind === 'deck') {
    if (!isWood) {
      errors.push(issue('DECK_NOT_WOOD', 'Deck deve estar marcado como madeira.'));
    }
    if (!isM2Unit(unit)) {
      errors.push(issue('DECK_INVALID_UNIT', 'Deck deve usar unidade comercial m² para venda/orçamento.'));
    }
    if (!hasPositiveThickness(input)) {
      warnings.push(issue(
        'DECK_DEFAULT_THICKNESS_2CM',
        `Deck sem espessura/altura informada usará ${DEFAULT_DECK_THICKNESS_CM} cm para converter m² em m³ na baixa de estoque.`
      ));
    }
  }

  if (detectedKind === 'sheet_fractional') {
    errors.push(issue(
      'SHEET_FRACTIONAL_BLOCKED',
      'Chapa fracionada está bloqueada até sobra/fracionamento ser modelado.'
    ));
  }

  if (detectedKind === 'sheet_whole') {
    if (!hasDimensions) {
      errors.push(issue('SHEET_MISSING_DIMENSIONS', 'Chapa inteira exige dimensões válidas.'));
    }
    if (!SHEET_UNITS.has(unit) && !isM2Unit(unit)) {
      errors.push(issue('SHEET_INVALID_UNIT', 'Chapa inteira exige unidade de chapa, peça, unidade ou m².'));
    }
  }

  if (detectedKind === 'benefit') {
    errors.push(issue(
      'BENEFIT_AS_STOCK_BLOCKED',
      'Beneficiamento não pode ser cadastrado como estoque físico. Use acréscimo percentual vinculado à madeira.'
    ));
  }

  if (
    isWood &&
    detectedKind !== 'deck' &&
    detectedKind !== 'sheet_whole' &&
    detectedKind !== 'sheet_fractional' &&
    hasPositiveStockQuantity
  ) {
    errors.push(issue(
      'DIMENSIONAL_WOOD_STOCK_QUANTITY_BLOCKED',
      'Madeira dimensional não pode usar stock_quantity como fonte principal. Use saldos dimensionais/entrada de estoque.'
    ));
  }

  if (salePrice <= 0) {
    errors.push(issue(
      'MISSING_SALE_PRICE',
      'Produto publicado em Madeiras exige preço de venda maior que zero.'
    ));
  }

  return {
    canPublish: errors.length === 0,
    errors,
    warnings,
    detectedKind,
  };
}

export function formatProductRegistrationErrors(errors: ProductRegistrationValidationIssue[]): string {
  return errors.map((error) => error.message).join(' ');
}

function detectProductKind(input: ProductPayload): string {
  const explicitKind = normalizeString(
    input.product_kind ??
    input.productKind ??
    input.registration_kind ??
    input.registrationKind ??
    input.operational_type ??
    input.operationalType ??
    input.madeiras_product_type
  ).toLowerCase();

  if (explicitKind) {
    if (['madeira_com_dof', 'wood_with_dof'].includes(explicitKind)) return 'wood_with_dof';
    if (['madeira_sem_dof', 'wood_without_dof'].includes(explicitKind)) return 'wood_without_dof';
    if (['deck'].includes(explicitKind)) return 'deck';
    if (['chapa_fracionada', 'sheet_fractional'].includes(explicitKind)) return 'sheet_fractional';
    if (['chapa', 'chapa_inteira', 'sheet', 'sheet_whole'].includes(explicitKind)) return 'sheet_whole';
    if (['peca', 'peça', 'piece'].includes(explicitKind)) return 'piece';
    if (['beneficiamento', 'benefit', 'service_surcharge'].includes(explicitKind)) return 'benefit';
    if (['produto_comum', 'common', 'general'].includes(explicitKind)) return 'common';
  }

  const searchable = [
    input.name,
    input.category_name,
    input.categoryName,
    input.material,
    input.description,
  ].map((value) => normalizeString(value).toLowerCase()).join(' ');

  if (hasBooleanFlag(input, ['is_benefit', 'is_service_surcharge']) || /\b(aparelhad|lixad|beneficiament|plainad)\b/.test(searchable)) {
    return 'benefit';
  }
  if (hasBooleanFlag(input, ['is_fractional_sheet', 'fractional_sheet', 'allows_fractional_sale'])) {
    return 'sheet_fractional';
  }
  if (/\bdeck\b/.test(searchable)) return 'deck';
  if (/\b(chapa|compensado|mdf|osb)\b/.test(searchable)) return 'sheet_whole';
  if (input.is_wood === true || input.requires_dof === true) {
    return input.dof_required === true || input.requires_dof === true ? 'wood_with_dof' : 'wood_without_dof';
  }
  return 'common';
}

function getPrimaryUnit(input: ProductPayload): string {
  return normalizeString(
    input.uom_code ??
    input.uom ??
    input.unit_of_measure ??
    input.unit ??
    input.commercial_unit
  ).toLowerCase();
}

function hasValidDimensions(input: ProductPayload): boolean {
  const directLength = toNumber(input.length);
  const directWidth = toNumber(input.width);
  const directThickness = toNumber(input.thickness ?? input.height);
  if (directLength > 0 && directWidth > 0 && directThickness > 0) return true;

  const measurements = Array.isArray(input.measurements) ? input.measurements : [];
  return measurements.some((measurement) => {
    const row = measurement as ProductPayload;
    return (
      getMeasurementDimension(row, 1) > 0 &&
      getMeasurementDimension(row, 2) > 0 &&
      getMeasurementDimension(row, 3) > 0
    );
  });
}

function hasPositiveThickness(input: ProductPayload): boolean {
  if (toNumber(input.thickness ?? input.height) > 0) return true;

  const measurements = Array.isArray(input.measurements) ? input.measurements : [];
  return measurements.some((measurement) => {
    const row = measurement as ProductPayload;
    return toNumber(row.thickness ?? row.height ?? row.dim_3 ?? row.dim3 ?? row.dim_2 ?? row.dim2) > 0;
  });
}

function hasWoodOperationalType(input: ProductPayload): boolean {
  const searchable = [
    input.name,
    input.category_name,
    input.categoryName,
    input.material,
    input.description,
    input.sku,
    input.sku_readable,
  ].map((value) => normalizeForSearch(value)).join(' ');

  const paddedSearchable = ` ${searchable} `;
  return WOOD_OPERATIONAL_TYPES.some((type) => paddedSearchable.includes(` ${normalizeForSearch(type)} `));
}

function getMeasurementDimension(row: ProductPayload, index: 1 | 2 | 3): number {
  return toNumber(row[`dim_${index}`] ?? row[`dim${index}`]);
}

function isM3Unit(unit: string): boolean {
  return M3_UNITS.has(unit);
}

function isM2Unit(unit: string): boolean {
  return ['m2', 'm²', 'metro_quadrado', 'metros_quadrados'].includes(unit);
}

function hasBooleanFlag(input: ProductPayload, keys: string[]): boolean {
  return keys.some((key) => input[key] === true);
}

function hasValue(value: unknown): boolean {
  return value !== undefined && value !== null && normalizeString(value) !== '' && normalizeString(value) !== 'none';
}

function normalizeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeForSearch(value: unknown): string {
  return normalizeString(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const normalized = value
      .replace(/\s/g, '')
      .replace(/[^\d,.-]/g, '')
      .replace(/\.(?=\d{3}(?:\D|$))/g, '')
      .replace(',', '.');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function issue(code: string, message: string): ProductRegistrationValidationIssue {
  return { code, message };
}
