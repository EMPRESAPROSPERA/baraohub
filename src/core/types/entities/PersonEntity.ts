import { AuditableEntity } from './TenantEntity';

/**
 * Tipo de pessoa (Física ou Jurídica)
 */
export type PersonType = 'individual' | 'company';

/**
 * Status de uma pessoa no sistema
 */
export type PersonStatus = 'active' | 'inactive' | 'blocked';

/**
 * Interface para entidades de Pessoa (Cliente, Fornecedor, Parceiro, etc)
 * 80% dos formulários do sistema são de pessoas
 */
export interface PersonEntity extends AuditableEntity {
  // ═══════════════════════════════════════════════════════════
  // IDENTIFICAÇÃO
  // ═══════════════════════════════════════════════════════════
  name: string;                  // Nome completo ou Razão Social
  cpf_cnpj?: string;            // CPF (11 dígitos) ou CNPJ (14 dígitos)
  type: PersonType;              // Pessoa Física ou Jurídica
  
  // ═══════════════════════════════════════════════════════════
  // CONTATO
  // ═══════════════════════════════════════════════════════════
  phone?: string;                // Telefone fixo ou celular
  email?: string;                // Email principal
  whatsapp?: string;             // WhatsApp (pode ser diferente do phone)
  
  // ═══════════════════════════════════════════════════════════
  // ENDEREÇO
  // ═══════════════════════════════════════════════════════════
  street?: string;               // Logradouro (Rua, Avenida, etc)
  number?: string;               // Número
  complement?: string;           // Complemento (Apto, Sala, etc)
  neighborhood?: string;         // Bairro
  city?: string;                 // Cidade
  state?: string;                // Estado (UF - 2 caracteres)
  zip_code?: string;             // CEP (formato: 99999-999)
  country?: string;              // País (default: Brasil)
  
  // ═══════════════════════════════════════════════════════════
  // MÍDIA
  // ═══════════════════════════════════════════════════════════
  avatar_url?: string;           // URL do avatar/logo
  
  // ═══════════════════════════════════════════════════════════
  // STATUS E TAGS
  // ═══════════════════════════════════════════════════════════
  status: PersonStatus;          // Status no sistema
  tags?: string[];               // Tags para categorização
  
  // ═══════════════════════════════════════════════════════════
  // OBSERVAÇÕES
  // ═══════════════════════════════════════════════════════════
  notes?: string;                // Observações gerais
}

/**
 * Tipo auxiliar para criar pessoa (sem campos auto-gerados)
 */
export type CreatePersonEntity = Omit<PersonEntity, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by' | 'deleted_at' | 'deleted_by'>;

/**
 * Tipo auxiliar para atualizar pessoa
 */
export type UpdatePersonEntity = Partial<CreatePersonEntity>;

/**
 * Interface para endereço completo (helper)
 */
export interface Address {
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
}

/**
 * Interface para contato completo (helper)
 */
export interface Contact {
  phone?: string;
  email?: string;
  whatsapp?: string;
}
