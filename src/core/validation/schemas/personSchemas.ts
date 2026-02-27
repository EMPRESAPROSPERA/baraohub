import { z } from 'zod';
import { auditableEntitySchema } from './tenantSchemas';
import { 
  validateCEP, 
  validateCPFCNPJ, 
  validatePhone, 
  validateUF 
} from '../validators/brazilianValidators';

/**
 * Schema para PersonEntity
 */
export const personEntitySchema = auditableEntitySchema.extend({
  // Identificação
  name: z.string()
    .min(3, 'Nome deve ter no mínimo 3 caracteres')
    .max(200, 'Nome deve ter no máximo 200 caracteres'),
  
  cpf_cnpj: z.string()
    .refine(validateCPFCNPJ, 'CPF/CNPJ inválido')
    .optional(),
  
  type: z.enum(['individual', 'company'], {
    errorMap: () => ({ message: 'Tipo deve ser "individual" ou "company"' })
  }),
  
  // Contato
  phone: z.string()
    .refine(validatePhone, 'Telefone inválido')
    .optional(),
  
  email: z.string()
    .email('Email inválido')
    .optional(),
  
  whatsapp: z.string()
    .refine(validatePhone, 'WhatsApp inválido')
    .optional(),
  
  // Endereço
  street: z.string().max(200).optional(),
  number: z.string().max(20).optional(),
  complement: z.string().max(100).optional(),
  neighborhood: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  
  state: z.string()
    .length(2, 'UF deve ter 2 caracteres')
    .refine(validateUF, 'UF inválida')
    .optional(),
  
  zip_code: z.string()
    .refine(validateCEP, 'CEP inválido')
    .optional(),
  
  country: z.string().max(100).optional().default('Brasil'),
  
  // Mídia
  avatar_url: z.string().url('URL inválida').optional(),
  
  // Status e Tags
  status: z.enum(['active', 'inactive', 'blocked'], {
    errorMap: () => ({ message: 'Status deve ser "active", "inactive" ou "blocked"' })
  }),
  
  tags: z.array(z.string()).optional(),
  
  // Observações
  notes: z.string().max(1000).optional()
});

/**
 * Schema para criar PersonEntity (sem campos auto-gerados)
 */
export const createPersonEntitySchema = personEntitySchema.omit({
  id: true,
  created_at: true,
  updated_at: true,
  created_by: true,
  updated_by: true,
  deleted_at: true,
  deleted_by: true
});

/**
 * Schema para atualizar PersonEntity
 */
export const updatePersonEntitySchema = createPersonEntitySchema.partial();

/**
 * Schema para endereço
 */
export const addressSchema = z.object({
  street: z.string().max(200).optional(),
  number: z.string().max(20).optional(),
  complement: z.string().max(100).optional(),
  neighborhood: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  state: z.string().length(2).refine(validateUF, 'UF inválida').optional(),
  zip_code: z.string().refine(validateCEP, 'CEP inválido').optional(),
  country: z.string().max(100).optional()
});

/**
 * Schema para contato
 */
export const contactSchema = z.object({
  phone: z.string().refine(validatePhone, 'Telefone inválido').optional(),
  email: z.string().email('Email inválido').optional(),
  whatsapp: z.string().refine(validatePhone, 'WhatsApp inválido').optional()
});
