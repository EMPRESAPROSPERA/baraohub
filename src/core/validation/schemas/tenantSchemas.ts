import { z } from 'zod';
import { baseEntitySchema } from './baseSchemas';

/**
 * Schema para TenantEntity
 */
export const tenantEntitySchema = baseEntitySchema.extend({
  hub_company_id: z.string().uuid('Company ID deve ser um UUID válido').optional(),
  hub_unit_id: z.string().uuid('Unit ID deve ser um UUID válido').optional(),
  company_id: z.string().uuid('Company ID (legacy) deve ser um UUID válido').optional()
});

/**
 * Schema para AuditableEntity
 */
export const auditableEntitySchema = tenantEntitySchema.extend({
  created_by: z.string().uuid().optional(),
  updated_by: z.string().uuid().optional(),
  deleted_at: z.coerce.date().optional(),
  deleted_by: z.string().uuid().optional()
});

/**
 * Schema para criar TenantEntity (sem campos auto-gerados)
 */
export const createTenantEntitySchema = tenantEntitySchema.omit({
  id: true,
  created_at: true,
  updated_at: true
});

/**
 * Schema para atualizar TenantEntity
 */
export const updateTenantEntitySchema = createTenantEntitySchema.partial();
