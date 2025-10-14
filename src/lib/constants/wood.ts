// Constantes centralizadas para produtos de madeira

export const WOOD_ESSENCES = [
  "Cambará",
  "Garapeira", 
  "Cedrinho",
  "Pinus",
  "Eucalipto",
  "Peroba",
  "Cambara Rosa",
  "Cumaru"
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
