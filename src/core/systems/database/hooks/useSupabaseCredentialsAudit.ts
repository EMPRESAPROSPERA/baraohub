/**
 * Hook para visualizar logs de auditoria de credenciais Supabase
 * 
 * Apenas superadmin pode acessar logs de auditoria.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { useUserPermissions } from '@/core/modules/users/hooks/useUserPermissions';

export interface SupabaseCredentialsAuditLog {
  id: string;
  credential_id: string;
  action: 'created' | 'updated' | 'accessed' | 'deleted' | 'tested';
  user_id: string | null;
  user_email: string | null;
  ip_address: string | null;
  user_agent: string | null;
  field_name: string | null; // Nome do campo alterado
  old_value: string | null; // Valor anterior
  new_value: string | null; // Novo valor
  details: Record<string, unknown>;
  created_at: string;
}

/**
 * Hook para buscar logs de auditoria
 */
export function useSupabaseCredentialsAuditLogs(credentialId?: string) {
  const { data: permissions } = useUserPermissions();
  const isSuperAdmin = permissions?.isSuperAdmin || false;

  return useQuery({
    queryKey: ['supabase-credentials-audit', credentialId],
    queryFn: async () => {
      if (!isSuperAdmin) {
        throw new Error('Acesso negado: apenas superadmin pode visualizar logs de auditoria');
      }

      let query = supabase
        .from('core_supabase_credentials_audit')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (credentialId) {
        query = query.eq('credential_id', credentialId);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(error.message || 'Erro ao buscar logs de auditoria');
      }

      return (data || []) as SupabaseCredentialsAuditLog[];
    },
    enabled: isSuperAdmin,
    staleTime: 30 * 1000, // Cache por 30 segundos
  });
}

