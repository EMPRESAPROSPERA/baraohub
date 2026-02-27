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
  COMPANY_CODE: 'selected_company', // Legacy (Auth)
  CURRENT_COMPANY_CODE: 'currentCompanyCode', // Modern (Scope)
  LAST_SYNC: 'company_last_sync_v2',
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
 * Retorna a empresa correta baseada nas permissões RLS (RPC Centralizada)
 */
export async function syncUserCompany(): Promise<{
  companyId: string | null;
  companyCode: string | null;
  isValid: boolean;
}> {
  try {
    console.log('[CompanySync] 🔄 Iniciando sincronização de empresa (Padrão Ouro)...');
    
    // 1. Buscar dados do usuário autenticado
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      console.error('[CompanySync] ❌ Usuário não autenticado:', authError);
      clearCompanyStorage();
      return { companyId: null, companyCode: null, isValid: false };
    }

    // 2. Buscar empresas acessíveis via RPC (Single Source of Truth)
    const { data: accessibleCompanies, error: rpcError } = await supabase
      .rpc('get_user_accessible_companies');

    if (rpcError) {
      console.error('[CompanySync] ❌ Erro ao buscar empresas acessíveis:', rpcError);
      // Fallback seguro: tentar limpar e retornar falso
      clearCompanyStorage();
      return { companyId: null, companyCode: null, isValid: false };
    }

    if (!accessibleCompanies || accessibleCompanies.length === 0) {
      console.warn('[CompanySync] ⚠️ Usuário não tem empresas acessíveis.');
      clearCompanyStorage();
      return { companyId: null, companyCode: null, isValid: false };
    }

    // 3. Validar se o localStorage está correto
    const storedCompanyId = localStorage.getItem(STORAGE_KEYS.COMPANY_ID);
    const storedCompanyCode = localStorage.getItem(STORAGE_KEYS.COMPANY_CODE);

    // Verificar se a empresa armazenada está na lista de permitidas
    const storedCompany = accessibleCompanies.find((c: unknown) => c.id === storedCompanyId);
    
    // NOVO: Verificar se o código selecionado (vinda do Auth/Index) coincide com uma empresa permitida
    // Isso resolve o problema do usuário clicar em Barão das Madeiras estando logado em Móveis
    const selectedByCode = storedCompanyCode 
      ? accessibleCompanies.find((c: unknown) => c.code === storedCompanyCode) 
      : null;

    let finalCompany: unknown = null;

    if (selectedByCode && selectedByCode.id !== storedCompanyId) {
      // ✅ Prioridade 1: Usuário explicitamente escolheu outra empresa pelo código (URL/Index)
      console.log('[CompanySync] 🎯 Priorizando seleção explícita por código:', selectedByCode.trade_name);
      finalCompany = selectedByCode;
      
      // Atualizar Storage IMEDIATAMENTE para refletir a nova escolha
      localStorage.setItem(STORAGE_KEYS.COMPANY_ID, finalCompany.id);
    } else if (storedCompany) {
      // ✅ Prioridade 2: Empresa do storage já é válida
      console.log('[CompanySync] ✅ Empresa do storage é válida:', storedCompany.trade_name);
      finalCompany = storedCompany;
    } else {
      // ⚠️ Prioridade 3: Seleção inválida ou ausente -> Usar Default ou a Primeira
      console.warn('[CompanySync] ⚠️ Seleção inválida ou ausente. Buscando default...');
      
      const defaultCompany = accessibleCompanies.find((c: unknown) => c.is_default);
      finalCompany = defaultCompany || accessibleCompanies[0];
      
      console.log('[CompanySync] 📌 Definindo empresa padrão:', finalCompany.trade_name);
      
      // Atualizar Storage com a nova empresa válida
      localStorage.setItem(STORAGE_KEYS.COMPANY_ID, finalCompany.id);
      if (finalCompany.code) {
        localStorage.setItem(STORAGE_KEYS.COMPANY_CODE, finalCompany.code);
        localStorage.setItem(STORAGE_KEYS.CURRENT_COMPANY_CODE, finalCompany.code);
      }
    }

    // 4. Garantir consistência do código
    const finalCompanyCode = finalCompany.code || storedCompanyCode;

    // 5. Atualizar timestamp
    localStorage.setItem(STORAGE_KEYS.LAST_SYNC, Date.now().toString());

    // 6. Atualizar FeatureFlags
    const businessType = getBusinessTypeFromCode(finalCompanyCode);
    featureFlagService.setBusinessType(businessType);

    console.log('[CompanySync] ✅ Sincronização completa:', {
      companyId: finalCompany.id,
      companyCode: finalCompanyCode,
      businessType
    });

    return {
      companyId: finalCompany.id,
      companyCode: finalCompanyCode,
      isValid: true
    };

  } catch (error) {
    console.error('[CompanySync] ❌ Erro não tratado na sincronização:', error);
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
    localStorage.setItem(STORAGE_KEYS.CURRENT_COMPANY_CODE, companyCode);
  }
  localStorage.setItem(STORAGE_KEYS.LAST_SYNC, Date.now().toString());
}
