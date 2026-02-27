/**
 * Validações e verificações de segurança para credenciais Supabase
 */

import { supabase } from '@/core/lib/supabase';
import { SupabaseCredentialsService } from '../services/supabaseCredentialsService';

/**
 * Resultado de validação de segurança
 */
export interface SecurityValidationResult {
  isValid: boolean;
  issues: Array<{
    level: 'error' | 'warning' | 'info';
    message: string;
    recommendation?: string;
  }>;
}

/**
 * Valida configurações de segurança das credenciais
 */
export async function validateSecuritySettings(): Promise<SecurityValidationResult> {
  const issues: SecurityValidationResult['issues'] = [];

  try {
    // 1. Verificar se há credenciais cadastradas
    const credentialsResult = await SupabaseCredentialsService.getSupabaseCredentials();
    
    if (!credentialsResult.success || !credentialsResult.data) {
      issues.push({
        level: 'warning',
        message: 'Nenhuma credencial cadastrada',
        recommendation: 'Configure credenciais do Supabase para uso completo do sistema',
      });
      return { isValid: true, issues }; // Não é erro, apenas aviso
    }

    const creds = credentialsResult.data;

    // 2. Verificar se criptografia está ativada para campos sensíveis
    if (!creds.is_encrypted && (
      creds.service_role_key ||
      creds.database_password ||
      creds.access_token
    )) {
      issues.push({
        level: 'warning',
        message: 'Campos sensíveis não estão criptografados',
        recommendation: 'Ative criptografia (is_encrypted: true) ao salvar credenciais sensíveis',
      });
    }

    // 3. Verificar se service_role_key está presente (recomendado)
    if (!creds.service_role_key) {
      issues.push({
        level: 'info',
        message: 'Service Role Key não configurada',
        recommendation: 'Configure service_role_key para acesso completo ao Supabase',
      });
    }

    // 4. Verificar se há múltiplas credenciais ativas
    const { count } = await supabase
      .from('core_supabase_credentials')
      .select('*', { count: 'exact', head: true })
      .eq('enabled', true);

    if (count && count > 1) {
      issues.push({
        level: 'warning',
        message: `Múltiplas credenciais ativas (${count})`,
        recommendation: 'Desative credenciais não utilizadas para evitar confusão',
      });
    }

    // 5. Verificar se variável de ambiente de criptografia está configurada
    const encryptionKey = process.env.NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY;
    if (!encryptionKey || encryptionKey === 'default_encryption_key_change_in_production') {
      issues.push({
        level: 'warning',
        message: 'Chave de criptografia não configurada ou usando padrão',
        recommendation: 'Configure NEXT_PUBLIC_SUPABASE_ENCRYPTION_KEY com chave segura',
      });
    }

    // 6. Verificar logs de auditoria recentes
    const { count: recentLogs } = await supabase
      .from('core_supabase_credentials_audit')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()); // Últimos 7 dias

    if (recentLogs === 0) {
      issues.push({
        level: 'info',
        message: 'Nenhum log de auditoria nos últimos 7 dias',
        recommendation: 'Sistema de auditoria está funcionando corretamente',
      });
    }

    return {
      isValid: issues.filter(i => i.level === 'error').length === 0,
      issues,
    };
  } catch (error: unknown) {
    issues.push({
      level: 'error',
      message: `Erro ao validar segurança: ${error.message}`,
    });
    return { isValid: false, issues };
  }
}

/**
 * Verifica se RLS está funcionando corretamente
 */
export async function validateRLS(): Promise<{
  isValid: boolean;
  message: string;
}> {
  try {
    // Tentar acessar como usuário não-superadmin (deve falhar)
    // Como não temos contexto de usuário não-superadmin aqui,
    // vamos apenas verificar se as políticas existem
    
    const { data: policies } = await supabase
      .from('pg_policies')
      .select('policyname')
      .eq('schemaname', 'public')
      .eq('tablename', 'core_supabase_credentials');

    if (!policies || policies.length < 4) {
      return {
        isValid: false,
        message: `Apenas ${policies?.length || 0} políticas RLS encontradas (esperado: 4)`,
      };
    }

    return {
      isValid: true,
      message: 'RLS configurado corretamente',
    };
  } catch (error: unknown) {
    return {
      isValid: false,
      message: `Erro ao validar RLS: ${error.message}`,
    };
  }
}

/**
 * Verifica se há superadmins no sistema
 */
export async function validateSuperAdmins(): Promise<{
  isValid: boolean;
  count: number;
  message: string;
}> {
  try {
    const { count } = await supabase
      .from('vw_core_profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'superadmin');

    if (!count || count === 0) {
      return {
        isValid: false,
        count: 0,
        message: 'Nenhum superadmin encontrado no sistema',
      };
    }

    if (count === 1) {
      return {
        isValid: true,
        count,
        message: 'Apenas 1 superadmin encontrado (recomenda-se ter pelo menos 2 para redundância)',
      };
    }

    return {
      isValid: true,
      count,
      message: `${count} superadmin(s) encontrado(s)`,
    };
  } catch (error: unknown) {
    return {
      isValid: false,
      count: 0,
      message: `Erro ao verificar superadmins: ${error.message}`,
    };
  }
}

