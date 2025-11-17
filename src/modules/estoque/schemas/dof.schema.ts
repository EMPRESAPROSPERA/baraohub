import { z } from 'zod';
import { COLOR_TAGS } from '../types/dof.types';

const colorValues = COLOR_TAGS.map(c => c.value) as [string, ...string[]];

export const createDofLoteSchema = z.object({
  dof_number: z.string()
    .trim()
    .min(1, 'Número do DOF é obrigatório')
    .max(100, 'Número do DOF deve ter no máximo 100 caracteres'),
  
  color_tag: z.enum(colorValues, {
    required_error: 'Selecione uma cor para identificação',
  }),
  
  species_id: z.string().uuid('Selecione uma espécie válida').min(1, 'Espécie é obrigatória'),
  
  scientific_name: z.string().min(1, 'Nome científico é obrigatório'),
  
  product_processing_type: z.enum(['madeira_beneficiada', 'madeira_serrada', 'produto_acabado'], {
    required_error: 'Selecione o tipo de processamento',
  }),
  
  supplier_id: z.string().uuid().optional().or(z.literal('')),
  
  unit: z.literal('m3'),
  
  initial_quantity: z.number()
    .positive('Quantidade deve ser maior que zero')
    .min(0.01, 'Quantidade mínima é 0.01'),
  
  unit_price: z.number()
    .positive('Preço unitário deve ser maior que zero')
    .min(0.01, 'Preço unitário mínimo é 0.01'),
  
  total_price: z.number()
    .positive('Preço total deve ser maior que zero')
    .min(0.01, 'Preço total mínimo é 0.01'),
  
  entry_date: z.date({
    required_error: 'Data de entrada é obrigatória',
  }).refine(date => date <= new Date(), {
    message: 'Data de entrada não pode ser futura',
  }),
  
  notes: z.string().max(500, 'Observações devem ter no máximo 500 caracteres').optional(),
  
  // Arquivos obrigatórios
  dof_file_url: z.string().min(1, 'Anexo do DOF é obrigatório'),
  nota_fiscal_url: z.string().min(1, 'Anexo da Nota Fiscal é obrigatório'),
  romaneio_url: z.string().min(1, 'Anexo do Romaneio é obrigatório'),
});

export type CreateDofLoteFormData = z.infer<typeof createDofLoteSchema>;
