import { z } from 'zod';

/**
 * Schema para BaseEntity
 */
export const baseEntitySchema = z.object({
  id: z.string().uuid('ID deve ser um UUID válido'),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

/**
 * Schema para criar BaseEntity (sem campos auto-gerados)
 */
export const createBaseEntitySchema = baseEntitySchema.omit({
  id: true,
  created_at: true,
  updated_at: true
});

/**
 * Schema para atualizar BaseEntity
 */
export const updateBaseEntitySchema = createBaseEntitySchema.partial();
