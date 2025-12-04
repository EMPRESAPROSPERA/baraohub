import { BaseEntity } from './BaseEntity';

/**
 * Interface para entidades com multi-tenancy
 * 90% das tabelas do sistema usam multi-tenancy
 */
export interface TenantEntity extends BaseEntity {
  hub_company_id?: string;       // FK para core_hub_companies (multi-tenancy)
  hub_unit_id?: string;          // FK para core_hub_business_units (filial/unidade)
  
  // Legacy (manter por compatibilidade com código antigo)
  company_id?: string;           // Deprecated - usar hub_company_id
}

/**
 * Interface para entidades com audit trail completo
 */
export interface AuditableEntity extends TenantEntity {
  created_by?: string;           // UUID do usuário que criou
  updated_by?: string;           // UUID do usuário que atualizou
  deleted_at?: Date;             // Soft delete timestamp
  deleted_by?: string;           // UUID do usuário que deletou
}

/**
 * Tipo auxiliar para criar entidades tenant (sem campos auto-gerados)
 */
export type CreateTenantEntity = Omit<TenantEntity, 'id' | 'created_at' | 'updated_at'>;

/**
 * Tipo auxiliar para atualizar entidades tenant
 */
export type UpdateTenantEntity = Partial<Omit<TenantEntity, 'id' | 'created_at' | 'updated_at'>>;
