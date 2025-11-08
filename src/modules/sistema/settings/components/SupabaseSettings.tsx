/**
 * SupabaseSettings - Configurações do Supabase
 * 
 * Agora usa o novo sistema completo de credenciais Supabase
 */

import React from 'react';
import { SupabaseCredentialsSettings } from './SupabaseCredentialsSettings';

/**
 * Componente de settings do Supabase
 * 
 * Usa o novo sistema completo de credenciais com:
 * - Carregamento de credenciais do banco
 * - Alternância entre Lovable e Custom
 * - Suporte a criptografia
 * - Logs de auditoria
 * 
 * @example
 * ```tsx
 * <SupabaseSettings />
 * ```
 */
export function SupabaseSettings() {
  return <SupabaseCredentialsSettings />;
}
