// Constantes de unidades de medida para produtos

export const UNITS_OF_MEASURE = {
  UN: 'un',
  KG: 'kg',
  M: 'm',
  M2: 'm2',
  M3: 'm3'
} as const;

export type UnitOfMeasure = typeof UNITS_OF_MEASURE[keyof typeof UNITS_OF_MEASURE];

export const UNIT_LABELS: Record<UnitOfMeasure, string> = {
  'un': 'Unidade/Peça',
  'kg': 'Quilograma',
  'm': 'Metro Linear',
  'm2': 'Metro Quadrado',
  'm3': 'Metro Cúbico'
};

// Unidades que aceitam valores decimais
export const DECIMAL_UNITS: UnitOfMeasure[] = ['kg', 'm', 'm2', 'm3'];

// Unidades discretas (apenas inteiros)
export const INTEGER_UNITS: UnitOfMeasure[] = ['un'];
