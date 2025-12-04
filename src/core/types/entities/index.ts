/**
 * Core Entity Types
 * 
 * Arquitetura de herança para entidades do sistema:
 * 
 * BaseEntity (id, created_at, updated_at)
 *   └─ TenantEntity (hub_company_id, hub_unit_id)
 *       └─ AuditableEntity (created_by, updated_by, deleted_at)
 *           └─ PersonEntity (name, cpf_cnpj, phone, email, address, etc)
 *               ├─ ClientEntity (customer_category, credit_limit, etc)
 *               ├─ SupplierEntity (supplier_category, delivery_time, etc)
 *               └─ PartnerEntity (partner_type, commission_rate, etc)
 */

export * from './BaseEntity';
export * from './TenantEntity';
export * from './PersonEntity';
