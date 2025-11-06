/**
 * Constantes de códigos de empresas do Grupo Barão
 * IMPORTANTE: Usar sempre estas constantes para evitar inconsistências
 */
export const COMPANY_CODES = {
  MADEIRAS: 'MADEIRAS',
  MOVEIS: 'MOVEIS',
} as const;

export type CompanyCode = typeof COMPANY_CODES[keyof typeof COMPANY_CODES];

/**
 * IDs das empresas (valores reais do banco)
 */
export const COMPANY_IDS = {
  MADEIRAS: 'ca5a72d0-55af-4367-bb99-255b2c43c580',
  MOVEIS: 'f7e8d9c0-1234-5678-9abc-def012345678',
} as const;

/**
 * Nomes de exibição das empresas
 */
export const COMPANY_NAMES = {
  MADEIRAS: 'Barão das Madeiras',
  MOVEIS: 'Barão dos Móveis',
} as const;
