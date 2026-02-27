/**
 * Types - Sistema Genérico de Configuração de Banco de Dados
 */

/**
 * Tipos de banco de dados suportados
 */
export type DatabaseType = 'supabase' | 'postgres' | 'mysql' | 'mongodb' | 'firebase';

/**
 * Status da conexão
 */
export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

/**
 * Credenciais genéricas de banco
 */
export interface DatabaseCredentials {
  /** URL/Host do banco */
  url: string;
  
  /** Porta (se aplicável) */
  port?: number;
  
  /** Usuário */
  user?: string;
  
  /** Senha */
  password?: string;
  
  /** Chave de API (Supabase, Firebase, etc) */
  apiKey?: string;
  
  /** Service role key (Supabase) */
  serviceRoleKey?: string;
  
  /** Nome do banco/projeto */
  database?: string;
  
  /** Project reference (Supabase) */
  projectRef?: string;
  
  /** Região */
  region?: string;
  
  /** SSL habilitado */
  ssl?: boolean;
  
  /** Credenciais extras específicas */
  extra?: Record<string, unknown>;
}

/**
 * Resultado de teste de conexão
 */
export interface ConnectionTestResult {
  success: boolean;
  message: string;
  details?: {
    database?: boolean;
    auth?: boolean;
    storage?: boolean;
    realtime?: boolean;
    [key: string]: boolean | undefined;
  };
}

/**
 * Configuração completa de banco de dados
 */
export interface DatabaseConfig {
  /** Tipo do banco */
  type: DatabaseType;
  
  /** Credenciais */
  credentials: DatabaseCredentials;
  
  /** Se está habilitado */
  enabled?: boolean;
  
  /** Função customizada de teste de conexão */
  testConnection?: (credentials: DatabaseCredentials) => Promise<ConnectionTestResult>;
  
  /** Informações adicionais */
  metadata?: {
    name?: string;
    description?: string;
    version?: string;
  };
}

/**
 * Resultado do hook useDatabaseConfig
 */
export interface UseDatabaseConfigResult {
  /** Configuração atual */
  config: DatabaseConfig;
  
  /** Status da conexão */
  status: ConnectionStatus;
  
  /** Se está carregando */
  isLoading: boolean;
  
  /** Erro se houver */
  error: Error | null;
  
  /** Atualizar credenciais */
  updateCredentials: (credentials: Partial<DatabaseCredentials>) => void;
  
  /** Salvar configuração */
  save: () => Promise<void>;
  
  /** Testar conexão */
  testConnection: () => Promise<ConnectionTestResult>;
  
  /** Último resultado de teste */
  lastTestResult: ConnectionTestResult | null;
  
  /** Se há mudanças não salvas */
  hasChanges: boolean;
}



