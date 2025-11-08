/**
 * Lovable Config Loader
 * 
 * Helper para carregar configurações geradas automaticamente pelo Lovable
 * do staticClient (não deve ser editado manualmente)
 */

import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/integrations/supabase/staticClient';

/**
 * Extrai project reference da URL do Supabase
 * 
 * @param url - URL completa do projeto Supabase
 * @returns Project reference (subdomain)
 * 
 * @example
 * ```ts
 * extractProjectRef('https://apuamoerskotzllteudx.supabase.co')
 * // => 'apuamoerskotzllteudx'
 * ```
 */
function extractProjectRef(url: string): string {
  const match = url.match(/https:\/\/([^.]+)\.supabase\.co/);
  return match ? match[1] : '';
}

/**
 * Carrega configurações do Lovable (read-only)
 * 
 * Lê as credenciais do staticClient que são geradas automaticamente
 * pelo Lovable e não devem ser editadas manualmente.
 * 
 * Inclui TODAS as informações disponíveis do Lovable
 * 
 * @returns Configurações completas do Lovable
 * 
 * @example
 * ```ts
 * const lovableConfig = getLovableConfig();
 * // {
 * //   url: 'https://...',
 * //   anon_key: 'eyJh...',
 * //   project_ref: '...',
 * //   enabled: true,
 * //   ... todas outras configs
 * // }
 * ```
 */
export function getLovableConfig() {
  const projectRef = extractProjectRef(SUPABASE_URL);
  const region = extractRegion(SUPABASE_URL);
  
  return {
    // Configurações principais
    url: SUPABASE_URL,
    anon_key: SUPABASE_PUBLISHABLE_KEY, // Legacy API Key (mantida para compatibilidade)
    publishable_key: SUPABASE_PUBLISHABLE_KEY, // Nova API Key pública
    project_ref: projectRef,
    project_id: projectRef, // Project ID geralmente é igual ao project_ref
    
    // Informações derivadas
    api_url: SUPABASE_URL,
    rest_url: `${SUPABASE_URL}/rest/v1`,
    meta_url: `${SUPABASE_URL}/rest/v1`,
    auth_url: `${SUPABASE_URL}/auth/v1`,
    storage_url: `${SUPABASE_URL}/storage/v1`,
    realtime_url: SUPABASE_URL.replace('https://', 'wss://') + '/realtime/v1',
    functions_url: `${SUPABASE_URL}/functions/v1`,
    
    // Metadados
    region: region || 'us-east-1',
    environment: 'production',
    managed_by: 'Lovable',
    auto_generated: true,
    
    // Service Role (oculto por segurança - apenas indicar que existe)
    service_role_key_available: false,
    
    // Campos não disponíveis no Lovable (explicitamente marcados)
    service_role_key: null, // Legacy API Key - não disponível no Lovable
    secret_key: null, // Nova API Key secreta - não disponível no Lovable
    login: null,
    password: null,
    database_password: null,
    connection_string: null,
    access_token: null,
    personal_access_token: null,
    jwt_secret: null,
    
    // Status
    enabled: true,
    read_only: true,
    is_encrypted: false
  };
}

/**
 * Extrai região da URL do Supabase
 */
function extractRegion(url: string): string | null {
  // Formato: https://[ref].supabase.co ou https://[ref].[region].supabase.co
  const match = url.match(/https:\/\/[^.]+\.([^.]+)\.supabase\.co/);
  return match ? match[1] : null;
}

/**
 * Verifica se as configurações do Lovable estão disponíveis
 * 
 * @returns true se URL e key estão definidos
 */
export function isLovableConfigAvailable(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

/**
 * Obtém informações sobre a origem das configurações
 * 
 * @returns Objeto com informações sobre as configs do Lovable
 */
export function getLovableConfigInfo() {
  return {
    source: 'Lovable (staticClient)',
    file: 'src/integrations/supabase/staticClient.ts',
    editable: false,
    description: 'Configurações geradas automaticamente pelo Lovable. Não editar manualmente.',
    available: isLovableConfigAvailable()
  };
}

