// Constantes centralizadas para produtos de madeira

export const WOOD_ESSENCES = [
  "CAMBARA ROSA",
  "CEDRINHO",
  "CUMARU",
  "EUCALIPTO",
  "EUCALIPTO TRATADO",
  "GARAPEIRA",
  "ANGELIM",
  "PINUS"
] as const;

export const WOOD_TYPES = [
  "Caibro",
  "Viga", 
  "Prancha",
  "Quadrado",
  "Forro",
  "Deck",
  "Eucalipto Tratado",
  "Pinus"
] as const;

export const WOOD_CALIBERS = [
  "0,5", "1,0", "1,5", "2,0", "2,5", "3,0", "3,5", "4,0", 
  "4,5", "5,0", "5,5", "6,0", "6,5", "7,0", "7,5", "8,0", 
  "8,5", "9,0"
] as const;

export type WoodEssence = typeof WOOD_ESSENCES[number];
export type WoodType = typeof WOOD_TYPES[number];
export type WoodCaliber = typeof WOOD_CALIBERS[number];

// Unidades de medida para produtos
export const UNIT_OF_MEASURE = {
  UN: 'un',      // Peça/Unidade
  M2: 'm2',      // Metro Quadrado (Deck, Forro)
  M3: 'm3',      // Metro Cúbico (Vigas, Caibros, Pranchas)
  M: 'm'         // Metro Linear
} as const;

export type UnitOfMeasure = typeof UNIT_OF_MEASURE[keyof typeof UNIT_OF_MEASURE];

// Mapeamento de tipos de madeira para unidade de medida padrão
export const WOOD_TYPE_TO_UNIT: Record<string, UnitOfMeasure> = {
  "Deck": UNIT_OF_MEASURE.M2,
  "Forro": UNIT_OF_MEASURE.M2,
  "Viga": UNIT_OF_MEASURE.M3,
  "Caibro": UNIT_OF_MEASURE.M3,
  "Prancha": UNIT_OF_MEASURE.M3,
  "Quadrado": UNIT_OF_MEASURE.M3,
  "Eucalipto Tratado": UNIT_OF_MEASURE.UN,
  "Pinus": UNIT_OF_MEASURE.UN
};

