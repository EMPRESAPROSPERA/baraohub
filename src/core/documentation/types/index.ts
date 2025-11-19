/**
 * Types - Módulo de Documentação
 */

export interface WikiDocument {
  id: string;
  path: string;
  title: string;
  category: string;
  subcategory?: string;
  tags: string[];
  content: string;
  excerpt?: string;
  lastModified?: Date;
  created_at?: string;
  updated_at?: string;
}

export interface WikiCategory {
  id: string;
  name: string;
  description?: string;
  count: number;
  icon?: string;
}

export interface WikiSearchResult extends WikiDocument {
  matches: string[]; // Trechos que casaram com a busca
  score: number;     // Relevância
}

export type DocumentCategory = 
  | 'Sistema de Roles'
  | 'Migrações'
  | 'Auditorias'
  | 'Troubleshooting'
  | 'API Reference'
  | 'Guias'
  | 'Database'
  | 'Módulos'
  | 'Core'
  | 'Outros';



























