/**
 * Constantes de códigos de empresas do Grupo Barão
 * IMPORTANTE: Usar sempre estas constantes para evitar inconsistências
 */
export const COMPANY_CODES = {
  MADEIRAS: 'MADEIRAS',
  MOVEIS: 'MOVEIS',
} as const;

export type CompanyCode = typeof COMPANY_CODES[keyof typeof COMPANY_CODES];

const MADEIRAS_COMPANY_CODE_ALIASES = new Set([
  COMPANY_CODES.MADEIRAS,
  'MADEREIRA',
  'MAD',
  'LUMBER',
]);

export function normalizeCompanyCode(code?: string | null): string {
  return String(code || '').trim().toUpperCase();
}

export function isMoveisCompanyCode(code?: string | null): boolean {
  return normalizeCompanyCode(code) === COMPANY_CODES.MOVEIS;
}

export function isMadeirasCompanyCode(code?: string | null): boolean {
  return MADEIRAS_COMPANY_CODE_ALIASES.has(normalizeCompanyCode(code));
}

export function isMadeirasCompany(code?: string | null, companyId?: string | null): boolean {
  return isMadeirasCompanyCode(code) || companyId === COMPANY_IDS.MADEIRAS;
}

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
