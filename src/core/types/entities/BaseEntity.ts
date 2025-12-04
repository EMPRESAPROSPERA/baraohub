/**
 * Interface Base Suprema
 * Todas as entidades do sistema herdam desta interface
 */
export interface BaseEntity {
  id: string;                    // UUID primary key
  created_at: Date;              // Timestamp de criação
  updated_at: Date;              // Timestamp de atualização
}

/**
 * Tipo auxiliar para criar entidades (sem campos auto-gerados)
 */
export type CreateBaseEntity = Omit<BaseEntity, 'id' | 'created_at' | 'updated_at'>;

/**
 * Tipo auxiliar para atualizar entidades (sem campos auto-gerados)
 */
export type UpdateBaseEntity = Partial<Omit<BaseEntity, 'id' | 'created_at' | 'updated_at'>>;
