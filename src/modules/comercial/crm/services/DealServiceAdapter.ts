import { DealService } from '../domain/services/DealService';
import { DealType } from '../domain/models/Deal';
import { StandardDeal } from '../domain/models/StandardDeal';
import { ProposalDeal } from '../domain/models/ProposalDeal';
import { debug } from '@/core/modules/debug-control';

// 🔄 ADAPTER PARA TRANSIÇÃO SUAVE

// Feature flags para controlar rollout
const FEATURE_FLAGS = {
  USE_NEW_DEAL_ARCHITECTURE: import.meta.env.VITE_USE_NEW_DEAL_ARCHITECTURE === 'true',
  ROLLOUT_PERCENTAGE: parseInt(import.meta.env.VITE_ROLLOUT_PERCENTAGE || '0'),
  ENABLE_MIGRATION_MODE: import.meta.env.VITE_ENABLE_MIGRATION_MODE === 'true'
};

// 🔍 DEBUG: Log das feature flags na inicialização
debug.dealContext('Feature Flags:', {
  USE_NEW_DEAL_ARCHITECTURE: FEATURE_FLAGS.USE_NEW_DEAL_ARCHITECTURE,
  ROLLOUT_PERCENTAGE: FEATURE_FLAGS.ROLLOUT_PERCENTAGE,
  ENABLE_MIGRATION_MODE: FEATURE_FLAGS.ENABLE_MIGRATION_MODE,
  env_vars: {
    VITE_USE_NEW_DEAL_ARCHITECTURE: import.meta.env.VITE_USE_NEW_DEAL_ARCHITECTURE,
    VITE_ROLLOUT_PERCENTAGE: import.meta.env.VITE_ROLLOUT_PERCENTAGE,
    VITE_ENABLE_MIGRATION_MODE: import.meta.env.VITE_ENABLE_MIGRATION_MODE
  }
});

// Função para decidir se deve usar nova arquitetura
function shouldUseNewArchitecture(): boolean {
  // Ativa sempre em desenvolvimento.
  if (import.meta.env.DEV) return true;
  // Em produção, ativa automaticamente durante migração OU quando a nova arquitetura estiver habilitada
  if (FEATURE_FLAGS.ENABLE_MIGRATION_MODE) return true;
  return FEATURE_FLAGS.USE_NEW_DEAL_ARCHITECTURE === true;
}

function getCurrentUserId(): string | null {
  // Implementar busca do user ID atual
  // Pode ser do auth context, localStorage, etc.
  return localStorage.getItem('user_id') || null;
}

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

// 🔄 ADAPTER PRINCIPAL (substituirá o NegociosService gradualmente)
export class DealServiceAdapter {
  private static dealService = DealService.getInstance();

  // ✅ MÉTODO: findById (usado pelos detalhes)
  static async findById(id: string): Promise<any> {
    const useNewArch = shouldUseNewArchitecture();
    console.log(`🔄 DealServiceAdapter.findById(${id}), useNew: ${useNewArch}`);

    try {
      if (useNewArch) {
        // ✅ Nova arquitetura
        const deal = await this.dealService.findById(id);
        return deal ? this.convertDealToLegacyFormat(deal) : null;
      } else {
        // 🔄 Arquitetura legada
        const { NegociosService } = await import('@/features/crm/services/negociosService');
        return await NegociosService.findById(id);
      }
    } catch (error) {
      console.error('❌ Erro no findById, fallback para legado:', error);
      
      // Fallback para arquitetura legada em caso de erro
      const { NegociosService } = await import('@/features/crm/services/negociosService');
      return await NegociosService.findById(id);
    }
  }

  // ✅ MÉTODO PRINCIPAL: findByFunnel (usado pelo Kanban)
  static async findByFunnel(funnelId: string): Promise<any[]> {
    const useNewArch = shouldUseNewArchitecture();
    console.log(`🔄 DealServiceAdapter.findByFunnel(${funnelId}), useNew: ${useNewArch}`);
    console.log('🔍 DEBUG - Input funnelId:', funnelId, 'tipo:', typeof funnelId);

    try {
      if (useNewArch) {
        // ✅ Nova arquitetura
        console.log('🚀 DEBUG - Usando NOVA arquitetura');
        const result = await this.dealService.findByFunnel(funnelId);
        console.log('🔍 DEBUG - Resultado da nova arquitetura:', {
          count: result?.length || 0,
          first_item: result?.[0],
          all_results: result
        });
        return result;
      } else {
        // 🔄 Arquitetura legada
        console.log('📦 DEBUG - Usando arquitetura LEGADA');
        const { NegociosService } = await import('@/features/crm/services/negociosService');
        const result = await NegociosService.findByFunnel(funnelId);
        console.log('🔍 DEBUG - Resultado da arquitetura legada:', {
          count: result?.length || 0,
          first_item: result?.[0]
        });
        return result;
      }
    } catch (error) {
      console.error('❌ Erro no findByFunnel, fallback para legado:', error);
      console.error('❌ Stack trace completo:', error.stack);
      
      // Fallback para arquitetura legada em caso de erro
      console.log('🔄 DEBUG - Executando FALLBACK para legado');
      const { NegociosService } = await import('@/features/crm/services/negociosService');
      const fallbackResult = await NegociosService.findByFunnel(funnelId);
      console.log('🔍 DEBUG - Resultado do fallback:', {
        count: fallbackResult?.length || 0,
        first_item: fallbackResult?.[0]
      });
      return fallbackResult;
    }
  }

  // ✅ MÉTODO PRINCIPAL: update (usado pelo drag & drop)
  static async update(id: string, updates: any): Promise<any> {
    const useNewArch = shouldUseNewArchitecture();
    console.log(`🔄 DealServiceAdapter.update(${id}), useNew: ${useNewArch}`);
    console.log('🔍 DEBUG - Updates recebidos:', updates);

    try {
      if (useNewArch) {
        // ✅ Nova arquitetura
        console.log('🚀 DEBUG - Usando NOVA arquitetura para update');
        
        const updateData = {
          title: updates.title,
          stage: updates.stage,
          assignedTo: updates.assigned_to,
          value: updates.value,
          priority: updates.priority,
          observations: updates.observations,
          estimatedValue: updates.estimated_value
        };
        console.log('🔍 DEBUG - Dados para DealService.update:', updateData);
        
        const deal = await this.dealService.update(id, updateData);
        console.log('🔍 DEBUG - Deal retornado pelo DealService:', deal);

        // Converter para formato esperado pelo frontend
        const converted = this.convertDealToLegacyFormat(deal);
        console.log('🔍 DEBUG - Deal convertido para formato legado:', converted);
        return converted;
      } else {
        // 🔄 Arquitetura legada
        const { NegociosService } = await import('@/features/crm/services/negociosService');
        return await NegociosService.update(id, updates);
      }
    } catch (error) {
      console.error('❌ Erro no update, fallback para legado:', error);
      
      // Fallback para arquitetura legada
      const { NegociosService } = await import('@/features/crm/services/negociosService');
      return await NegociosService.update(id, updates);
    }
  }

  // ✅ MÉTODO: create (usado pelos formulários)
  static async create(data: any): Promise<any> {
    const useNewArch = shouldUseNewArchitecture();
    console.log(`🔄 DealServiceAdapter.create(), useNew: ${useNewArch}`);

    try {
      if (useNewArch) {
        // ✅ Nova arquitetura
        let deal;
        
        if (data.company_id) {
          // StandardDeal
          deal = await this.dealService.create({
            type: DealType.STANDARD,
            title: data.title,
            stage: data.stage || 'Lead',
            funnelId: data.funnel_id,
            assignedTo: data.assigned_to || data.user_id,
            createdBy: data.created_by || data.user_id,
            companyId: data.company_id,
            value: data.value,
            priority: data.priority
          });
        } else {
          // ProposalDeal (a partir de form data)
          deal = await this.dealService.createProposalFromForm(data, data.user_id);
        }

        return this.convertDealToLegacyFormat(deal);
      } else {
        // 🔄 Arquitetura legada
        const { NegociosService } = await import('@/features/crm/services/negociosService');
        return await NegociosService.create(data);
      }
    } catch (error) {
      console.error('❌ Erro no create, fallback para legado:', error);
      
      const { NegociosService } = await import('@/features/crm/services/negociosService');
      return await NegociosService.create(data);
    }
  }

  // ✅ MÉTODO: delete
  static async delete(id: string): Promise<void> {
    const useNewArch = shouldUseNewArchitecture();
    console.log(`🔄 DealServiceAdapter.delete(${id}), useNew: ${useNewArch}`);

    try {
      if (useNewArch) {
        // ✅ Nova arquitetura
        await this.dealService.delete(id);
      } else {
        // 🔄 Arquitetura legada
        const { NegociosService } = await import('@/features/crm/services/negociosService');
        await NegociosService.delete(id);
      }
    } catch (error) {
      console.error('❌ Erro no delete, fallback para legado:', error);
      
      const { NegociosService } = await import('@/features/crm/services/negociosService');
      await NegociosService.delete(id);
    }
  }

  // ✅ MÉTODO: bulkDelete (deleta múltiplos deals)
  static async bulkDelete(ids: string[]): Promise<void> {
    const useNewArch = shouldUseNewArchitecture();
    console.log(`🔄 DealServiceAdapter.bulkDelete(${ids.length} deals), useNew: ${useNewArch}`);

    try {
      if (useNewArch) {
        // ✅ Nova arquitetura - deleta um por vez
        await Promise.all(ids.map(id => this.dealService.delete(id)));
      } else {
        // 🔄 Arquitetura legada
        const { NegociosService } = await import('@/features/crm/services/negociosService');
        await NegociosService.bulkDelete(ids);
      }
    } catch (error) {
      console.error('❌ Erro no bulkDelete, fallback para legado:', error);
      
      const { NegociosService } = await import('@/features/crm/services/negociosService');
      await NegociosService.bulkDelete(ids);
    }
  }

  // ✅ MÉTODOS ESPECÍFICOS PARA PROPOSTAS

  static async createProposalFromForm(formData: any, userId: string): Promise<any> {
    const useNewArch = shouldUseNewArchitecture();
    console.log(`🔄 DealServiceAdapter.createProposalFromForm(), useNew: ${useNewArch}`);

    try {
      if (useNewArch) {
        // ✅ Nova arquitetura
        const proposal = await this.dealService.createProposalFromForm(formData, userId);
        return this.convertDealToLegacyFormat(proposal);
      } else {
        // 🔄 Arquitetura legada - criar na tabela dados_proposta_cliente
        const { supabase } = await import('@/integrations/supabase/client');
        
        const { data, error } = await supabase
          .from('dados_proposta_cliente')
          .insert({ ...formData, user_id: userId })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    } catch (error) {
      console.error('❌ Erro no createProposalFromForm:', error);
      throw error;
    }
  }

  // ✅ UTILITÁRIOS DE CONVERSÃO

  private static convertDealToLegacyFormat(deal: any): any {
    console.log('🔍 DEBUG - convertDealToLegacyFormat - Input deal:', deal);
    console.log('🔍 DEBUG - Deal type:', typeof deal);
    console.log('🔍 DEBUG - Deal constructor:', deal?.constructor?.name);
    console.log('🔍 DEBUG - Tem método getId?', typeof deal?.getId === 'function');
    
    // Se o deal não tem os métodos esperados, pode ser dados brutos do banco
    if (!deal || typeof deal.getId !== 'function') {
      console.log('⚠️ DEBUG - Deal não é uma instância válida, tentando usar dados brutos...');
      
      // Assumir que são dados brutos do banco
      return {
        id: deal.id || deal.ID,
        title: deal.title,
        stage: deal.stage,
        funnel_id: deal.funnel_id || deal.funnelId,
        assigned_to: deal.assigned_to || deal.assignedTo,
        created_by: deal.created_by || deal.createdBy,
        user_id: deal.created_by || deal.createdBy,
        created_at: deal.created_at || deal.createdAt,
        updated_at: deal.updated_at || deal.updatedAt,
        value: deal.value || 0,
        priority: deal.priority || 'medium',
        type: deal.type,
        // Dados específicos para proposals
        client_data: deal.client_data || deal.clientData,
        proposal_data: deal.proposal_data || deal.proposalData,
        // Dados específicos para standard deals
        company_id: deal.company_id || deal.companyId,
        description: deal.description
      };
    }
    
    const displayData = deal.getDisplayData();
    console.log('🔍 DEBUG - displayData:', displayData);
    
    const baseFormat = {
      id: deal.getId(),
      title: deal.getTitle(),
      stage: deal.getStage(),
      funnel_id: deal.getFunnelId(),
      assigned_to: deal.getAssignedTo(),
      created_by: deal.getCreatedBy(),
      user_id: deal.getCreatedBy(),
      created_at: deal.getCreatedAt().toISOString(),
      updated_at: deal.getUpdatedAt().toISOString(),
      value: deal.calculateValue(),
      priority: displayData.priority || 'medium'
    };
    
    console.log('🔍 DEBUG - baseFormat criado:', baseFormat);

    // Adicionar campos específicos por tipo
    if (deal instanceof StandardDeal) {
      return {
        ...baseFormat,
        description: displayData.description || '',
        company_id: deal.getCompany().getId(),
        companies: {
          id: deal.getCompany().getId(),
          name: deal.getCompany().getName(),
          type: deal.getCompany().getType(),
          email: deal.getCompany().getEmail?.() || null,
          phone: deal.getCompany().getPhone?.() || null
        },
        assigned_user: {
          id: deal.getAssignedTo()
        }
      };
    } else if (deal instanceof ProposalDeal) {
      const client = deal.getClient();
      const proposalDetails = deal.getProposalDetails();
      
      return {
        ...baseFormat,
        // Campos específicos para compatibilidade com dados_proposta_cliente
        tipo_pessoa: client.getType() === 'company' ? 'juridica' : 'fisica',
        nome: client.isIndividual() ? client.getPrimaryName() : undefined,
        razao_social: client.isCompany() ? client.getPrimaryName() : undefined,
        cpf: client.isIndividual() ? client.getPrimaryDocument() : undefined,
        cnpj: client.isCompany() ? client.getPrimaryDocument() : undefined,
        email: client.getPrimaryEmail(),
        cel: client.getPrimaryPhone(),
        renda_mensal: client.isIndividual() ? client.getMonthlyIncome() : undefined,
        receita_mensal: client.isCompany() ? client.getMonthlyIncome() : undefined,
        ultima_saida_consultor: proposalDetails.lastConsultant,
        observacoes: proposalDetails.observations
      };
    }

    return baseFormat;
  }

  // ✅ MÉTODOS DE MONITORAMENTO E DEBUG

  static getArchitectureInfo(): {
    isUsingNew: boolean;
    rolloutPercentage: number;
    userId: string | null;
    featureFlags: typeof FEATURE_FLAGS;
  } {
    return {
      isUsingNew: shouldUseNewArchitecture(),
      rolloutPercentage: FEATURE_FLAGS.ROLLOUT_PERCENTAGE,
      userId: getCurrentUserId(),
      featureFlags: FEATURE_FLAGS
    };
  }

  static async runHealthCheck(): Promise<{
    newArchitecture: { healthy: boolean; error?: string };
    legacyArchitecture: { healthy: boolean; error?: string };
  }> {
    const results: {
      newArchitecture: { healthy: boolean; error?: string };
      legacyArchitecture: { healthy: boolean; error?: string };
    } = {
      newArchitecture: { healthy: false },
      legacyArchitecture: { healthy: false }
    };

    // Test new architecture
    try {
      const testFunnelId = 'test-funnel-id';
      await this.dealService.findByFunnel(testFunnelId);
      results.newArchitecture.healthy = true;
    } catch (error) {
      results.newArchitecture = { 
        healthy: false, 
        error: error.message 
      };
    }

    // Test legacy architecture
    try {
      const { NegociosService } = await import('@/features/crm/services/negociosService');
      await NegociosService.findByFunnel('test-funnel-id');
      results.legacyArchitecture.healthy = true;
    } catch (error) {
      results.legacyArchitecture = { 
        healthy: false, 
        error: error.message 
      };
    }

    return results;
  }

  // ✅ MIGRAÇÃO EM LOTE (para administradores)

  static async migrateUserDeals(userId: string): Promise<{
    migrated: number;
    errors: string[];
  }> {
    console.log('🔄 Migrando deals do usuário:', userId);
    
    const errors: string[] = [];
    let migrated = 0;

    try {
      // Buscar deals do usuário na arquitetura legada
      const { NegociosService } = await import('@/features/crm/services/negociosService');
      
      // Implementar lógica de migração baseada no plano de migração
      // Esta é uma versão simplificada
      
      console.log(`✅ Migração concluída: ${migrated} deals migrados`);
      
    } catch (error) {
      console.error('❌ Erro na migração:', error);
      errors.push(error.message);
    }

    return { migrated, errors };
  }
}

// ✅ HOOKS PARA REACT (facilitam uso nos componentes)

export function useDealArchitecture() {
  return {
    isUsingNew: shouldUseNewArchitecture(),
    architectureInfo: DealServiceAdapter.getArchitectureInfo()
  };
}

// ✅ UTILITÁRIOS PARA DEBUGGING

export function logArchitectureDecision(operation: string, decision: 'new' | 'legacy' | 'fallback') {
  if (import.meta.env.DEV) {
    console.log(`🏗️ [Architecture] ${operation}: ${decision}`, {
      timestamp: new Date().toISOString(),
      useNew: shouldUseNewArchitecture(),
      flags: FEATURE_FLAGS
    });
  }
}

// Export para uso como singleton
export const dealServiceAdapter = DealServiceAdapter;
