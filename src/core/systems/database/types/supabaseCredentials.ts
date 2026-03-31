// @ts-nocheck
/**
 * Types para Sistema de Credenciais Supabase
 * 
 * Define todas as interfaces relacionadas ao armazenamento seguro
 * de credenciais do Supabase com acesso restrito apenas a superadmins
 */

/**
 * Credenciais completas do Supabase (versão descriptografada)
 */
export interface SupabaseCredentials {
  id?: string;
  
  // URLs e Identificação
  url: string;
  project_ref: string;
  project_id?: string; // Alias para project_ref
  project_name?: string; // Nome do projeto no Supabase Dashboard
  
  // Chaves de Autenticação
  anon_key: string; // Legacy API Key - Chave pública/anônima
  service_role_key?: string | null; // Legacy API Key - Chave service role
  publishable_key?: string | null; // Nova API Key pública do Supabase
  secret_key?: string | null; // Nova API Key secreta do Supabase
  
  // Credenciais de Login
  login?: string | null;
  password?: string | null;
  
  // Senhas e Connection Strings
  database_password?: string | null;
  connection_string?: string | null;
  
  // Access Tokens
  access_token?: string | null;
  personal_access_token?: string | null;
  jwt_secret?: string | null;
  
  // URLs Derivadas
  api_url?: string;
  rest_url?: string;
  meta_url?: string;
  auth_url?: string;
  storage_url?: string;
  functions_url?: string;
  realtime_url?: string;
  
  // Metadados
  region?: string | null;
  environment?: 'production' | 'staging' | 'development';
  
  // Configurações de Segurança
  is_encrypted?: boolean;
  encryption_key_id?: string | null;
  
  // Status
  enabled?: boolean;
  
  // Auditoria
  created_at?: string;
  updated_at?: string;
  created_by?: string | null;
  updated_by?: string | null;
}

/**
 * Credenciais criptografadas (versão armazenada no banco)
 */
export interface EncryptedSupabaseCredentials extends Omit<SupabaseCredentials, 
  'service_role_key' | 'publishable_key' | 'secret_key' | 'login' | 'password' | 'database_password' | 'connection_string' | 
  'access_token' | 'personal_access_token' | 'jwt_secret'> {
  // Campos sensíveis podem estar criptografados
  service_role_key?: string | null; // Criptografado se is_encrypted=true
  publishable_key?: string | null; // Criptografado se is_encrypted=true
  secret_key?: string | null; // Criptografado se is_encrypted=true
  login?: string | null; // Criptografado se is_encrypted=true
  password?: string | null; // Criptografado se is_encrypted=true
  database_password?: string | null; // Criptografado se is_encrypted=true
  connection_string?: string | null; // Criptografado se is_encrypted=true
  access_token?: string | null; // Criptografado se is_encrypted=true
  personal_access_token?: string | null; // Criptografado se is_encrypted=true
  jwt_secret?: string | null; // Criptografado se is_encrypted=true
}

/**
 * Input para salvar/atualizar credenciais
 */
export interface SupabaseCredentialsInput {
  url: string;
  project_ref: string;
  project_id?: string;
  project_name?: string; // Nome do projeto no Supabase Dashboard
  anon_key: string; // Legacy API Key
  service_role_key?: string | null; // Legacy API Key
  publishable_key?: string | null; // Nova API Key pública
  secret_key?: string | null; // Nova API Key secreta
  login?: string | null;
  password?: string | null;
  database_password?: string | null;
  connection_string?: string | null;
  access_token?: string | null;
  personal_access_token?: string | null;
  jwt_secret?: string | null;
  region?: string | null;
  environment?: 'production' | 'staging' | 'development';
  is_encrypted?: boolean;
  encryption_key_id?: string | null;
  enabled?: boolean;
}

/**
 * Credenciais formatadas para webhook (todas descriptografadas)
 */
export interface SupabaseCredentialsForWebhook {
  url: string;
  api_url: string;
  rest_url: string;
  meta_url: string;
  auth_url: string;
  storage_url: string;
  functions_url: string;
  realtime_url: string;
  key: string; // Alias para anon_key ou publishable_key
  anon_key: string; // Legacy API Key
  service_role_key?: string | null; // Legacy API Key
  publishable_key?: string | null; // Nova API Key pública
  secret_key?: string | null; // Nova API Key secreta
  login?: string | null;
  password?: string | null;
  database_password?: string | null;
  connection_string?: string | null;
  access_token?: string | null;
  personal_access_token?: string | null;
  jwt_secret?: string | null;
  project_ref: string;
  project_id: string;
  project_name?: string; // Nome do projeto no Supabase Dashboard
  region?: string | null;
  environment?: string;
  enabled: boolean;
  managed_by?: string;
  read_only?: boolean;
  auto_generated?: boolean;
}

/**
 * Resultado de operação com credenciais
 */
export interface SupabaseCredentialsResult {
  success: boolean;
  data?: SupabaseCredentials;
  error?: string;
}

/**
 * Resultado de teste de conexão
 */
export interface SupabaseConnectionTestResult {
  success: boolean;
  message: string;
  details?: {
    database?: boolean;
    auth?: boolean;
    storage?: boolean;
    realtime?: boolean;
  };
}

