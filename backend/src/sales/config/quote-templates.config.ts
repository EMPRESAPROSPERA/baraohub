import { QuoteTemplate } from '../enums/quote-template.enum';

/**
 * Quote template configuration
 * Defines default values for each quote template type
 */
export interface QuoteTemplateConfig {
  template: QuoteTemplate;
  name: string;
  description: string;
  defaultPaymentTerms: number; // in days
  defaultDiscount: number; // percentage 0-100
  defaultTax: number; // percentage 0-100
  maxItems: number; // maximum line items
  requiresSignature: boolean;
  requiresAdvancePayment: boolean;
  allowCustomTerms: boolean;
}

export const QUOTE_TEMPLATES_CONFIG: Record<
  QuoteTemplate,
  QuoteTemplateConfig
> = {
  [QuoteTemplate.PADRAO]: {
    template: QuoteTemplate.PADRAO,
    name: 'Padrão',
    description: 'Proposta padrão com termos normais',
    defaultPaymentTerms: 30, // 30 dias
    defaultDiscount: 0, // 0%
    defaultTax: 0, // 0% (tax calculated per item)
    maxItems: 999,
    requiresSignature: false,
    requiresAdvancePayment: false,
    allowCustomTerms: true,
  },

  [QuoteTemplate.EXPRESS]: {
    template: QuoteTemplate.EXPRESS,
    name: 'Express',
    description: 'Proposta rápida com desconto de 5%',
    defaultPaymentTerms: 7, // 7 dias
    defaultDiscount: 5, // 5%
    defaultTax: 0,
    maxItems: 50,
    requiresSignature: true,
    requiresAdvancePayment: false,
    allowCustomTerms: false,
  },

  [QuoteTemplate.PROJETO]: {
    template: QuoteTemplate.PROJETO,
    name: 'Projeto',
    description: 'Proposta para projetos grandes com desconto de 10%',
    defaultPaymentTerms: 60, // 60 dias
    defaultDiscount: 10, // 10%
    defaultTax: 0,
    maxItems: 999,
    requiresSignature: true,
    requiresAdvancePayment: true,
    allowCustomTerms: true,
  },

  [QuoteTemplate.REVENDA]: {
    template: QuoteTemplate.REVENDA,
    name: 'Revenda',
    description: 'Proposta para revendedores com desconto de 15%',
    defaultPaymentTerms: 15, // 15 dias
    defaultDiscount: 15, // 15%
    defaultTax: 0,
    maxItems: 999,
    requiresSignature: false,
    requiresAdvancePayment: false,
    allowCustomTerms: false,
  },
};

/**
 * Get template configuration by template type
 */
export function getQuoteTemplateConfig(
  template: QuoteTemplate,
): QuoteTemplateConfig {
  const config = QUOTE_TEMPLATES_CONFIG[template];

  if (!config) {
    throw new Error(`Unknown quote template: ${template}`);
  }

  return config;
}

/**
 * Get all available templates
 */
export function getAllQuoteTemplates(): QuoteTemplateConfig[] {
  return Object.values(QUOTE_TEMPLATES_CONFIG);
}

/**
 * Get template by name (case-insensitive)
 */
export function getQuoteTemplateByName(
  name: string,
): QuoteTemplateConfig | null {
  const found = Object.values(QUOTE_TEMPLATES_CONFIG).find(
    (config) => config.name.toLowerCase() === name.toLowerCase(),
  );
  return found || null;
}
