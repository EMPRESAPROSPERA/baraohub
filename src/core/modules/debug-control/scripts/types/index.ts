/**
 * Types - Submódulo Scripts & Utilitários
 */

export type ScriptCategory = 'sql' | 'javascript' | 'powershell';
export type ScriptSubcategory = 
  | 'Testes'
  | 'Validações'
  | 'Migrações'
  | 'Limpeza'
  | 'Automação'
  | 'Diagnóstico'
  | 'Funções DB'
  | 'Migrações de Dados'
  | 'Utilitários';

export interface Script {
  id: string;
  name: string;
  description: string;
  category: ScriptCategory;
  subcategory: ScriptSubcategory;
  file_path?: string;
  content: string;
  language: string;
  is_safe_to_execute: boolean;
  usage_count?: number;
  last_used_at?: string;
  is_favorite?: boolean;
  tags: string[];
  created_at?: string;
  updated_at?: string;
}

export interface ScriptExecution {
  id: string;
  script_id: string;
  user_id: string;
  success: boolean;
  output?: unknown;
  error?: string;
  execution_time_ms?: number;
  executed_at: string;
}


