import { z } from 'zod';
import { COLOR_TAGS } from '../types/dof.types';

const colorValues = COLOR_TAGS.map(c => c.value) as [string, ...string[]];

export const createDofLoteSchema = z.object({
  dof_number: z.string()
    .trim()
    .max(100, 'Número do DOF deve ter no máximo 100 caracteres')
    .optional()
    .or(z.literal('')),
  
  color_tag: z.enum(colorValues).optional(),
  
  species_id: z.string().uuid().optional().or(z.literal('')),
  
  scientific_name: z.string().optional().or(z.literal('')),
  
  product_processing_type: z.enum(['madeira_beneficiada', 'madeira_serrada', 'produto_acabado']).optional(),
  
  supplier_id: z.string().uuid().optional().or(z.literal('')),
  
  unit: z.literal('m3'),
  
  initial_quantity: z.number().optional().or(z.literal(0)),
  
  unit_price: z.number().optional().or(z.literal(0)),
  
  total_price: z.number().optional().or(z.literal(0)),
  
  entry_date: z.date().optional(),
  
  notes: z.string().max(500, 'Observações devem ter no máximo 500 caracteres').optional(),
  
  // Arquivos opcionais
  dof_file_url: z.string().optional().or(z.literal('')),
  nota_fiscal_url: z.string().optional().or(z.literal('')),
  romaneio_url: z.string().optional().or(z.literal('')),
});

export type CreateDofLoteFormData = z.infer<typeof createDofLoteSchema>;
