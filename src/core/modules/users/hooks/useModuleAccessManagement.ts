/**
 * Hooks para Gerenciamento de Regras de Acesso de Módulos
 * CRUD de module_access_rules e preview de acesso
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/core/lib/supabase';
import { toast } from 'sonner';
import {
  type ModuleTenantDomain,
  type ModuleTenantScope,
  getModuleTenantConfig,
} from '@/modules/_meta/module-tenancy';
import { UserPermissions } from '../types';

// ============================================================================
// Tipos
// ============================================================================

export interface ModuleAccessRule {
  id: string;
  module_id: string;
  module_name: string;
  allowed_levels: number[];
  denied_roles: string[];
  custom_logic: string | null;
  is_active: boolean;
  updated_at: string;
  updated_by: string | null;
}

export interface ModuleInfo {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  hasRule: boolean;
  rule?: ModuleAccessRule;
  version?: string;
  status?: 'active' | 'inactive' | 'error';
  features?: string[];
  settingsCount?: number;
  menuItemsCount?: number;
  tenant?: {
    defaultScope: ModuleTenantScope;
    supportedScopes: ModuleTenantScope[];
    domains: ModuleTenantDomain[];
    configurable: boolean;
    notes?: string;
  };
}

export interface UpdateModuleRuleData {
  allowed_levels?: number[];
  denied_roles?: string[];
  is_active?: boolean;
  custom_logic?: string;
}

export interface CreateModuleRuleData {
  module_id: string;
  module_name: string;
  allowed_levels: number[];
  denied_roles?: string[];
  is_active?: boolean;
}

export interface AccessPreview {
  total_users: number;
  with_access: number;
  without_access: number;
  users_with_access: Array<{
    user_id: string;
    email: string;
    access_level: number;
    role: string;
  }>;
}

// ============================================================================
// Query: Listar Todas as Regras
// ============================================================================

export function useModuleAccessRules() {
  return useQuery({
    queryKey: ['module-access-rules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('core_module_access_rules')
        .select('*')
        .order('module_name', { ascending: true });

      if (error) throw error;
      return data as ModuleAccessRule[];
    },
  });
}

// ============================================================================
// Query: Regra de um Módulo Específico
// ============================================================================

export function useModuleRule(moduleId: string | null) {
  return useQuery({
    queryKey: ['module-rule', moduleId],
    queryFn: async () => {
      if (!moduleId) return null;

      const { data, error } = await supabase
        .from('core_module_access_rules')
        .select('*')
        .eq('module_id', moduleId)
        .maybeSingle();

      if (error) throw error;
      return data as ModuleAccessRule | null;
    },
    enabled: !!moduleId,
  });
}

// ============================================================================
// Query: Lista de Módulos do Sistema (descobertos automaticamente)
// ============================================================================

export function useModulesList() {
  const { data: rules } = useModuleAccessRules();

  return useQuery({
    queryKey: ['modules-list'],
    queryFn: async () => {
      // Módulos conhecidos do sistema com informações completas
      const knownModules: ModuleInfo[] = [
        { 
          id: 'dashboard', 
          name: 'Dashboard', 
          description: 'Visão geral do sistema', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Visão Geral', 'Métricas'],
          settingsCount: 0,
          menuItemsCount: 1,
        },
        { 
          id: 'comercial', 
          name: 'Comercial', 
          description: 'CRM, Vendas e Atendimento', 
          hasRule: false,
          version: '2.0.0',
          status: 'active',
          features: ['CRM', 'Vendas', 'Indicadores', 'Disparo', 'Atendimento'],
          settingsCount: 2,
          menuItemsCount: 5,
        },
        { 
          id: 'marketing', 
          name: 'Marketing', 
          description: 'Campanhas e relatórios', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Campanhas', 'Relatórios'],
          settingsCount: 1,
          menuItemsCount: 1,
        },
        { 
          id: 'financeiro', 
          name: 'Financeiro', 
          description: 'Gestão financeira', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Transações', 'Relatórios'],
          settingsCount: 1,
          menuItemsCount: 1,
        },
        { 
          id: 'gestao', 
          name: 'Gestão', 
          description: 'Gestão empresarial', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Gestão', 'BI'],
          settingsCount: 1,
          menuItemsCount: 1,
        },
        { 
          id: 'planejamento', 
          name: 'Planejamento', 
          description: 'Planejamento estratégico', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Planejamento', 'Metas'],
          settingsCount: 1,
          menuItemsCount: 1,
        },
        { 
          id: 'configuracoes', 
          name: 'Configurações', 
          description: 'Configurações do sistema', 
          hasRule: false,
          version: '2.0.0',
          status: 'active',
          features: ['Settings', 'Integrações', 'Usuários', 'Empresas'],
          settingsCount: 5,
          menuItemsCount: 1,
        },
        { 
          id: 'integracoes', 
          name: 'Integrações', 
          description: 'Integrações externas', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Evolution API', 'Webhooks'],
          settingsCount: 2,
          menuItemsCount: 1,
        },
        { 
          id: 'indicacoes', 
          name: 'Indicações', 
          description: 'Gestão de indicadores', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Indicadores', 'Comissões'],
          settingsCount: 1,
          menuItemsCount: 1,
        },
        { 
          id: 'parceiros', 
          name: 'Parceiros', 
          description: 'Gestão de parceiros', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Parceiros', 'Comissões'],
          settingsCount: 1,
          menuItemsCount: 1,
        },
        { 
          id: 'pos-venda', 
          name: 'Pós-Venda', 
          description: 'Atendimento pós-venda', 
          hasRule: false,
          version: '1.0.0',
          status: 'active',
          features: ['Atendimento', 'Cancelamentos'],
          settingsCount: 1,
          menuItemsCount: 1,
        },
      ];

      // Mapear módulos com suas regras
      const modulesWithRules = knownModules.map(module => {
        const rule = rules?.find(r => r.module_id === module.id);
        const tenancyConfig = getModuleTenantConfig(module.id);

        return {
          ...module,
          hasRule: !!rule,
          rule: rule || undefined,
          tenant: tenancyConfig
            ? {
                defaultScope: tenancyConfig.defaultScope,
                supportedScopes: tenancyConfig.supportedScopes,
                domains: tenancyConfig.domains,
                configurable: tenancyConfig.configurable,
                notes: tenancyConfig.notes,
              }
            : undefined,
        };
      });

      return modulesWithRules;
    },
    enabled: !!rules,
  });
}

// ============================================================================
// Mutation: Criar/Atualizar Regra de Módulo (Upsert)
// ============================================================================

export function useUpdateModuleRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      moduleId, 
      data 
    }: { 
      moduleId: string; 
      data: UpdateModuleRuleData | CreateModuleRuleData;
    }) => {
      const { data: result, error } = await supabase
        .from('core_module_access_rules')
        .upsert({
          module_id: moduleId,
          ...data,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return result as ModuleAccessRule;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-access-rules'] });
      queryClient.invalidateQueries({ queryKey: ['module-rule'] });
      queryClient.invalidateQueries({ queryKey: ['modules-list'] });
      toast.success('Regra de acesso atualizada!');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar regra: ${error.message}`);
    },
  });
}

// ============================================================================
// Mutation: Deletar Regra de Módulo
// ============================================================================

export function useDeleteModuleRule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (moduleId: string) => {
      const { error } = await supabase
        .from('core_module_access_rules')
        .delete()
        .eq('module_id', moduleId);

      if (error) throw error;
      return moduleId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-access-rules'] });
      queryClient.invalidateQueries({ queryKey: ['modules-list'] });
      toast.success('Regra removida. Módulo agora tem acesso livre.');
    },
    onError: (error: Error) => {
      toast.error(`Erro ao deletar regra: ${error.message}`);
    },
  });
}

// ============================================================================
// Query: Preview de Acesso (quem terá acesso com uma regra)
// ============================================================================

export function usePreviewModuleAccess(rule: UpdateModuleRuleData | null) {
  return useQuery({
    queryKey: ['preview-module-access', rule],
    queryFn: async () => {
      if (!rule || !rule.allowed_levels) {
        return {
          total_users: 0,
          with_access: 0,
          without_access: 0,
          users_with_access: [],
        } as AccessPreview;
      }

      // Buscar todos os usuários
      const { data: allUsers, error: usersError } = await supabase
        .from('vw_core_profiles')
        .select('user_id, email, access_level');

      if (usersError) throw usersError;

      const deniedRoles = rule.denied_roles || [];
      
      // Filtrar usuários com acesso
      const usersWithAccess = allUsers.filter(user => {
        // SuperAdmin sempre tem acesso
        if (user.access_level === 0) return true;
        
        // Verifica nível
        if (!rule.allowed_levels.includes(user.access_level)) {
          return false;
        }
        
        // Verifica role negado (se houver)
        // Nota: role não está disponível na tabela profiles, apenas access_level
        // Para verificação de role, usaríamos a lógica de UserPermissions
        
        return true;
      });

      return {
        total_users: allUsers.length,
        with_access: usersWithAccess.length,
        without_access: allUsers.length - usersWithAccess.length,
        users_with_access: usersWithAccess,
      } as AccessPreview;
    },
    enabled: !!rule,
  });
}

// ============================================================================
// Utility: Verificar Acesso (client-side, usar em conjunto com backend)
// ============================================================================

export function checkModuleAccess(
  moduleId: string,
  permissions: UserPermissions,
  rules: ModuleAccessRule[] | undefined
): boolean {
  // SuperAdmin sempre tem acesso
  if (permissions.access_level === 0) return true;

  // Busca regra do módulo
  const rule = rules?.find(r => r.module_id === moduleId);

  // Sem regra ou regra inativa = acesso livre
  if (!rule || !rule.is_active) return true;

  // Verifica nível
  if (!rule.allowed_levels.includes(permissions.access_level)) {
    return false;
  }

  // Verifica role negado
  if (rule.denied_roles.includes(permissions.role)) {
    return false;
  }

  return true;
}
