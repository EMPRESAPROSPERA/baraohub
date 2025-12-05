import { z } from 'zod';
import { COLOR_TAGS } from '../types/dof.types';

const colorValues = COLOR_TAGS.map(c => c.value) as [string, ...string[]];

export const createDofLoteSchema = z.object({
  dof_number: z.string()
    .trim()
    .min(1, 'Número do DOF é obrigatório')
    .max(100, 'Número do DOF deve ter no máximo 100 caracteres'),
  
  color_tag: z.enum(colorValues, {
    errorMap: () => ({ message: 'Cor de identificação é obrigatória' })
  }),
  
  species_id: z.string()
    .uuid('ID da espécie inválido')
    .min(1, 'Espécie é obrigatória'),
  
  scientific_name: z.string().optional().or(z.literal('')),
  
  product_processing_type: z.enum(['madeira_beneficiada', 'madeira_serrada', 'produto_acabado'], {
    errorMap: () => ({ message: 'Tipo de processamento é obrigatório' })
  }),
  
  supplier_id: z.string().uuid().optional().or(z.literal('')),
  
  unit: z.literal('m3'),
  
  initial_quantity: z.number()
    .min(0.01, 'Quantidade deve ser maior que zero')
    .refine(val => !isNaN(val), 'Quantidade é obrigatória'),
  
  unit_price: z.number()
    .min(0, 'Preço unitário não pode ser negativo')
    .refine(val => !isNaN(val), 'Preço unitário é obrigatório'),
  
  total_price: z.number()
    .min(0, 'Preço total não pode ser negativo')
    .refine(val => !isNaN(val), 'Preço total é obrigatório'),
  
  entry_date: z.union([
    z.date({
      required_error: 'Data de entrada é obrigatória',
      invalid_type_error: 'Data de entrada inválida'
    }),
    z.string().refine(
      (val) => !isNaN(Date.parse(val)),
      { message: 'Data de entrada inválida' }
    )
  ]).transform((val) => val instanceof Date ? val : new Date(val)),
  
  notes: z.string().max(500, 'Observações devem ter no máximo 500 caracteres').optional(),
  
  // Arquivos obrigatórios
  dof_file_url: z.string()
    .min(1, 'Arquivo DOF é obrigatório')
    .url('URL do arquivo DOF inválida'),
  
  nota_fiscal_url: z.string()
    .min(1, 'Nota Fiscal é obrigatória')
    .url('URL da Nota Fiscal inválida'),
  
  romaneio_url: z.string()
    .min(1, 'Romaneio é obrigatório')
    .url('URL do Romaneio inválida'),
});

export type CreateDofLoteFormData = z.infer<typeof createDofLoteSchema>;
