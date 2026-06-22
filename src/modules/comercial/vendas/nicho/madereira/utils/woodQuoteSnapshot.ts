export const WOOD_QUOTE_SNAPSHOT_VERSION = 1 as const;

export type WoodCalculationStatus =
  | 'calculated'
  | 'not_applicable'
  | 'pending_conversion';

export interface WoodQuoteBeneficiation {
  code: string;
  label: string;
  percentage: number;
  amount: number;
}

export interface WoodQuoteCalcSnapshot {
  schema_version: typeof WOOD_QUOTE_SNAPSHOT_VERSION;
  product_id: string | null;
  product_code: string | null;
  product_name: string;
  is_custom_manual: boolean;
  is_wood: boolean;
  dof_required: boolean;
  commercial_unit: string;
  stock_unit: string | null;
  quantity: number;
  pieces: number | null;
  dimensions: {
    length_m: number | null;
    width_cm: number | null;
    thickness_cm: number | null;
  };
  volume_m3: number | null;
  base_unit_price: number;
  final_unit_price: number;
  line_total: number;
  calculation: {
    formula_id: string | null;
    formula_version: number | null;
    status: WoodCalculationStatus;
  };
  beneficiations: WoodQuoteBeneficiation[];
}

type UnknownRecord = Record<string, unknown>;

const asRecord = (value: unknown): UnknownRecord =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};

const nullableString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value : null;

const finiteNumber = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const nullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const hasOwn = (record: UnknownRecord, key: string): boolean =>
  Object.prototype.hasOwnProperty.call(record, key);

const assertRequiredKeys = (
  record: UnknownRecord,
  keys: string[],
  context: string,
): void => {
  const missing = keys.filter((key) => !hasOwn(record, key));
  if (missing.length > 0) {
    throw new Error(`calc_snapshot Madeiras inválido: ${context} ausente(s): ${missing.join(', ')}.`);
  }
};

const assertBoolean = (value: unknown, field: string): void => {
  if (typeof value !== 'boolean') {
    throw new Error(`calc_snapshot Madeiras inválido: ${field} deve ser boolean.`);
  }
};

const assertFiniteNumber = (value: unknown, field: string): void => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`calc_snapshot Madeiras inválido: ${field} deve ser número finito.`);
  }
};

const assertNullableNumber = (value: unknown, field: string): void => {
  if (value !== null) assertFiniteNumber(value, field);
};

const assertNullableString = (value: unknown, field: string): void => {
  if (value !== null && typeof value !== 'string') {
    throw new Error(`calc_snapshot Madeiras inválido: ${field} deve ser string ou null.`);
  }
};

const isPositiveDimension = (value: unknown): boolean => {
  const dimension = nullableNumber(value);
  return dimension !== null && dimension > 0;
};

const hasCompleteDimensionalData = (source: UnknownRecord): boolean =>
  isPositiveDimension(source.length_m ?? source.selectedLength ?? source.length)
  && isPositiveDimension(source.width_cm ?? source.width)
  && isPositiveDimension(source.thickness_cm ?? source.thickness ?? source.height);

const normalizeBeneficiations = (item: UnknownRecord): WoodQuoteBeneficiation[] => {
  const raw = Array.isArray(item.beneficiations) ? item.beneficiations : [];
  const result = raw.map((entry) => {
    const benefit = asRecord(entry);
    return {
      code: String(benefit.code || ''),
      label: String(benefit.label || ''),
      percentage: finiteNumber(benefit.percentage),
      amount: finiteNumber(benefit.amount),
    };
  }).filter((entry) => entry.code && entry.label);

  if (item.isPlaned && !result.some((entry) => entry.code === 'planed')) {
    const percentage = finiteNumber(item.planingSurchargePercent);
    const basePrice = finiteNumber(item.basePrice ?? item.price ?? item.unit_price);
    result.push({
      code: 'planed',
      label: 'Aparelhado',
      percentage,
      amount: Number((basePrice * percentage / 100).toFixed(2)),
    });
  }

  return result;
};

export function serializeWoodQuoteItem(item: unknown): WoodQuoteCalcSnapshot {
  const source = asRecord(item);
  const existingCalculation = asRecord(
    source.calculation ?? asRecord(source.calc_snapshot).calculation,
  );
  const isWood = source.is_wood === true;
  const commercialUnit = String(source.commercial_unit || source.unit || 'UN');
  const normalizedUnit = commercialUnit.toLowerCase();
  const requiresCommercialConversion = normalizedUnit === 'm2' || normalizedUnit === 'ml';
  const quantity = finiteNumber(source.quantity, 1);
  const pieces = source.is_wood === true
    ? nullableNumber(source.pieces) ?? (hasCompleteDimensionalData(source) ? quantity : null)
    : null;
  const volume = isWood ? nullableNumber(source.volume_m3 ?? source.line_m3) : null;
  const finalUnitPrice = finiteNumber(source.final_unit_price ?? source.price ?? source.unit_price);
  const existingStatus = String(existingCalculation.status || '');
  const calculationStatus: WoodCalculationStatus = [
    'calculated',
    'not_applicable',
    'pending_conversion',
  ].includes(existingStatus)
    ? existingStatus as WoodCalculationStatus
    : !isWood
      ? 'not_applicable'
      : volume !== null && !requiresCommercialConversion
        ? 'calculated'
        : 'pending_conversion';

  return {
    schema_version: WOOD_QUOTE_SNAPSHOT_VERSION,
    product_id: nullableString(source.product_id ?? source.productId ?? source.id),
    product_code: nullableString(source.product_code ?? source.code ?? source.sku),
    product_name: String(source.product_name || source.productName || source.name || 'Produto sem nome'),
    is_custom_manual: source.is_custom_manual === true,
    is_wood: isWood,
    dof_required: isWood && source.dof_required === true,
    commercial_unit: commercialUnit,
    stock_unit: nullableString(source.stock_unit),
    quantity,
    pieces,
    dimensions: {
      length_m: nullableNumber(source.length_m ?? source.selectedLength ?? source.length),
      width_cm: nullableNumber(source.width_cm ?? source.width),
      thickness_cm: nullableNumber(source.thickness_cm ?? source.thickness ?? source.height),
    },
    volume_m3: volume,
    base_unit_price: finiteNumber(source.base_unit_price ?? source.basePrice ?? finalUnitPrice),
    final_unit_price: finalUnitPrice,
    line_total: finiteNumber(source.line_total ?? source.total ?? source.total_price, quantity * finalUnitPrice),
    calculation: {
      formula_id: nullableString(source.formula_id ?? existingCalculation.formula_id),
      formula_version: nullableNumber(source.formula_version ?? existingCalculation.formula_version),
      status: calculationStatus,
    },
    beneficiations: normalizeBeneficiations(source),
  };
}

export function parseWoodQuoteSnapshot(value: unknown): WoodQuoteCalcSnapshot {
  const snapshot = asRecord(value);
  if (!snapshot.schema_version) {
    throw new Error('calc_snapshot Madeiras inválido: schema_version ausente.');
  }
  if (snapshot.schema_version !== WOOD_QUOTE_SNAPSHOT_VERSION) {
    throw new Error(`calc_snapshot Madeiras possui versão desconhecida: ${String(snapshot.schema_version)}.`);
  }

  assertRequiredKeys(snapshot, [
    'product_id',
    'product_code',
    'product_name',
    'is_custom_manual',
    'is_wood',
    'dof_required',
    'commercial_unit',
    'stock_unit',
    'quantity',
    'pieces',
    'dimensions',
    'volume_m3',
    'base_unit_price',
    'final_unit_price',
    'line_total',
    'calculation',
    'beneficiations',
  ], 'campo obrigatório');

  const dimensions = asRecord(snapshot.dimensions);
  const calculation = asRecord(snapshot.calculation);
  assertRequiredKeys(dimensions, ['length_m', 'width_cm', 'thickness_cm'], 'dimensions');
  assertRequiredKeys(calculation, ['formula_id', 'formula_version', 'status'], 'calculation');
  assertNullableString(snapshot.product_id, 'product_id');
  assertNullableString(snapshot.product_code, 'product_code');
  if (typeof snapshot.product_name !== 'string' || !snapshot.product_name.trim()) {
    throw new Error('calc_snapshot Madeiras inválido: product_name deve ser string não vazia.');
  }
  assertBoolean(snapshot.is_custom_manual, 'is_custom_manual');
  assertBoolean(snapshot.is_wood, 'is_wood');
  assertBoolean(snapshot.dof_required, 'dof_required');
  if (snapshot.is_wood === false && snapshot.dof_required === true) {
    throw new Error('calc_snapshot Madeiras inválido: produto comum não pode exigir DOF.');
  }
  if (typeof snapshot.commercial_unit !== 'string' || !snapshot.commercial_unit.trim()) {
    throw new Error('calc_snapshot Madeiras inválido: commercial_unit deve ser string não vazia.');
  }
  assertNullableString(snapshot.stock_unit, 'stock_unit');
  assertFiniteNumber(snapshot.quantity, 'quantity');
  assertNullableNumber(snapshot.pieces, 'pieces');
  assertNullableNumber(dimensions.length_m, 'dimensions.length_m');
  assertNullableNumber(dimensions.width_cm, 'dimensions.width_cm');
  assertNullableNumber(dimensions.thickness_cm, 'dimensions.thickness_cm');
  assertNullableNumber(snapshot.volume_m3, 'volume_m3');
  if (snapshot.is_wood === false && (snapshot.pieces !== null || snapshot.volume_m3 !== null)) {
    throw new Error('calc_snapshot Madeiras inválido: produto comum não pode possuir pieces ou volume_m3.');
  }
  assertFiniteNumber(snapshot.base_unit_price, 'base_unit_price');
  assertFiniteNumber(snapshot.final_unit_price, 'final_unit_price');
  assertFiniteNumber(snapshot.line_total, 'line_total');
  assertNullableString(calculation.formula_id, 'calculation.formula_id');
  assertNullableNumber(calculation.formula_version, 'calculation.formula_version');
  if (!Array.isArray(snapshot.beneficiations)) {
    throw new Error('calc_snapshot Madeiras inválido: beneficiations deve ser lista.');
  }
  snapshot.beneficiations.forEach((entry, index) => {
    const benefit = asRecord(entry);
    assertRequiredKeys(benefit, ['code', 'label', 'percentage', 'amount'], `beneficiations[${index}]`);
    if (typeof benefit.code !== 'string' || !benefit.code.trim()) {
      throw new Error(`calc_snapshot Madeiras inválido: beneficiations[${index}].code inválido.`);
    }
    if (typeof benefit.label !== 'string' || !benefit.label.trim()) {
      throw new Error(`calc_snapshot Madeiras inválido: beneficiations[${index}].label inválido.`);
    }
    assertFiniteNumber(benefit.percentage, `beneficiations[${index}].percentage`);
    assertFiniteNumber(benefit.amount, `beneficiations[${index}].amount`);
  });
  const status = calculation.status;
  if (!['calculated', 'not_applicable', 'pending_conversion'].includes(String(status))) {
    throw new Error('calc_snapshot Madeiras inválido: calculation.status inválido.');
  }

  return {
    schema_version: WOOD_QUOTE_SNAPSHOT_VERSION,
    product_id: nullableString(snapshot.product_id),
    product_code: nullableString(snapshot.product_code),
    product_name: String(snapshot.product_name || ''),
    is_custom_manual: snapshot.is_custom_manual === true,
    is_wood: snapshot.is_wood === true,
    dof_required: snapshot.is_wood === true && snapshot.dof_required === true,
    commercial_unit: String(snapshot.commercial_unit || 'UN'),
    stock_unit: nullableString(snapshot.stock_unit),
    quantity: finiteNumber(snapshot.quantity, 1),
    pieces: nullableNumber(snapshot.pieces),
    dimensions: {
      length_m: nullableNumber(dimensions.length_m),
      width_cm: nullableNumber(dimensions.width_cm),
      thickness_cm: nullableNumber(dimensions.thickness_cm),
    },
    volume_m3: snapshot.is_wood === true ? nullableNumber(snapshot.volume_m3) : null,
    base_unit_price: finiteNumber(snapshot.base_unit_price),
    final_unit_price: finiteNumber(snapshot.final_unit_price),
    line_total: finiteNumber(snapshot.line_total),
    calculation: {
      formula_id: nullableString(calculation.formula_id),
      formula_version: nullableNumber(calculation.formula_version),
      status: status as WoodCalculationStatus,
    },
    beneficiations: normalizeBeneficiations(snapshot),
  };
}

export function rehydrateWoodQuoteItem(item: unknown): UnknownRecord {
  const source = asRecord(item);
  const rawSnapshot = asRecord(source.calc_snapshot);
  let snapshot: WoodQuoteCalcSnapshot;

  if (rawSnapshot.schema_version === WOOD_QUOTE_SNAPSHOT_VERSION) {
    snapshot = parseWoodQuoteSnapshot(rawSnapshot);
  } else if (
    !rawSnapshot.schema_version
    && (typeof source.is_wood === 'boolean' || typeof rawSnapshot.is_wood === 'boolean')
  ) {
    snapshot = serializeWoodQuoteItem({
      ...rawSnapshot,
      ...source,
      calc_snapshot: undefined,
    });
  } else if (!rawSnapshot.schema_version) {
    throw new Error(
      'Orçamento Madeiras legado sem classificação segura. Reabertura bloqueada para evitar perda de dados.',
    );
  } else {
    snapshot = parseWoodQuoteSnapshot(rawSnapshot);
  }

  return {
    ...source,
    id: source.product_id || snapshot.product_id || source.id,
    productId: source.product_id || snapshot.product_id,
    product_id: source.product_id || snapshot.product_id,
    name: source.product_name || snapshot.product_name,
    productName: source.product_name || snapshot.product_name,
    product_name: source.product_name || snapshot.product_name,
    product_code: source.product_code || snapshot.product_code,
    quantity: snapshot.quantity,
    price: snapshot.final_unit_price,
    unit_price: snapshot.final_unit_price,
    total: snapshot.line_total,
    total_price: snapshot.line_total,
    unit: snapshot.commercial_unit,
    commercial_unit: snapshot.commercial_unit,
    stock_unit: snapshot.stock_unit,
    pieces: snapshot.pieces,
    length: snapshot.dimensions.length_m,
    selectedLength: snapshot.dimensions.length_m,
    width: snapshot.dimensions.width_cm,
    thickness: snapshot.dimensions.thickness_cm,
    height: snapshot.dimensions.thickness_cm,
    volume_m3: snapshot.volume_m3,
    essence: source.essence,
    caliber: source.caliber,
    categoryName: source.categoryName ?? source.category,
    dof_lote_id: source.dof_lote_id,
    dof_lote: source.dof_lote,
    dof_number: source.dof_number,
    dof_color_tag: source.dof_color_tag,
    basePrice: snapshot.base_unit_price,
    base_unit_price: snapshot.base_unit_price,
    is_custom_manual: snapshot.is_custom_manual,
    is_wood: snapshot.is_wood,
    dof_required: snapshot.dof_required,
    beneficiations: snapshot.beneficiations,
    calculation: snapshot.calculation,
    formula_id: snapshot.calculation.formula_id,
    formula_version: snapshot.calculation.formula_version,
    calc_snapshot: snapshot,
  };
}
