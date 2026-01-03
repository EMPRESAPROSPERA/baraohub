/**
 * Sistema Centralizado de Sincronização de Empresa
 * 
 * Garante comportamento consistente entre diferentes computadores
 * e sessões de navegador, eliminando problemas de cache e localStorage
 */

import { supabase } from "@/core/lib/supabase";
import { featureFlagService } from "@/core/feature-flags/FeatureFlagService";
import { BusinessType } from "@/core/feature-flags/types";

const STORAGE_KEYS = {
  COMPANY_ID: 'currentCompanyId',
  COMPANY_CODE: 'selected_company',
  LAST_SYNC: 'company_last_sync',
} as const;

/**
 * Helper para converter companyCode em BusinessType
 */
function getBusinessTypeFromCode(code: string | null): BusinessType {
  if (!code) return BusinessType.HYBRID; // Default safe
  
  const normalizedCode = code.toUpperCase();
  
  if (normalizedCode === 'MADEIRAS' || normalizedCode === 'LUMBER') {
    return BusinessType.LUMBER;
  }
  
  if (normalizedCode === 'CORRETORA' || normalizedCode === 'BROKERAGE') {
    return BusinessType.BROKERAGE;
  }
  
  return BusinessType.HYBRID;
}

/**
 * Limpa todos os dados de empresa do localStorage
 */
export function clearCompanyStorage(): void {
  console.log('[CompanySync] 🧹 Limpando storage de empresa...');
  Object.values(STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key);
  });
}

/**
 * Valida e sincroniza a empresa do usuário
 * Retorna a empresa correta baseada nas permissões RLS
 */
export async function syncUserCompany(): Promise<{
  companyId: string | null;
  companyCode: string | null;
  isValid: boolean;
}> {
  try {
    console.log('[CompanySync] 🔄 Iniciando sincronização de empresa...');
    
    // 1. Buscar dados do usuário autenticado
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      console.error('[CompanySync] ❌ Usuário não autenticado:', authError);
      clearCompanyStorage();
      return { companyId: null, companyCode: null, isValid: false };
    }

    // 2. Buscar empresa via RPC (fonte de verdade)
    const { data: companyId, error: companyError } = await supabase
      .rpc('get_current_user_company_id');
    
    const { data: companyCode, error: codeError } = await supabase
      .rpc('get_current_user_company_code');

    if (companyError || codeError) {
      console.error('[CompanySync] ❌ Erro ao buscar empresa:', { companyError, codeError });
      clearCompanyStorage();
      return { companyId: null, companyCode: null, isValid: false };
    }

    // 3. Validar se o localStorage está correto
    const storedCompanyId = localStorage.getItem(STORAGE_KEYS.COMPANY_ID);
    const storedCompanyCode = localStorage.getItem(STORAGE_KEYS.COMPANY_CODE);

    // 4. Buscar role do usuário para saber se é admin
    const { data: profile } = await supabase
      .from('core_profiles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    // 🔑 Incluir 'admin' (core role do banco) além dos legacy roles
    const isAdmin = profile?.role === 'superadmin' || profile?.role === 'admin_grupo' || profile?.role === 'admin';

    // 5. Buscar todas as empresas do usuário para validar se o storedCompanyId é válido
    const { data: userCompanies } = await supabase
      .from('core_user_companies')
      .select('company_id')
      .eq('user_id', user.id);

    const validCompanyIds = (userCompanies || []).map(uc => uc.company_id);
    const storedCompanyIsValid = storedCompanyId && validCompanyIds.includes(storedCompanyId);

    let finalCompanyId = companyId;
    let finalCompanyCode = companyCode;

    // 6. LÓGICA CORRIGIDA: Respeitar seleção do Hub para TODOS os usuários
    // Se o storedCompanyId é válido (usuário tem acesso), NÃO sobrescrever
    if (storedCompanyIsValid) {
      console.log('[CompanySync] ✅ Empresa selecionada é válida, mantendo:', storedCompanyId);
      finalCompanyId = storedCompanyId;
      finalCompanyCode = storedCompanyCode || companyCode; // Fallback se o code não estiver no storage
    } else if (storedCompanyId && !storedCompanyIsValid) {
      // storedCompanyId existe mas é inválido - corrigir para default
      console.warn('[CompanySync] ⚠️ Empresa selecionada inválida! Corrigindo para default.');
      console.warn('[CompanySync] Storage:', storedCompanyId, '| Válidas:', validCompanyIds);
      
      if (companyId) {
        localStorage.setItem(STORAGE_KEYS.COMPANY_ID, companyId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.COMPANY_ID);
      }
      
      if (companyCode) {
        localStorage.setItem(STORAGE_KEYS.COMPANY_CODE, companyCode);
      } else {
        localStorage.removeItem(STORAGE_KEYS.COMPANY_CODE);
      }
    } else if (!storedCompanyId) {
      // Não tem seleção - usar default do RPC
      console.log('[CompanySync] 📌 Sem seleção prévia, usando default:', companyId);
      if (companyId) {
        localStorage.setItem(STORAGE_KEYS.COMPANY_ID, companyId);
      }
      if (companyCode) {
        localStorage.setItem(STORAGE_KEYS.COMPANY_CODE, companyCode);
      }
    }

    // 6. Atualizar timestamp de última sincronização
    localStorage.setItem(STORAGE_KEYS.LAST_SYNC, Date.now().toString());

    // 7. 🚀 Sincronizar FeatureFlags
    const businessType = getBusinessTypeFromCode(finalCompanyCode);
    console.log('[CompanySync] 🔄 Atualizando BusinessType:', businessType);
    featureFlagService.setBusinessType(businessType);

    console.log('[CompanySync] ✅ Sincronização completa:', {
      companyId: finalCompanyId,
      companyCode: finalCompanyCode,
      isAdmin,
      wasInconsistent: storedCompanyId !== finalCompanyId,
      businessType
    });

    return {
      companyId: finalCompanyId || null,
      companyCode: finalCompanyCode || null,
      isValid: true
    };

  } catch (error) {
    console.error('[CompanySync] ❌ Erro na sincronização:', error);
    clearCompanyStorage();
    return { companyId: null, companyCode: null, isValid: false };
  }
}

/**
 * Verifica se precisa resincronizar (baseado em timeout)
 */
export function needsResync(maxAgeMs: number = 5 * 60 * 1000): boolean {
  const lastSync = localStorage.getItem(STORAGE_KEYS.LAST_SYNC);
  
  if (!lastSync) return true;
  
  const age = Date.now() - parseInt(lastSync, 10);
  return age > maxAgeMs;
}

/**
 * Hook de sincronização para usar em componentes
 */
export async function ensureCompanySync(): Promise<void> {
  if (needsResync()) {
    console.log('[CompanySync] 🔄 Ressincronização necessária...');
    await syncUserCompany();
  }
}

/**
 * Evento customizado para notificar mudanças de empresa
 */
export function notifyCompanyChange(companyId: string, companyCode: string | null): void {
  // Atualizar FeatureFlags imediatamente
  const businessType = getBusinessTypeFromCode(companyCode);
  console.log('[CompanySync] 🔄 Notificando mudança de BusinessType:', businessType);
  featureFlagService.setBusinessType(businessType);

  window.dispatchEvent(new CustomEvent('companyChanged', {
    detail: { companyId, companyCode }
  }));
  
  // Atualizar storage
  localStorage.setItem(STORAGE_KEYS.COMPANY_ID, companyId);
  if (companyCode) {
    localStorage.setItem(STORAGE_KEYS.COMPANY_CODE, companyCode);
  }
  localStorage.setItem(STORAGE_KEYS.LAST_SYNC, Date.now().toString());
}
