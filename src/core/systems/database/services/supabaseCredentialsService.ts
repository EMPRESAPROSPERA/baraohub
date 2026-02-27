/**
 * Service para Gerenciamento de Credenciais Supabase
 * 
 * Acesso restrito apenas a superadmins.
 * Suporta criptografia opcional e descriptografia para webhooks.
 */

import { supabase } from '@/core/lib/supabase';
import { decryptCredentials, encryptCredentials } from '../utils/supabaseEncryption';
import type {
  SupabaseConnectionTestResult,
  SupabaseCredentials,
  SupabaseCredentialsForWebhook,
  SupabaseCredentialsInput,
  SupabaseCredentialsResult
} from '../types/supabaseCredentials';

/**
 * Service para gerenciar credenciais do Supabase
 */
export class SupabaseCredentialsService {
  /**
   * Registra log de auditoria
   */
  private static async logAudit(
    credentialId: string | undefined,
    action: 'created' | 'updated' | 'accessed' | 'deleted' | 'tested',
    details: Record<string, unknown> = {}
  ): Promise<void> {
    try {
      if (!credentialId) return;
      
      await supabase.rpc('log_supabase_credentials_audit', {
        p_credential_id: credentialId,
        p_action: action,
        p_details: details,
      });
    } catch (error) {
      // Não falhar se log de auditoria falhar
      console.warn('[SupabaseCredentialsService] Erro ao registrar log de auditoria:', error);
    }
  }
  private static async checkSuperAdmin(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { data: profile } = await supabase
        .from('vw_core_profiles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();

      return profile?.role === 'superadmin';
    } catch (error) {
      console.error('[SupabaseCredentialsService] Erro ao verificar superadmin:', error);
      return false;
    }
  }

  /**
   * Gera URLs derivadas a partir da URL base
   */
  private static generateDerivedUrls(baseUrl: string): {
    api_url: string;
    rest_url: string;
    meta_url: string;
    auth_url: string;
    storage_url: string;
    functions_url: string;
    realtime_url: string;
  } {
    return {
      api_url: baseUrl,
      rest_url: `${baseUrl}/rest/v1`,
      meta_url: `${baseUrl}/meta/v1`,
      auth_url: `${baseUrl}/auth/v1`,
      storage_url: `${baseUrl}/storage/v1`,
      functions_url: `${baseUrl}/functions/v1`,
      realtime_url: baseUrl.replace('https://', 'wss://') + '/realtime/v1',
    };
  }

  /**
   * Busca credenciais do Supabase (apenas superadmin)
   */
  static async getSupabaseCredentials(): Promise<SupabaseCredentialsResult> {
    try {
      const isSuperAdmin = await this.checkSuperAdmin();
      if (!isSuperAdmin) {
        return {
          success: false,
          error: 'Acesso negado: apenas superadmin pode acessar credenciais do Supabase'
        };
      }

      // Usar função RPC que já faz a descriptografia se necessário
      const { data, error } = await supabase.rpc('core_get_supabase_credentials');

      if (error) {
        console.error('[SupabaseCredentialsService] Erro ao buscar credenciais:', error);
        return {
          success: false,
          error: error.message || 'Erro ao buscar credenciais'
        };
      }

      if (!data || data.length === 0) {
        return {
          success: false,
          error: 'Nenhuma credencial encontrada'
        };
      }

      const credentials = data[0] as SupabaseCredentials;

      // Se credenciais estão criptografadas, descriptografar na aplicação
      if (credentials.is_encrypted) {
        try {
          const decrypted = await decryptCredentials(credentials);
          credentials.service_role_key = decrypted.service_role_key;
          credentials.publishable_key = decrypted.publishable_key;
          credentials.secret_key = decrypted.secret_key;
          credentials.login = decrypted.login;
          credentials.password = decrypted.password;
          credentials.database_password = decrypted.database_password;
          credentials.connection_string = decrypted.connection_string;
          credentials.access_token = decrypted.access_token;
          credentials.personal_access_token = decrypted.personal_access_token;
          credentials.jwt_secret = decrypted.jwt_secret;
        } catch (error) {
          console.error('[SupabaseCredentialsService] Erro ao descriptografar credenciais:', error);
          // Continuar mesmo com erro de descriptografia
        }
      }

      // Log de auditoria
      console.log('[SupabaseCredentialsService] Credenciais acessadas por superadmin:', {
        timestamp: new Date().toISOString(),
        project_ref: credentials.project_ref,
        is_encrypted: credentials.is_encrypted,
      });

      // Registrar no banco de dados
      await this.logAudit(credentials.id, 'accessed', {
        project_ref: credentials.project_ref,
        is_encrypted: credentials.is_encrypted,
      });

      return {
        success: true,
        data: credentials
      };
    } catch (error: unknown) {
      console.error('[SupabaseCredentialsService] Erro:', error);
      return {
        success: false,
        error: error.message || 'Erro desconhecido ao buscar credenciais'
      };
    }
  }

  /**
   * Salva credenciais do Supabase (apenas superadmin)
   */
  static async saveSupabaseCredentials(
    credentials: SupabaseCredentialsInput
  ): Promise<SupabaseCredentialsResult> {
    try {
      const isSuperAdmin = await this.checkSuperAdmin();
      if (!isSuperAdmin) {
        return {
          success: false,
          error: 'Acesso negado: apenas superadmin pode salvar credenciais do Supabase'
        };
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return {
          success: false,
          error: 'Usuário não autenticado'
        };
      }

      // Gerar URLs derivadas
      const derivedUrls = this.generateDerivedUrls(credentials.url);

      // Preparar dados para inserção
      const dataToInsert: unknown = {
        url: credentials.url,
        project_ref: credentials.project_ref,
        project_id: credentials.project_id || credentials.project_ref,
        project_name: credentials.project_name || null,
        anon_key: credentials.anon_key,
        service_role_key: credentials.service_role_key || null,
        publishable_key: credentials.publishable_key || null,
        secret_key: credentials.secret_key || null,
        login: credentials.login || null,
        password: credentials.password || null,
        database_password: credentials.database_password || null,
        connection_string: credentials.connection_string || null,
        access_token: credentials.access_token || null,
        personal_access_token: credentials.personal_access_token || null,
        jwt_secret: credentials.jwt_secret || null,
        ...derivedUrls,
        region: credentials.region || null,
        environment: credentials.environment || 'production',
        is_encrypted: credentials.is_encrypted || false,
        encryption_key_id: credentials.encryption_key_id || null,
        enabled: credentials.enabled !== false,
        created_by: user.id,
        updated_by: user.id,
      };

      // Se is_encrypted=true, criptografar campos sensíveis na aplicação antes de salvar
      if (credentials.is_encrypted) {
        try {
          const encrypted = await encryptCredentials({
            service_role_key: credentials.service_role_key || null,
            publishable_key: credentials.publishable_key || null,
            secret_key: credentials.secret_key || null,
            login: credentials.login || null,
            password: credentials.password || null,
            database_password: credentials.database_password || null,
            connection_string: credentials.connection_string || null,
            access_token: credentials.access_token || null,
            personal_access_token: credentials.personal_access_token || null,
            jwt_secret: credentials.jwt_secret || null,
          });
          
          // Substituir valores pelos criptografados
          dataToInsert.service_role_key = encrypted.service_role_key || null;
          dataToInsert.publishable_key = encrypted.publishable_key || null;
          dataToInsert.secret_key = encrypted.secret_key || null;
          dataToInsert.login = encrypted.login || null;
          dataToInsert.password = encrypted.password || null;
          dataToInsert.database_password = encrypted.database_password || null;
          dataToInsert.connection_string = encrypted.connection_string || null;
          dataToInsert.access_token = encrypted.access_token || null;
          dataToInsert.personal_access_token = encrypted.personal_access_token || null;
          dataToInsert.jwt_secret = encrypted.jwt_secret || null;
          
          console.log('[SupabaseCredentialsService] Credenciais criptografadas antes de salvar');
        } catch (error) {
          console.error('[SupabaseCredentialsService] Erro ao criptografar credenciais:', error);
          // Continuar sem criptografia se houver erro
          dataToInsert.is_encrypted = false;
        }
      }

      // Log de auditoria
      console.log('[SupabaseCredentialsService] Salvando credenciais:', {
        timestamp: new Date().toISOString(),
        user_id: user.id,
        project_ref: credentials.project_ref,
        is_encrypted: dataToInsert.is_encrypted,
      });

      const { data, error } = await supabase
        .from('core_supabase_credentials')
        .insert(dataToInsert)
        .select()
        .single();

      if (error) {
        console.error('[SupabaseCredentialsService] Erro ao salvar credenciais:', error);
        return {
          success: false,
          error: error.message || 'Erro ao salvar credenciais'
        };
      }

      // Registrar log de auditoria
      await this.logAudit(data.id, 'created', {
        project_ref: credentials.project_ref,
        is_encrypted: dataToInsert.is_encrypted,
      });

      return {
        success: true,
        data: data as SupabaseCredentials
      };
    } catch (error: unknown) {
      console.error('[SupabaseCredentialsService] Erro:', error);
      return {
        success: false,
        error: error.message || 'Erro desconhecido ao salvar credenciais'
      };
    }
  }

  /**
   * Atualiza credenciais do Supabase (apenas superadmin)
   */
  static async updateSupabaseCredentials(
    id: string,
    credentials: Partial<SupabaseCredentialsInput>
  ): Promise<SupabaseCredentialsResult> {
    try {
      const isSuperAdmin = await this.checkSuperAdmin();
      if (!isSuperAdmin) {
        return {
          success: false,
          error: 'Acesso negado: apenas superadmin pode atualizar credenciais do Supabase'
        };
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return {
          success: false,
          error: 'Usuário não autenticado'
        };
      }

      // Preparar dados para atualização
      const dataToUpdate: unknown = {
        updated_by: user.id,
      };

      // Atualizar campos fornecidos
      if (credentials.url) {
        dataToUpdate.url = credentials.url;
        // Regenerar URLs derivadas se URL mudou
        const derivedUrls = this.generateDerivedUrls(credentials.url);
        Object.assign(dataToUpdate, derivedUrls);
      }
      if (credentials.project_ref !== undefined) dataToUpdate.project_ref = credentials.project_ref;
      if (credentials.project_id !== undefined) dataToUpdate.project_id = credentials.project_id;
      if (credentials.project_name !== undefined) dataToUpdate.project_name = credentials.project_name;
      if (credentials.anon_key !== undefined) dataToUpdate.anon_key = credentials.anon_key;
      if (credentials.service_role_key !== undefined) dataToUpdate.service_role_key = credentials.service_role_key;
      if (credentials.publishable_key !== undefined) dataToUpdate.publishable_key = credentials.publishable_key;
      if (credentials.secret_key !== undefined) dataToUpdate.secret_key = credentials.secret_key;
      if (credentials.login !== undefined) dataToUpdate.login = credentials.login;
      if (credentials.password !== undefined) dataToUpdate.password = credentials.password;
      if (credentials.database_password !== undefined) dataToUpdate.database_password = credentials.database_password;
      if (credentials.connection_string !== undefined) dataToUpdate.connection_string = credentials.connection_string;
      if (credentials.access_token !== undefined) dataToUpdate.access_token = credentials.access_token;
      if (credentials.personal_access_token !== undefined) dataToUpdate.personal_access_token = credentials.personal_access_token;
      if (credentials.jwt_secret !== undefined) dataToUpdate.jwt_secret = credentials.jwt_secret;
      if (credentials.region !== undefined) dataToUpdate.region = credentials.region;
      if (credentials.environment !== undefined) dataToUpdate.environment = credentials.environment;
      if (credentials.is_encrypted !== undefined) dataToUpdate.is_encrypted = credentials.is_encrypted;
      if (credentials.encryption_key_id !== undefined) dataToUpdate.encryption_key_id = credentials.encryption_key_id;
      if (credentials.enabled !== undefined) dataToUpdate.enabled = credentials.enabled;

      // Se is_encrypted=true e há campos sensíveis para atualizar, criptografar na aplicação
      if (dataToUpdate.is_encrypted && (
        dataToUpdate.service_role_key !== undefined ||
        dataToUpdate.publishable_key !== undefined ||
        dataToUpdate.secret_key !== undefined ||
        dataToUpdate.login !== undefined ||
        dataToUpdate.password !== undefined ||
        dataToUpdate.database_password !== undefined ||
        dataToUpdate.connection_string !== undefined ||
        dataToUpdate.access_token !== undefined ||
        dataToUpdate.personal_access_token !== undefined ||
        dataToUpdate.jwt_secret !== undefined
      )) {
        try {
          const encrypted = await encryptCredentials({
            service_role_key: dataToUpdate.service_role_key,
            publishable_key: dataToUpdate.publishable_key,
            secret_key: dataToUpdate.secret_key,
            login: dataToUpdate.login,
            password: dataToUpdate.password,
            database_password: dataToUpdate.database_password,
            connection_string: dataToUpdate.connection_string,
            access_token: dataToUpdate.access_token,
            personal_access_token: dataToUpdate.personal_access_token,
            jwt_secret: dataToUpdate.jwt_secret,
          });
          
          // Substituir valores pelos criptografados
          if (dataToUpdate.service_role_key !== undefined) dataToUpdate.service_role_key = encrypted.service_role_key || null;
          if (dataToUpdate.publishable_key !== undefined) dataToUpdate.publishable_key = encrypted.publishable_key || null;
          if (dataToUpdate.secret_key !== undefined) dataToUpdate.secret_key = encrypted.secret_key || null;
          if (dataToUpdate.login !== undefined) dataToUpdate.login = encrypted.login || null;
          if (dataToUpdate.password !== undefined) dataToUpdate.password = encrypted.password || null;
          if (dataToUpdate.database_password !== undefined) dataToUpdate.database_password = encrypted.database_password || null;
          if (dataToUpdate.connection_string !== undefined) dataToUpdate.connection_string = encrypted.connection_string || null;
          if (dataToUpdate.access_token !== undefined) dataToUpdate.access_token = encrypted.access_token || null;
          if (dataToUpdate.personal_access_token !== undefined) dataToUpdate.personal_access_token = encrypted.personal_access_token || null;
          if (dataToUpdate.jwt_secret !== undefined) dataToUpdate.jwt_secret = encrypted.jwt_secret || null;
          
          console.log('[SupabaseCredentialsService] Credenciais criptografadas antes de atualizar');
        } catch (error) {
          console.error('[SupabaseCredentialsService] Erro ao criptografar credenciais:', error);
          // Continuar sem criptografia se houver erro
          dataToUpdate.is_encrypted = false;
        }
      }

      // Log de auditoria
      console.log('[SupabaseCredentialsService] Atualizando credenciais:', {
        timestamp: new Date().toISOString(),
        user_id: user.id,
        credential_id: id,
        is_encrypted: dataToUpdate.is_encrypted,
      });

      const { data, error } = await supabase
        .from('core_supabase_credentials')
        .update(dataToUpdate)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('[SupabaseCredentialsService] Erro ao atualizar credenciais:', error);
        return {
          success: false,
          error: error.message || 'Erro ao atualizar credenciais'
        };
      }

      // Registrar log de auditoria
      await this.logAudit(id, 'updated', {
        is_encrypted: dataToUpdate.is_encrypted,
        fields_updated: Object.keys(dataToUpdate).filter(k => k !== 'updated_by'),
      });

      return {
        success: true,
        data: data as SupabaseCredentials
      };
    } catch (error: unknown) {
      console.error('[SupabaseCredentialsService] Erro:', error);
      return {
        success: false,
        error: error.message || 'Erro desconhecido ao atualizar credenciais'
      };
    }
  }

  /**
   * Retorna credenciais descriptografadas para webhooks
   * Esta função pode ser chamada por webhooks autorizados
   */
  static async getDecryptedCredentialsForWebhook(
    authorizationToken?: string
  ): Promise<SupabaseCredentialsForWebhook | null> {
    try {
      // Verificar autorização do webhook (implementar lógica de validação de token)
      // Por enquanto, apenas verifica se é superadmin
      const isSuperAdmin = await this.checkSuperAdmin();
      if (!isSuperAdmin && !authorizationToken) {
        console.warn('[SupabaseCredentialsService] Tentativa de acesso sem autorização');
        return null;
      }

      const result = await this.getSupabaseCredentials();
      if (!result.success || !result.data) {
        return null;
      }

      const creds = result.data;

      // Se credenciais estão criptografadas, descriptografar na aplicação
      if (creds.is_encrypted) {
        try {
          const decrypted = await decryptCredentials(creds);
          creds.service_role_key = decrypted.service_role_key;
          creds.publishable_key = decrypted.publishable_key;
          creds.secret_key = decrypted.secret_key;
          creds.login = decrypted.login;
          creds.password = decrypted.password;
          creds.database_password = decrypted.database_password;
          creds.connection_string = decrypted.connection_string;
          creds.access_token = decrypted.access_token;
          creds.personal_access_token = decrypted.personal_access_token;
          creds.jwt_secret = decrypted.jwt_secret;
        } catch (error) {
          console.error('[SupabaseCredentialsService] Erro ao descriptografar para webhook:', error);
          // Continuar mesmo com erro
        }
      }

      // Log de auditoria (sem valores sensíveis)
      console.log('[SupabaseCredentialsService] Credenciais preparadas para webhook:', {
        timestamp: new Date().toISOString(),
        project_ref: creds.project_ref,
        has_service_role: !!creds.service_role_key,
        has_access_token: !!creds.access_token,
      });

      // Formatar para webhook (incluir todos os campos necessários)
      return {
        url: creds.url,
        api_url: creds.api_url || creds.url,
        rest_url: creds.rest_url || `${creds.url}/rest/v1`,
        meta_url: creds.meta_url || `${creds.url}/meta/v1`,
        auth_url: creds.auth_url || `${creds.url}/auth/v1`,
        storage_url: creds.storage_url || `${creds.url}/storage/v1`,
        functions_url: creds.functions_url || `${creds.url}/functions/v1`,
        realtime_url: creds.realtime_url || creds.url.replace('https://', 'wss://') + '/realtime/v1',
        key: creds.publishable_key || creds.anon_key, // Priorizar publishable_key, fallback para anon_key
        anon_key: creds.anon_key, // Legacy API Key
        service_role_key: creds.service_role_key || null, // Legacy API Key
        publishable_key: creds.publishable_key || null, // Nova API Key pública
        secret_key: creds.secret_key || null, // Nova API Key secreta
        login: creds.login || null,
        password: creds.password || null,
        database_password: creds.database_password || null,
        connection_string: creds.connection_string || null,
        access_token: creds.access_token || null,
        personal_access_token: creds.personal_access_token || null,
        jwt_secret: creds.jwt_secret || null,
        project_ref: creds.project_ref,
        project_id: creds.project_id || creds.project_ref,
        region: creds.region || null,
        environment: creds.environment || 'production',
        enabled: creds.enabled !== false,
        managed_by: 'system',
        read_only: false,
        auto_generated: false,
      };
    } catch (error: unknown) {
      console.error('[SupabaseCredentialsService] Erro ao obter credenciais para webhook:', error);
      return null;
    }
  }

  /**
   * Testa conexão com Supabase usando as credenciais
   */
  static async testConnection(): Promise<SupabaseConnectionTestResult> {
    try {
      const result = await this.getSupabaseCredentials();
      if (!result.success || !result.data) {
        return {
          success: false,
          message: result.error || 'Credenciais não encontradas'
        };
      }

      const creds = result.data;
      const results = {
        database: false,
        auth: false,
        storage: false,
        realtime: false
      };

      // Criar cliente temporário para teste
      const { createClient } = await import('@supabase/supabase-js');
      const testClient = createClient(creds.url, creds.anon_key);

      // Testar database
      try {
        const { error } = await testClient.from('vw_core_settings').select('id').limit(1);
        results.database = !error;
      } catch (e) {
        console.warn('[SupabaseCredentialsService] Teste database falhou:', e);
      }

      // Testar auth
      try {
        const { data: { user }, error } = await testClient.auth.getUser();
        results.auth = !error; // Não precisa ter usuário logado, só precisa não dar erro
      } catch (e) {
        console.warn('[SupabaseCredentialsService] Teste auth falhou:', e);
      }

      // Testar storage
      try {
        const { error } = await testClient.storage.listBuckets();
        results.storage = !error;
      } catch (e) {
        console.warn('[SupabaseCredentialsService] Teste storage falhou:', e);
      }

      // Testar realtime
      try {
        const channel = testClient.channel('test-connection');
        await channel.subscribe();
        results.realtime = true;
        await testClient.removeChannel(channel);
      } catch (e) {
        console.warn('[SupabaseCredentialsService] Teste realtime falhou:', e);
      }

      const allPassed = Object.values(results).every(r => r);

      // Registrar log de auditoria
      await this.logAudit(result.data?.id, 'tested', {
        success: allPassed,
        details: results,
      });

      return {
        success: allPassed,
        message: allPassed
          ? 'Todos os serviços conectados!'
          : 'Alguns serviços falharam',
        details: results
      };
    } catch (error: unknown) {
      console.error('[SupabaseCredentialsService] Erro no teste:', error);
      return {
        success: false,
        message: error.message || 'Erro ao testar conexão',
        details: {
          database: false,
          auth: false,
          storage: false,
          realtime: false
        }
      };
    }
  }

  /**
   * Atualiza um campo individual de credenciais com histórico detalhado
   */
  static async updateField(
    credentialId: string,
    fieldName: string,
    newValue: string | null,
    isEncrypted: boolean = false
  ): Promise<{ success: boolean; auditId?: string; error?: string }> {
    try {
      const isSuperAdmin = await this.checkSuperAdmin();
      if (!isSuperAdmin) {
        return {
          success: false,
          error: 'Acesso negado: apenas superadmin pode atualizar credenciais do Supabase'
        };
      }

      // Se o valor precisa ser criptografado, criptografar antes de enviar
      let valueToSave = newValue;
      if (isEncrypted && newValue) {
        try {
          const encrypted = await encryptCredentials({
            [fieldName]: newValue,
          } as unknown);
          valueToSave = (encrypted as unknown)[fieldName] || newValue;
        } catch (error) {
          console.error('[SupabaseCredentialsService] Erro ao criptografar campo:', error);
          // Continuar sem criptografia se houver erro
        }
      }

      // Chamar função RPC que atualiza o campo e registra histórico
      const { data: auditId, error } = await supabase.rpc('core_update_supabase_credential_field', {
        p_credential_id: credentialId,
        p_field_name: fieldName,
        p_new_value: valueToSave,
        p_is_encrypted: isEncrypted,
      });

      if (error) {
        console.error('[SupabaseCredentialsService] Erro ao atualizar campo:', error);
        return {
          success: false,
          error: error.message || 'Erro ao atualizar campo'
        };
      }

      return {
        success: true,
        auditId: auditId || undefined
      };
    } catch (error: unknown) {
      console.error('[SupabaseCredentialsService] Erro:', error);
      return {
        success: false,
        error: error.message || 'Erro desconhecido ao atualizar campo'
      };
    }
  }

  /**
   * Busca histórico de mudanças de um campo específico
   */
  static async getFieldHistory(
    credentialId: string,
    fieldName: string
  ): Promise<{ success: boolean; data?: unknown[]; error?: string }> {
    try {
      const isSuperAdmin = await this.checkSuperAdmin();
      if (!isSuperAdmin) {
        return {
          success: false,
          error: 'Acesso negado: apenas superadmin pode visualizar histórico'
        };
      }

      const { data, error } = await supabase
        .from('core_supabase_credentials_audit')
        .select('*')
        .eq('credential_id', credentialId)
        .eq('field_name', fieldName)
        .order('created_at', { ascending: false });

      if (error) {
        return {
          success: false,
          error: error.message || 'Erro ao buscar histórico'
        };
      }

      return {
        success: true,
        data: data || []
      };
    } catch (error: unknown) {
      console.error('[SupabaseCredentialsService] Erro:', error);
      return {
        success: false,
        error: error.message || 'Erro desconhecido ao buscar histórico'
      };
    }
  }
}

