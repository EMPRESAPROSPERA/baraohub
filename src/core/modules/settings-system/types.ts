/**
 * Types - Sistema Genérico de Settings
 * 
 * Tipos para criar formulários de configuração completamente genéricos
 */

/**
 * Tipo de campo de setting
 */
export type SettingFieldType = 
  | 'text' 
  | 'password' 
  | 'number' 
  | 'boolean' 
  | 'select' 
  | 'json'
  | 'textarea'
  | 'url'
  | 'email';

/**
 * Opção para campos select
 */
export interface SettingFieldOption {
  label: string;
  value: unknown;
  description?: string;
}

/**
 * Campo de configuração
 */
export interface SettingField {
  /** Nome do campo (usado como key no objeto de valores) */
  name: string;
  
  /** Tipo do campo */
  type: SettingFieldType;
  
  /** Label exibido */
  label: string;
  
  /** Descrição/ajuda do campo */
  description?: string;
  
  /** Placeholder */
  placeholder?: string;
  
  /** Se é obrigatório */
  required?: boolean;
  
  /** Função de validação customizada */
  validation?: (value: unknown) => boolean | string;
  
  /** Opções para campos select */
  options?: SettingFieldOption[];
  
  /** Valor padrão */
  defaultValue?: unknown;
  
  /** Se deve mostrar/ocultar o campo */
  visible?: boolean | ((values: Record<string, unknown>) => boolean);
  
  /** Se o campo é disabled */
  disabled?: boolean;
  
  /** Rows para textarea */
  rows?: number;
}

/**
 * Modo de configuração dual (Lovable + Custom)
 */
export interface DualConfigMode {
  /** Modo ativo */
  mode: 'lovable' | 'custom';
  
  /** Configurações do Lovable (read-only) */
  lovableConfig?: Record<string, unknown>;
  
  /** Configurações customizadas (editável) */
  customConfig?: Record<string, unknown>;
}

/**
 * Configuração completa de um setting
 */
export interface SettingConfig {
  /** ID único da configuração */
  id: string;
  
  /** Categoria/módulo */
  category: string;
  
  /** Título da configuração */
  title?: string;
  
  /** Descrição da configuração */
  description?: string;
  
  /** Ícone (lucide-react) */
  icon?: React.ComponentType<{ className?: string }>;
  
  /** Campos do formulário */
  fields: SettingField[];
  
  /** Valores padrão */
  defaultValues?: Record<string, unknown>;
  
  /** Função de salvamento customizada */
  onSave?: (values: Record<string, unknown>) => Promise<void>;
  
  /** Função de teste customizada */
  onTest?: (values: Record<string, unknown>) => Promise<boolean | { success: boolean; message?: string; details?: unknown }>;
  
  /** Se deve mostrar loading state */
  loading?: boolean;
  
  /** Modo dual (Lovable + Custom) - NOVO */
  dualMode?: DualConfigMode;
  
  /** Função para carregar config do Lovable - NOVO */
  lovableSource?: () => Record<string, unknown>;
}

/**
 * Resultado do hook useSettings
 */
export interface UseSettingsResult {
  /** Valores atuais */
  values: Record<string, unknown>;
  
  /** Se está carregando */
  isLoading: boolean;
  
  /** Erro se houver */
  error: Error | null;
  
  /** Atualizar um valor */
  setValue: (name: string, value: unknown) => void;
  
  /** Atualizar múltiplos valores */
  setValues: (values: Record<string, unknown>) => void;
  
  /** Salvar configurações */
  save: () => Promise<void>;
  
  /** Testar configurações */
  test: () => Promise<boolean>;
  
  /** Se há mudanças não salvas */
  hasChanges: boolean;
  
  /** Resetar para valores padrão */
  reset: () => void;
  
  /** Recarregar do servidor */
  refetch: () => Promise<void>;
}

