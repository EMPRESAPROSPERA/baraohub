// Constantes de unidades de medida para produtos

export const UNITS_OF_MEASURE = {
  UN: 'un',
  KG: 'kg',
  G: 'g',
  T: 't',
  M: 'm',
  M2: 'm2',
  M3: 'm3',
  CM: 'cm',
  L: 'l',
  ML: 'ml',
  ROLO: 'rolo',
  CAIXA: 'caixa',
  PACOTE: 'pacote',
  BARRA: 'barra',
  SACO: 'saco'
} as const;

export type UnitOfMeasure = typeof UNITS_OF_MEASURE[keyof typeof UNITS_OF_MEASURE];

export const UNIT_LABELS: Record<UnitOfMeasure, string> = {
  'un': 'Unidade/Peça',
  'kg': 'Quilograma',
  'g': 'Grama',
  't': 'Tonelada',
  'm': 'Metro Linear',
  'm2': 'Metro Quadrado',
  'm3': 'Metro Cúbico',
  'cm': 'Centímetro',
  'l': 'Litro',
  'ml': 'Mililitro',
  'rolo': 'Rolo',
  'caixa': 'Caixa',
  'pacote': 'Pacote',
  'barra': 'Barra',
  'saco': 'Saco'
};

// Unidades que aceitam valores decimais
export const DECIMAL_UNITS: UnitOfMeasure[] = ['kg', 'g', 't', 'm', 'm2', 'm3', 'cm', 'l', 'ml'];

// Unidades discretas (apenas inteiros)
export const INTEGER_UNITS: UnitOfMeasure[] = ['un', 'rolo', 'caixa', 'pacote', 'barra', 'saco'];
